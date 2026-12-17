---
title: "跨午夜班次的开动率应该怎样计算"
description: "把停机区间裁到本班时间窗，合并重叠并扣除休息时间，防止重复统计"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["Python","开动率","班次","OEE"]
series: analytics
example: python
part: 5
order: -116
---

夜班的一次停机从 23:50 跨到次日 00:20。报表按起始日期筛选时，会把整段算到前一天。另一个页面逐条累加报警时长，又可能把两条同时存在的报警重复计算。我把它们统一成一个区间问题。

## 先把午夜变成普通的时间点

假设夜班 20:00 至次日 04:00。以下用距开班的分钟数表示时刻，零点就是第 240 分钟。第 240 至 300 分钟是计划休息，其他时间都计划生产。

```python
def union_length(rows):
    total = end = 0
    for a,b in sorted(rows):
        if a >= b:
            continue
        total += max(0, b-max(a,end))
        end = max(end,b)
    return total

schedule = [(0,240),(300,480)]
alarms = [(-5,10),(190,220),(210,260),(470,490)]
pieces = [(max(a,x),min(b,y)) for a,b in alarms for x,y in schedule]
planned = sum(y-x for x,y in schedule)
down = union_length(pieces)
print("计划", planned, "停机", down)
print(f"开动率 {(planned-down)/planned:.2%}")
```

第一条只算本班内的 10 分钟。中间两条交叠，并且跨进休息时间，合并后只算 190 至 240 的 50 分钟。最后一条再算 10 分钟。计划 420 分钟，停机 70 分钟，得到 83.33%。

## 实时看板还要处理正在发生的停机

如果现在才到 23:00，就不能把尚未经过的计划时间也用作分母。我会先把计划区间裁到当前时刻，再用同一个时刻作为开放事件的临时结束点。分母为零时显示暂无计划数据。

以上算法假定时间原点从本班开始、计划区间互不重叠，并且输入只含确实导致停机的事件。设备报警与整线停机未必相同，合并前必须先确定统计对象。

## 参考与延伸

[OEE 三个因子与计算示例](https://www.oee.com/calculating-oee/) · [Python 日期与时间运算](https://docs.python.org/3/library/datetime.html)
