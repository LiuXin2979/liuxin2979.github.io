---
title: "Andon 一次呼叫响了三次，停机时间应该算几段"
description: "用事件标识配对呼叫与恢复，分开统计重复通知、开放告警和异常结束"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["Python","Andon","报警","生产看板"]
series: analytics
example: python
part: 6
order: -115
---

安灯看板里一条未恢复的呼叫可能周期性上报。收到三次“正在呼叫”，如果每次都覆盖开始时刻，最后算出来的响应时间就会比实际短。若每次都新建记录，次数又会偏多。

## 用事件身份保存第一次开始

练习里同一个事件号在本次观察期内只代表一次呼叫，时间已经换算成相对分钟。A 在第 2 分钟开始，第 5 分钟重复通知，第 10 分钟恢复。B 还没结束。C 只有一条结束事件。

```python
events = [(2,"A","on"),(5,"A","on"),(10,"A","off"),
          (12,"B","on"),(13,"C","off")]
active, closed, unmatched = {}, [], []
for t, key, action in sorted(events):
    if action=="on":
        active.setdefault(key,t)
    elif key in active:
        closed.append((key,t-active.pop(key)))
    else:
        unmatched.append(key)
now = 22
print("已结束", closed)
print("仍开放", {k:now-start for k,start in active.items()})
print("异常", unmatched)
```

A 持续 8 分钟。B 到观察时刻持续了 10 分钟，但我不会提前给它写入永久结束时间。C 缺少开始记录，列入待核查清单。如果把 setdefault 改成每次直接赋值，A 就会被缩短到 5 分钟。

## 呼叫多长时间和产线停了多久

同一时刻两个工位都在呼叫，按原因分析时应保留各自的持续时间。计算整线受影响的总时间时，还要确认哪些呼叫确实导致停机，再合并重叠区间。

跨班报表必须带入上班尚未结束的事件。仅从本班开始读取消息，可能把正常恢复误判为孤立结束。真实数据还应区分收到呼叫、人员响应和异常解除三个时间点。

## 参考与延伸

[Lean Enterprise Institute 对 Andon 的说明](https://www.lean.org/lexicon-terms/andon/) · [Python 日期与时间运算](https://docs.python.org/3/library/datetime.html)
