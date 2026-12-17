---
title: "两根编码器无法同时读取时，怎样对齐采样时间"
description: "用主轴时刻两侧的从轴读数插值，比较直接配对、时间对齐和越界拒绝"
date: "2026-12-17"
minutes: 4
topic: measurement
tags: ["Python","编码器","插值","时间对齐"]
series: gears
example: python
part: 4
order: -118
---

在匀速段里，主轴先读、从轴后读，会把时间差混进位置差。即使机构状态完全没有变，速度越快，读数错位也可能越明显。我希望先用一段斜率已知的轨迹，把这种误差从测量问题里单独拿出来。

## 给主轴时刻找两个邻居

设从轴在 10 毫秒时为 100，在 16 毫秒时为 112。主轴在 12 毫秒读取。假设小区间内从轴速度近似恒定，那么主轴时刻处于前后间隔的三分之一处。

```python
from math import isfinite

def align(t, left, right, max_gap):
    t0, y0 = left
    t1, y1 = right
    if not all(map(isfinite, [t,t0,t1,y0,y1,max_gap])):
        return None
    if not (t0 <= t <= t1 and 0 < t1-t0 <= max_gap):
        return None
    return y0 + (t-t0)/(t1-t0)*(y1-y0)

a, b = (10,100.0), (16,112.0)
print("直接配对", b[1])
print("对齐估计", align(12,a,b,8))
print("越界", align(18,a,b,8))
```

直接拿最后一次从轴读数得到 112，时间对齐后得到 104。按这组线性数据，两种方式相差 8 个示例位置单位。目标时刻移到 18，函数返回 None，拒绝用区间外的点外推。

## 试着把匀速条件拿掉

让真实轨迹变成 `y = 100 + (t − 10)² / 3`。两个端点的读数仍是 100 和 112，但 12 毫秒时真实值只有约 101.33。插值还是 104，这次误差约 2.67。端点相同并不足以确定中间的运动。

我会同时检查时间戳来源、最大允许间隔、反向点以及读取调用自身的延迟。软件估计可以帮助分析采样错位，硬件是否同步、最终精度是否足够需要另外测量。

## 参考与延伸

[NI 同步采集原理](https://www.ni.com/en/support/documentation/supplemental/10/synchronization-explained.html) · [NumPy 一维线性插值](https://numpy.org/doc/stable/reference/generated/numpy.interp.html)
