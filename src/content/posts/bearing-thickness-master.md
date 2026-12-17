---
title: "轴承厚度怎样用标准件做比较测量"
description: "从标准件尺寸和探头差值推导结果，用方向反转测试发现补偿符号错误"
date: "2026-12-17"
minutes: 3
topic: measurement
tags: ["Python","轴承","厚度测量","标定"]
series: measurement
example: python
part: 5
order: -116
---

标准件回测恰好等于标称值，能否证明计算方向正确？我喜欢先问这个问题。因为标准件和自己相减永远是零，就算程序把探头方向写反，标准件回测照样可以通过。

## 只保留相对于标准件的变化

设标准件尺寸为 M，标定时探头值是 R，当前读数是 X。已完成单位换算，并且在小范围内近似线性时，我用 `M + s × (X − R)` 演示比较测量。方向 s 只取 1 或 -1，取决于夹具和探头的定义。

```python
from decimal import Decimal as D

def compare(reading, sign):
    if sign not in (-1, 1):
        raise ValueError("invalid orientation")
    nominal, zero = D("12.000"), D("1.230")
    return nominal + sign * (D(reading) - zero)

print(compare("1.265", 1))
print(compare("1.265", -1))
print(compare("1.230", -1))
```

正方向得到 12.035，反方向得到 11.965。第三行即使沿用反方向，也会输出标准件尺寸 12.000。这个反例说明为什么还要有一个带已知偏差的独立样本。

## 标定记录要能解释历史结果

我会把标准件标识、采用的尺寸值、原始参考读数、方向和生效时间作为同一版本保存。复算旧工件时使用当轮的标定记录。若重新标定后覆盖旧值，历史曲线就可能出现无法解释的整体平移。

比较测量还受重复装夹、温度、探头线性和标准件不确定度影响。这里只验证加减法和配置方向，不能由此推导实体测量精度。

## 参考与延伸

[NIST 关于偏倚与测量不确定度的讨论](https://www.nist.gov/publications/measurement-uncertainty-and-uncorrected-bias) · [Python 十进制定点运算](https://docs.python.org/3/library/decimal.html)
