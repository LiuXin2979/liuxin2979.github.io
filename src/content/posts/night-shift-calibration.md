---
title: "夜班过了零点，标定记录为什么像失效了一样"
description: "用班次开始时间定义业务日期，验证午夜、交接班瞬间和次日重名班次"
date: "2026-12-17"
minutes: 4
topic: factory
tags: ["Python","MES","班次","标定"]
series: mes
example: python
part: 7
order: -114
---

夜班 23 点完成标定，凌晨 1 点来了一件相同型号的工件。按日历日期查询，昨天的记录已经不在结果集里。按排班来看，两次操作却属于同一班。我会先让查询和写入共享同一个班次解析函数。

## 班次名和班次实例分开

这组示例采用固定本地时间，每天 08:00 至 20:00 为白班，20:00 至次日 08:00 为夜班。用班次起始时刻作为实例标识的一部分，结束时刻归入下一个班次。

```python
from datetime import datetime, timedelta

def start(t):
    a = t.replace(hour=8, minute=0, second=0, microsecond=0)
    b = a + timedelta(hours=12)
    if t < a:
        return b - timedelta(days=1)
    return a if t < b else b

for stamp in ["05-02 23:00","05-03 01:00","05-03 08:00","05-03 20:00"]:
    t = datetime.strptime("2025-"+stamp, "%Y-%m-%d %H:%M")
    print(start(t).strftime("%m-%d %H:%M"))
```

前两行都回到 5 月 2 日 20:00，后两行分别归属 5 月 3 日 08:00 和 20:00。若只存“夜班”两个字，第三天夜里仍可能误用第一天的记录。

## 查不到记录时应该先对齐哪些时间

我会把事件发生时刻、保存时刻、查询使用的班次起止、产品组和工位放在一起。网络延迟可能让一条旧班次记录在新班次才写入，业务归属取哪个时刻必须有约定。

临时加班、节假日和时区切换都不适合用固定十二小时推算。这些情况要读取实际排班区间，重叠或空档应作为数据问题单独列出。

## 参考与延伸

[Python 日期与时间运算](https://docs.python.org/3/library/datetime.html)
