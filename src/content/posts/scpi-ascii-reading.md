---
title: "SCPI 仪器回了一串科学计数法，怎样保留量纲"
description: "为 ASCII 结果建立严格的数字和单位规则，拒绝超量程与不完整返回"
date: "2026-12-17"
minutes: 4
topic: control
tags: ["Python","SCPI","串口","仪器"]
series: bench
example: python
part: 7
order: -114
---

电源和仪表的读数复制到日志里，有时是 `+1.25E-2`，有时又是 `12.5`。如果两次读取对应的单位分别为伏和毫伏，两种写法其实描述了同一个量。我习惯先把查询上下文和返回字符串配成一组，再解析数值。

## 先锁定本次允许的返回格式

SCPI 设备的具体响应格式由所用命令和仪器定义决定。这个例子限定为已经按结束符切出的单个 ASCII 数字，单位来自上层配置。带有多个字段、单位后缀或二进制块的数据，交给其他解析器。

```python
from decimal import Decimal
from re import fullmatch

def volts(raw, unit):
    factors = {"V": Decimal("1"), "mV": Decimal("0.001")}
    token = raw.strip()
    if unit not in factors or not fullmatch(
        r"[+-]?(?:[0-9]+(?:[.][0-9]*)?|[.][0-9]+)(?:[Ee][+-]?[0-9]{1,3})?", token
    ):
        return "拒绝"
    number = Decimal(token) * factors[unit]
    if abs(number) > 10:
        return "拒绝"
    return f"{number:.4f} V"

for row in [("+1.25E-2","V"), ("12.5","mV"), ("OVLD","V"), ("1.2E","V")]:
    print(volts(*row))
```

前两行都会得到 `0.0125 V`。第三行是练习里定义的超量程标记，第四行缺少指数，两条都被拒绝。这里的 10 只是虚构输入范围，和实际设备保护参数无关。

## 读数能转换还不够

如果仪器用一个特殊的大数代表无效值，语法检查也会通过。应在量纲换算前识别手册中的专用状态。排查时我还会保存本次预期的响应类型，确认上一条查询没有残留应答。单独把所有字符串扔进浮点解析器，无法识别这种错配。

## 参考与延伸

[Keysight 的 SCPI 基础](https://helpfiles.keysight.com/csg/d9300a/Help/Infiniium-PG/Content/Topics/SCPI_Introduction/d_scpi_basics.htm) · [Python 十进制定点运算](https://docs.python.org/3/library/decimal.html)
