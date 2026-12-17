---
title: "MES 报工返回 HTTP 500，怎样判断是否可以重试"
description: "复现提交前出错和提交后响应失败，观察相同状态码背后的两种业务事实"
date: "2026-12-17"
minutes: 4
topic: integration
tags: ["Python","HTTP 500","ERP","MES","幂等"]
series: integration
example: python
part: 3
order: -118
---

接口突然出现 HTTP 500，过一段时间又恢复了。这个现象说明请求处理发生过异常，但它没有告诉我异常发生在写入之前还是之后。为了把重试风险讲清楚，我会让同一份模拟报工在两个不同位置抛错。

## 从故障点看提交边界

例子把一个列表当作上游已经提交的记录。列表追加前抛错，事件没有保存。追加后模拟响应序列化失败，调用方同样只能看见 500。

```python
def receive(event, fault, ledger):
    try:
        if fault == "before":
            raise RuntimeError("before commit")
        ledger.append(event)
        if fault == "after":
            raise RuntimeError("response failed")
        return 200
    except RuntimeError:
        return 500

for stage in ["before", "after"]:
    saved = []
    code = receive("E7", stage, saved)
    print(stage, code, len(saved))
```

第一次输出 `before 500 0`，第二次输出 `after 500 1`。现在把同一个事件再传入一次并让调用成功，第二组列表将出现两条 E7。这就是没有去重约定时贸然重试可能带来的后果。

## 我会先核查三份证据

1. 从发送记录里找到原业务编号、尝试时间、响应类型和关联编号。
2. 沿接口处理路径核查失败阶段，尤其关注事务提交与响应生成之间的顺序。
3. 对照对端权威回执，区分已提交、明确未提交和仍然未知。

若对端按稳定业务键提供幂等保证，才有条件按其约定设计重试。对于状态未知且缺少这类保证的记录，先对账。服务恢复只表示新的请求有机会成功，不能据此推断之前那笔报工的状态。

两个故障点都是人为构造的反例。判断某次真实故障的原因仍需对应的服务器日志和业务证据。

## 参考与延伸

[RFC 9110 HTTP 语义](https://www.rfc-editor.org/rfc/rfc9110.html) · [暂时性故障与重试策略](https://learn.microsoft.com/en-us/azure/well-architected/design-guides/handle-transient-faults)
