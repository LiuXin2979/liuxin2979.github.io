---
title: "去程五个点，回程四个点，怎样比较同一主轴角度"
description: "用共同覆盖区和单调性检查建立统一角度网格，避免按数组下标相减"
date: "2026-12-17"
minutes: 4
topic: measurement
tags: ["Python","齿轮间隙","曲线","线性插值"]
series: gears
example: python
part: 5
order: -117
---

去程和回程的采样数量常常不同。截成相同长度再逐项相减，看起来每一行都有结果，实际横坐标却可能相差几度。我的做法是保留各自的角度轴，只在两段共同覆盖的位置比较。

## 回程先反向，不能直接排序

这里假设已经切出了单一方向的两段行程。回程按记录顺序角度递减，反转后才应递增。如果反转后仍然有折返，直接排序会隐藏这段运动异常。例子对重复或逆序角度都报告错误。

```python
from bisect import bisect_left

forward = [(10,80),(20,100),(25,110),(35,130),(45,150)]
back = [(40,148),(34,138.4),(26,125.6),(20,116)][::-1]

def value(points, x):
    xs = [p[0] for p in points]
    if any(a >= b for a,b in zip(xs,xs[1:])):
        raise ValueError("non-monotone")
    if not xs[0] <= x <= xs[-1]:
        raise ValueError("outside")
    i = bisect_left(xs,x)
    if xs[i] == x:
        return points[i][1]
    a,u = points[i-1]
    b,v = points[i]
    return u + (x-a)*(v-u)/(b-a)

lo, hi = max(forward[0][0],back[0][0]), min(forward[-1][0],back[-1][0])
for x in range(lo, hi+1, 10):
    print(x, f"{abs(value(forward,x)-value(back,x)):.1f}")
```

## 用中点手算一遍

共同区间从 20° 到 40°。在 30° 处，去程用 25° 和 35° 两个点得到 120，回程用 26° 和 34° 得到 132。差值为 12，和两端的 16、8 连成一条下降的直线。可以在[交互实验室](/#gear-demo)拖动游标核对。

实际数据若中间断采很久，两端都存在也不代表可以跨过缺口。我会限制插值跨度、统计有效覆盖率，并记录重复角度的处理约定。这里计算的仍是原始位置差。

## 参考与延伸

[NumPy 一维线性插值](https://numpy.org/doc/stable/reference/generated/numpy.interp.html) · [Python 有序数组的二分查找](https://docs.python.org/3/library/bisect.html)
