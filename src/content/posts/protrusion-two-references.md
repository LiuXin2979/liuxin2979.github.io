---
title: "活塞突出量测量，基准面有斜率时怎样取差"
description: "从两处基准高度插值到目标位置，检查左右不对称时直接求平均的误差"
date: "2026-12-17"
minutes: 3
topic: measurement
tags: ["Python","高度测量","插值","基准"]
series: measurement
example: python
part: 4
order: -117
---

看一组突出量记录时，我会先问基准探头和测量探头分别落在什么位置。把两个基准简单平均，隐含了一个条件，目标点恰好位于两者的中点，或者两处基准高度完全一样。

## 用一条直线表示局部基准

为了看清位置的影响，先把问题压到同一条截面上。左基准在 0，读数 10.00，右基准在 80，读数 10.20。目标点位于 20，读数 10.35。全部数据都用同一虚构长度单位，高度向上为正。

```python
def reference(x, left, right):
    x0, h0 = left
    x1, h1 = right
    if x1 <= x0 or not x0 <= x <= x1:
        raise ValueError("reference range")
    return h0 + (h1-h0) * (x-x0) / (x1-x0)

measured = 10.35
for x in (20,40):
    ref = reference(x, (0,10.0), (80,10.2))
    print(f"{ref:.2f} {measured-ref:.2f}")
```

当 x 为 20 时，局部基准是 10.05，差值为 0.30。改到中点 40，基准是 10.10，差值为 0.25。直接用平均基准计算第一个点，会少算 0.05。

## 两个读数只够描述一条线

这个模型只适用共线截面。若探头分布在二维平面上，需要核对测点坐标、基准平面构造方式和测量方向。两个基准无法确定完整的空间平面。

我还会让所有高度同时加一个常数，检查差值是否保持。再把目标点移到区间外，确认程序拒绝外推。对于分时到达的探头值，必须先确认属于同一工件和同一轮采样，再做差。

## 参考与延伸

[NumPy 一维线性插值](https://numpy.org/doc/stable/reference/generated/numpy.interp.html) · [NIST 关于偏倚与测量不确定度的讨论](https://www.nist.gov/publications/measurement-uncertainty-and-uncorrected-bias)
