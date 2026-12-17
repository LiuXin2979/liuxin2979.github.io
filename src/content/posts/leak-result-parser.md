---
title: "试漏仪少回一个字段，解析器应该留下什么"
description: "用字段名、状态和单位一起验证结果帧，避免缺失值悄悄变成零"
date: "2026-12-17"
minutes: 5
topic: quality
tags: ["Python","试漏","串口","报文解析"]
series: assembly
example: python
part: 2
order: -119
---

状态显示“报警”，串口缓冲里却还留着一个数字。把这一行拆开取最后一个字段，有可能把压力读成漏率。我更愿意给解析函数一个明确的输出约定，只有状态和目标字段同时满足要求时才交付数值。

## 先定义一套练习报文

本例用竖线分隔键值，`S` 表示状态，`L` 是漏率，`U` 是单位。它是一种虚构格式。帧边界由上一层保证，解析器只负责一条完整记录。

```python
from decimal import Decimal, InvalidOperation

def parse(line):
    fields = {}
    for pair in line.split("|"):
        key, sep, value = pair.partition("=")
        if not sep or not key or not value:
            return "格式错误"
        if key in fields:
            return "重复字段"
        fields[key] = value
    if not {"S","L","U"} <= fields.keys():
        return "缺字段"
    if fields["S"] != "DONE":
        return "报警"
    if fields["U"] != "mL/min":
        return "单位未知"
    try:
        v = Decimal(fields["L"])
        return f"有效 {v}" if v.is_finite() else "读数无效"
    except InvalidOperation:
        return "读数无效"

for row in ["S=DONE|L=1.20|U=mL/min", "S=DONE|U=mL/min",
            "S=ALARM|L=0|U=mL/min", "S=DONE|L=1|L=2|U=mL/min"]:
    print(parse(row))
```

第一行先保留小数精度，后面三行分别报告缺字段、报警和重复字段。把 1.20 换成 NaN，十进制解析本身可以成功，有限性检查仍会阻止它进入后续计算。

## 解析通过还差一步

我会保留解析状态、设备原始状态和业务判定三个概念。能够读出 1.20 只表示这一条数据结构完整。它是否属于当前工件、是否在有效阶段、对应什么单位和限值，仍由上层根据本轮上下文确认。

## 参考与延伸

[SerialPort 的 DataReceived 事件](https://learn.microsoft.com/en-us/dotnet/api/system.io.ports.serialport.datareceived?view=netframework-4.8.1) · [Python 十进制定点运算](https://docs.python.org/3/library/decimal.html)
