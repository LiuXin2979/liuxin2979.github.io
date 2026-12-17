---
title: "偏差补偿以后，为什么还要留一个独立校验点"
description: "用三个标准输入区分零偏与比例误差，并用未参加拟合的中点检查残差"
date: "2026-12-17"
minutes: 3
topic: measurement
tags: ["Python","标定","偏差补偿","线性拟合"]
series: measurement
example: python
part: 9
order: -112
---

标准件读数比参考值大 0.2，我最初会先试一个常数补偿。可如果读数越大偏差也越大，单独减去 0.2 就无法解释整段变化。要区分这两种误差，至少还要看另一个位置。

## 拿两个点拟合，给第三个点留座位

假设参考值 0、50、100 分别读成 0.2、50.9、101.2。用两个端点建立从读数到参考值的直线，中间的 50 只做检查，不参与拟合。

```python
x0, x1 = 0.2, 101.2
y0, y1 = 0.0, 100.0
observed = 50.9
if x0 == x1 or not x0 <= observed <= x1:
    raise ValueError("invalid interval")
offset_only = observed - (x0-y0)
corrected = y0 + (observed-x0)*(y1-y0)/(x1-x0)
print(f"零偏修正 {offset_only:.3f}")
print(f"两点修正 {corrected:.3f}")
print(f"中点残差 {corrected-50:.3f}")
```

只做零偏修正得到 50.700，两点修正得到约 50.198。中点残差约 0.198。两个端点能恰好回到参考值，是构造直线时就决定的结果，不能单凭它们评价整段线性。

## 面对残差先做什么

我会重复测量中点，分别从两个方向靠近，比较重复性、回差和温度变化。若测量本身离散很大，继续增加拟合阶数可能只是在追随噪声。还应给公式保存适用范围、版本和原始读数，以便回放前后的差异能逐笔解释。

示例只比较两种计算模型，没有给出校准合格结论。物理量的不确定度还包含参考标准、环境和重复测量等因素。

## 参考与延伸

[NIST 关于偏倚与测量不确定度的讨论](https://www.nist.gov/publications/measurement-uncertainty-and-uncorrected-bias) · [NumPy 最小二乘解](https://numpy.org/doc/stable/reference/generated/numpy.linalg.lstsq.html)
