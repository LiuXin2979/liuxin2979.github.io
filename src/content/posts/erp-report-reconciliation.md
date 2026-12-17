---
title: "ERP 报工发出以后，怎样区分已提交与待核实"
description: "按业务事件核对本地发送记录、应答和对端回执，保留不确定状态"
date: "2026-12-17"
minutes: 3
topic: integration
tags: ["Python","ERP","MES","报工","对账"]
series: integration
example: python
part: 2
order: -119
---

报工列表里有一条红色记录，用户问我能不能重新发送。我通常先找这次业务动作的稳定编号。一次报工可能对应多次网络尝试，如果每次尝试都换一个业务编号，事后就很难查清对端究竟收到了几次。

## 先做一张只读对账表

这里有四个虚构事件。E1 发送时没有收到应答，但随后查到了对端提交回执。E2 只有本地发送痕迹。E3 得到明确的业务拒绝。E4 还留在本地待发列表里。

```python
sent = {"E1","E2","E3"}
committed = {"E1"}
rejected = {"E3"}

def state(event):
    if event in committed and event in rejected:
        return "证据冲突"
    if event in committed:
        return "已确认"
    if event in rejected:
        return "业务拒绝"
    return "待核实" if event in sent else "尚未发送"

for event in ["E1","E2","E3","E4"]:
    print(event, state(event))
```

预期 E1 已确认，E2 待核实，E3 业务拒绝，E4 尚未发送。将 E1 也加入 rejected，程序会显示证据冲突。这个分支提醒我先核查回执是否属于同一版本和同一笔事件。

## 为什么不把“对端没查到”直接写成失败

对账接口可能存在数据延迟，查询范围也可能不完整。只知道一次查询返回空，仍然缺少对端是否提交的充分证据。我会保留最后核实时间和所依据的回执版本，把“待核实”作为能持续追踪的状态。

示例只生成对账结论，不发请求。实际补报还要遵守对端的幂等协议和业务授权，尤其要把原业务编号与本次发送尝试编号分开。

## 参考与延伸

[生产订单生命周期](https://learn.microsoft.com/en-us/dynamics365/supply-chain/production-control/create-production-orders) · [RFC 9110 HTTP 语义](https://www.rfc-editor.org/rfc/rfc9110.html)
