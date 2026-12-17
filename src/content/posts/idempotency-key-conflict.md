---
title: "相同幂等键带来不同内容，接口该返回哪一次结果"
description: "用不可变请求快照识别重复提交与内容冲突，给返回丢失留出查询路径"
date: "2026-12-17"
minutes: 4
topic: integration
tags: ["Python","幂等","接口","事件去重"]
series: integration
example: python
part: 4
order: -117
---

同一件产品可能经历装配、复检和返修。若把产品条码直接当成幂等键，第二次合法复检也会被吞掉。若每次网络重发都用新键，第一次的结果又无法复用。我会从业务动作发生的那一刻开始分配事件标识。

## 用一组输入区分重复和冲突

这里把产品、动作和数量作为关键内容。发送时间、尝试次数属于传输信息，不参与本次业务内容比较。首次保存一份不可变元组，后续同键先比较元组，再决定是否返回原回执。

```python
receipts = {}
def submit(key, product, action, count):
    payload = (product, action, count)
    if key in receipts:
        old, reply = receipts[key]
        return ("复用" if old == payload else "冲突"), reply
    reply = f"R{len(receipts)+1}"
    receipts[key] = (payload, reply)
    return "首次", reply

for key, count in [("a",2),("a",2),("a",3),("b",2)]:
    print(*submit(key, "P", "复检", count))
```

输出是首次 R1、复用 R1、冲突 R1、首次 R2。第三行的 R1 用来定位发生冲突的旧记录，新请求没有覆盖它。第四次即使内容相同，只要代表另一个独立业务动作，就允许产生新回执。

## 从单线程字典到持久化

同时到达的两个请求都可能在首次查询时读到空。持久化端需要用唯一约束保护键的作用域，将事件登记、业务提交和可回查结果纳入明确的一致性设计。若副作用发生在另一个系统，还要核对对端的幂等能力。

我会再测试进程重启、同键不同版本和回执保留期。内存字典只用来展示分支，进程退出以后不会保留去重记录。

## 参考与延伸

[RFC 9110 HTTP 语义](https://www.rfc-editor.org/rfc/rfc9110.html) · [竞争消费者模式与消息顺序](https://learn.microsoft.com/en-us/azure/architecture/patterns/competing-consumers)
