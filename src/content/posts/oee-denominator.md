---
title: "OEE 看板上三个百分比，怎样用同一份原始记录复算"
description: "从计划生产时间、停机、总数和良品数推导三个因子，再做一次等式核对"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["Python","OEE","生产看板","数据分析"]
series: analytics
example: python
part: 4
order: -117
---

看板和日报只差几个百分点时，我会先请两边各自列出分母。有人把整班时间当成计划生产时间，有人扣除了不安排生产的时间。还有一种偏差来自只保存了已经四舍五入的三个百分比。

## 把时间全部换成分钟

虚构班次共 480 分钟，其中 60 分钟不安排生产，计划生产时间为 420 分钟。计划内停机 70 分钟，总产量 630 件，良品 600 件。假设这一批产品的理想周期始终是每件 0.5 分钟。

```python
planned = 480 - 60
running = planned - 70
total, good, cycle = 630, 600, 0.5
if not (0 < running <= planned and total > 0 and 0 <= good <= total):
    raise ValueError("输入不完整")
availability = running/planned
performance = cycle*total/running
quality = good/total
oee = availability*performance*quality
print(f"{availability:.2%} {performance:.2%} {quality:.2%}")
print(f"{oee:.2%} {cycle*good/planned:.2%}")
```

开动率为 83.33%，性能率为 90.00%，质量率约为 95.24%。三个因子使用未舍入的值相乘，得到 71.43%。把分式里重复的运行时间和总数约掉，直接用理想周期乘良品数再除计划生产时间，得到相同结果。

## 什么时候这条简式需要调整

同班生产不同型号时，理想周期可能随型号变化。我会按型号或生效时间段分别累计理想工时，再按一致的口径汇总。不能直接平均几个百分比。

若性能率超过 100%，先查单位、理想周期、计数重复和跨班归属。运行时间或总数为零时，需明确标出哪些因子无定义，并按报表约定展示，避免用默认百分比把缺测藏起来。

## 参考与延伸

[OEE 三个因子与计算示例](https://www.oee.com/calculating-oee/) · [OEE 统计口径常见问题](https://www.oee.com/faq/)
