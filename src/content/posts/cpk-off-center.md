---
title: "Cp 一样，Cpk 为什么差了一半"
description: "用两组整体平移的读数复算上下侧能力指数，检验零波动与数据不足的处理"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["Python","SPC","Cpk","过程能力"]
series: analytics
example: python
part: 2
order: -119
---

同一条线的两组读数，离散程度几乎一样，Cpk 却明显不同。我会先把均值标到规格上下限之间。只要中心向某一侧偏移，最近那条边界留下的空间就会减少。

## 用两组只相差一个平移量的数据

演示下限为 6，上限为 14。把第一组每个值都加 2，样本标准差没有变化。例子用样本标准差作为算术示范里的波动估计，先分别计算上下侧距离，再取较小的一侧。

```python
from statistics import mean, stdev
from math import isfinite

def report(xs, lo=6, hi=14):
    if len(xs)<2 or lo>=hi or not all(map(isfinite,xs)):
        return "数据或限值无效"
    mu, s = mean(xs), stdev(xs)
    if s == 0:
        return "波动估计为零"
    cp = (hi-lo)/(6*s)
    cpu, cpl = (hi-mu)/(3*s), (mu-lo)/(3*s)
    return f"Cp {cp:.2f} Cpk {min(cpu,cpl):.2f}"

for xs in [[9,10,11], [11,12,13], [10,10,10]]:
    print(report(xs))
```

两组的 Cp 都是 1.33。均值从 10 移到 12 后，到上限的距离由 4 变成 2，Cpk 从约 1.33 变成 0.67。第三组的标准差为零，我会先检查仪表分辨率、重复数据和取样量。

## 报告里必须写清楚分母

示例只有三个点，用来逐步核对公式，无法据此评价真实过程能力。正式分析需要先检查过程稳定性、样本代表性、分布假设和测量系统，再按约定估计组内波动。若采用跨整个观察期的总体波动估计，要明确与 Pp、Ppk 等统计口径的区别。

控制界限从过程数据估计，规格界限由产品要求给出。把其中一组当成另一组，算出来的小数仍可能很好看。

## 参考与延伸

[NIST 过程能力指数与假设](https://itl.nist.gov/div898/handbook/pmc/section1/pmc16.htm) · [Python 统计函数与中位数](https://docs.python.org/3/library/statistics.html)
