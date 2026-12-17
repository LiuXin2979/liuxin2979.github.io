---
title: "平面度测量中，怎样识别装夹倾斜带来的高度差"
description: "在规则测点上拟合平面，比较原始极差和去倾斜残差，并说明最小区域法的区别"
date: "2026-12-17"
minutes: 4
topic: measurement
tags: ["Python","平面度","最小二乘","测量"]
series: measurement
example: python
part: 8
order: -113
---

把一个理想平面倾斜放置，四个角的高度就不再一样。如果直接拿最大高度减去最小高度，算出的量同时混进了摆放姿态和表面起伏。我会先对一组已知平面的点做回放，再加入一个人为凸点。

## 用对称网格简化拟合

取 x、y 分别为 -1、0、1 的九个组合。由于两轴均值和交叉项之和都为零，最小二乘平面 `z = ax + by + c` 的三个系数可以独立计算。这个简式只对当前对称采样成立。

```python
def evaluate(bump):
    points = [(x,y,10+2*x+1.5*y+(bump if x==y==0 else 0))
              for x in (-1,0,1) for y in (-1,0,1)]
    a = sum(x*z for x,y,z in points) / sum(x*x for x,y,z in points)
    b = sum(y*z for x,y,z in points) / sum(y*y for x,y,z in points)
    c = sum(z for x,y,z in points)/len(points)
    raw = [z for x,y,z in points]
    errors = [z-(a*x+b*y+c) for x,y,z in points]
    print(f"{max(raw)-min(raw):.3f} {max(errors)-min(errors):.3f}")

evaluate(0)
evaluate(0.6)
```

没有凸点时原始极差是 7，残差极差为 0。中心提高 0.6 后，原始极差仍然是 7，残差极差变成 0.6。只监视最高角和最低角，根本看不见中心的变化。

## 哪些数字可以放进报告

这里算的是沿 z 方向的最小二乘残差范围。若要求到平面的法向距离，还要除以 `√(1+a²+b²)`。最小区域法则另行寻找包住测点且间距最小的平行平面，优化目标与最小二乘不同。

我会在回放报告里注明坐标、采样分布和算法名称。若缺了一角或点位不对称，需重新解完整的拟合方程并检查秩。不能把本例输出直接当作工艺定义下的平面度验收值。

## 参考与延伸

[平面度的含义与测量](https://www.keyence.com/ss/products/measure-sys/gd-and-t/form-tolerance/flatness.jsp) · [NumPy 最小二乘解](https://numpy.org/doc/stable/reference/generated/numpy.linalg.lstsq.html) · [NIST 关于偏倚与测量不确定度的讨论](https://www.nist.gov/publications/measurement-uncertainty-and-uncorrected-bias)
