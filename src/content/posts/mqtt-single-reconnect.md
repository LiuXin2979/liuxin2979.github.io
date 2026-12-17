---
title: "MQTT 掉线后，怎样避免三个回调同时发起重连"
description: "在断线、重连完成和主动停止之间加一代会话标识，拒绝过期结果"
date: "2026-12-17"
minutes: 4
topic: integration
tags: ["Python","MQTT","重连","并发"]
series: integration
example: python
part: 6
order: -115
---

网络抖动时，断线回调、心跳检测和发送异常都可能发现连接不可用。如果三个入口各自启动一条重连循环，日志里常常会看到新连接刚建立，又被另一条旧任务覆盖。我更愿意让三个入口只负责报告断线。

## 给重连任务一个唯一的拥有者

下面按单线程事件循环演示。同一轮恢复期间重复报告只返回已有任务的编号。主动停止会撤销当前任务资格。以后即使旧任务报告成功，状态也不会重新跳回已连接。

```python
class Link:
    def __init__(self):
        self.epoch, self.pending = 0, None
        self.enabled = True
    def lost(self):
        if not self.enabled:
            return None
        if self.pending is None:
            self.epoch += 1
            self.pending = self.epoch
        return self.pending
    def stop(self):
        self.enabled = False
        self.epoch += 1
        self.pending = None
    def complete(self, ticket):
        if ticket is None or ticket != self.pending:
            return False
        self.pending = None
        return True

link = Link()
first = link.lost()
print(first, link.lost(), link.lost())
link.stop()
print(link.complete(first))
assert link.lost() is None
link.enabled = True
print(link.complete(link.lost()))
```

三个入口拿到的都是 1。停止后迟到的首次完成返回 False。最后一行模拟重新启用后的一次新连接，返回 True。

## 把状态机放回异步环境

这个小模型没有真正等待网络。接入异步客户端时，我会在同一个串行执行器或锁内完成任务选举，异步连接本身留在锁外。主动停止时先关掉 enabled。停止后即使又收到一次断线回调，也只能返回空，直到下一次明确启用。

退避间隔可以加上限和抖动，连接成功后还要确认会话与订阅恢复情况。对每次失败记录阶段和原因，比无限打印同一行“正在重连”更方便排查。

## 参考与延伸

[MQTTnet 连接示例](https://github.com/dotnet/MQTTnet/blob/master/Samples/Client/Client_Connection_Samples.cs) · [暂时性故障与重试策略](https://learn.microsoft.com/en-us/azure/well-architected/design-guides/handle-transient-faults)
