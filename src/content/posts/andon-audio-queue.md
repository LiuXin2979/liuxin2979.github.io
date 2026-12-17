---
title: "Andon 语音排队时，已经恢复的呼叫还应该播吗"
description: "在待播队列和当前活动告警之间做二次核对，避免同一位置的新旧呼叫互相覆盖"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["Python","Andon","语音","消息队列"]
series: analytics
example: python
part: 9
order: -112
---

语音还在播前一个工位，后面排队的呼叫已经恢复，随后同一位置又发生了一次新呼叫。如果队列里只保存工位名称，旧消息和新消息无法区分。我会给每一轮呼叫一个能和活动告警关联的标识。

## 入队去重，出队复核

这次只打印模拟播报决策，不调用音频设备。A 的第一轮连续来了两次通知，B 同时排队。等到准备播放时，A 已经进入第二轮。排队时的事实和当前的事实显然不同。

```python
from collections import deque

waiting = deque()
pending = set()
for item in [("A",1),("A",1),("B",1),("A",2)]:
    if item not in pending:
        waiting.append(item)
        pending.add(item)

active = {"A":2, "B":1}
while waiting:
    station, generation = waiting.popleft()
    pending.remove((station,generation))
    action = "播报" if active.get(station)==generation else "跳过"
    print(action, station, generation)
```

输出依次为跳过 A 的第一轮、播报 B 的第一轮、播报 A 的第二轮。把 active 中的 A 移除，两次 A 都会被跳过。这比清空整条队列更容易保留其他仍然有效的提醒。

## 播到一半收到取消怎么办

实际接语音合成接口时，我会额外保留本次播放对象和所属呼叫代次。取消和自然完成都可能带来回调，只有当前对象的回调才可以推进队列。已经开始播放的内容与仍在排队的消息应分开处理。

语音只是告警的一种展示方式。无法播放时，界面仍需保留活动告警、当前状态和播报失败记录。此处只验证队列选择，没有验证扬声器、现场噪声或实际可听性。

## 参考与延伸

[Microsoft 语音合成异步接口](https://learn.microsoft.com/en-us/dotnet/api/system.speech.synthesis.speechsynthesizer.speakasync?view=netframework-4.7.2) · [Lean Enterprise Institute 对 Andon 的说明](https://www.lean.org/lexicon-terms/andon/)
