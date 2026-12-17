---
title: "Kistler 测量链里，一个灵敏度为什么能把力值放大千倍"
description: "用虚构的电荷和灵敏度做单位审计，追踪从 pC 到 N 的计算过程"
date: "2026-12-17"
minutes: 4
topic: control
tags: ["Python","Kistler","测量","单位换算"]
series: bench
example: python
part: 10
order: -111
---

看到两条形状相同、幅值却差一千倍的曲线时，我会先暂停对滤波参数的讨论，逐项写下测量链上的单位。传感器资料写的是每牛顿产生多少皮库仑，软件里存的灵敏度却可能按每千牛顿表示。

## 先检查输入有没有已经换算

若适配层已经给出工程力值，再除一次灵敏度会破坏单位。下面明确假设输入为扣除零点前的电荷读数，灵敏度为带符号的电荷与力之比，演示一段理想线性换算。数字均为虚构样本。

```python
from decimal import Decimal as D

def force(charge, zero, sensitivity, unit):
    scale = {"pC/N": D(1), "pC/kN": D(1000)}
    if unit not in scale:
        return "单位未知"
    gain = D(sensitivity) / scale[unit]
    if not gain.is_finite() or not gain:
        raise ValueError("invalid sensitivity")
    return f"{(D(charge) - D(zero)) / gain:.1f} N"

for gain, unit in [(2,"pC/N"), (2000,"pC/kN"), (2,"V/N")]:
    print(force(103, 3, gain, unit))
```

两组灵敏度都得到 50.0 N。第三组单位输入为电压与力之比，缺少电荷到电压的关系，因此直接报告“单位未知”。

## 给回放文件留足信息

我会把原始量、零点、灵敏度单位、方向和换算版本都保留下来。取反灵敏度时结果应改变符号，改变零点时整条曲线应平移。若只是放大比例变化，就重点检查量程与单位换算。

这段算术练习不覆盖电荷放大器的漂移、时间常数和量程限制。实际测量链需结合对应型号、校准记录及采集接口的输出定义核对。

## 参考与延伸

[Kistler 工业电荷放大器](https://www.kistler.com/JP/en/cp/miniature-industrial-charge-amplifiers-5039a/P0000266) · [NIST 关于偏倚与测量不确定度的讨论](https://www.nist.gov/publications/measurement-uncertainty-and-uncorrected-bias)
