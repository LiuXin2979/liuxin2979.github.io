---
title: "mL/min、cm³/min 和 L/h，试漏报表怎样统一单位"
description: "分开换算体积与时间，用十进制数验证等价读数，同时拒绝量纲不一致的输入"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["Python","试漏","单位换算","数据清洗"]
series: assembly
example: python
part: 3
order: -118
---

两台仪器给出 2.5 和 0.15，数值差了十几倍。把单位补上，一边是毫升每分钟，另一边是升每小时。在相同体积定义和参考条件下，这两条记录可以表示相同的流量。

## 把目标单位固定在一处

我先选 mL/min 作为这张练习表的目标列。1 cm³ 对应 1 mL，1 L 对应 1000 mL。小时换成分钟时，分母扩大了 60 倍，因此用升每小时表示的数值要乘 1000 再除 60。

```python
from decimal import Decimal as D

def normalize(value, unit):
    ratios = {"mL/min": (1,1), "cm³/min": (1,1), "L/h": (1000,60)}
    if unit not in ratios:
        return "不可直接换算"
    n, d = ratios[unit]
    x = D(value)
    if not x.is_finite():
        raise ValueError("invalid reading")
    return f"{x*n/d:.3f}"

for x,u in [("2.5","mL/min"), ("2.5","cm³/min"),
            ("0.15","L/h"), ("2.5","Pa/s")]:
    print(normalize(x,u))
```

前三行都显示 2.500。第四行给出压强随时间的变化，缺少换算所需的测量模型和条件，因此输出“不可直接换算”。

## 两个容易遗漏的字段

一个是参考条件。标准状态下的体积流量与实际工况体积流量，即使数字后面都写了每分钟，也不能仅用上面的系数表合并。另一个是数值的分辨率。屏幕显示三位小数并不意味着测量有三位小数的准确度。

我会同时保存原值、原单位、换算结果和规则版本。上面的格式化只用来展示。实际比较应先统一单位，再按对应的精度规则判断，避免提前四舍五入。

## 参考与延伸

[NIST 体积单位](https://www.nist.gov/pml/owm/si-units-volume) · [Python 十进制定点运算](https://docs.python.org/3/library/decimal.html)
