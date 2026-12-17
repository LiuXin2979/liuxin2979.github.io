---
title: "同一条间隙曲线，为什么两次算出的极差不同"
description: "把有效区间、边界点和指标版本一起记录，按角度找回最小值与最大值"
date: "2026-12-17"
minutes: 4
topic: measurement
tags: ["Python","齿轮间隙","极差","曲线"]
series: gears
example: python
part: 6
order: -116
---

一张历史曲线看起来完全一样，报表上的极差却变了。我会先把参与计算的点用另一种颜色标出来。人工在图上找高低点时，很容易把两端的过渡段也算进去。

## 先固定区间，再找极值

下面约定数值已经完成单位换算，只演示末端统计。最小值记为 M1，最大值记为 M2，极差 M3 为 M2 减 M1。另存最大值出现的位置，方便复核多个同高峰。

```python
from math import isfinite

curve = [(0,18),(10,11),(20,13),(30,10),(40,13),(50,18)]
def summarize(rows, left, right):
    selected = [(x,y) for x,y in rows if left <= x <= right]
    if len(selected) < 2 or not all(isfinite(y) for x,y in selected):
        raise ValueError("invalid samples")
    ys = [y for x,y in selected]
    low, high = min(ys), max(ys)
    return low, high, high-low, [x for x,y in selected if y == high]

print(*summarize(curve,0,50))
print(*summarize(curve,10,40))
```

在完整区间里，最小值 10，最大值 18，极差 8。只比较 10 至 40 时，极差降到 3，最高点在 20 和 40。两次运算都正确，解释结果需要带上所选区间。

## 报表上保留哪几个条件

我会保存原始范围、有效范围、网格步距、去边策略、滤波顺序和参数版本。先滤波再切边，与先切边再滤波，靠近边界的参与样本不同，最终峰值也可能不同。

本例刻意展示窗口变化的影响。实际判断应使用预先确定的工艺窗口，并核对覆盖是否完整。不能因为某个边缘点让极差变大，就在看到结果后移动边界。

## 参考与延伸

[Python 统计函数与中位数](https://docs.python.org/3/library/statistics.html) · [NumPy 一维线性插值](https://numpy.org/doc/stable/reference/generated/numpy.interp.html)
