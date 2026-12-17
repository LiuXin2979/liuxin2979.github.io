---
title: "压装峰值相同，力位移曲线为什么仍会走出窗口"
description: "用限定行程内的线性包络比较两条轨迹，同时检查最小覆盖范围"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["Python","压装","力位移","曲线"]
series: assembly
example: python
part: 7
order: -114
---

只看最大力时，两条记录都能读到 40。把力和位移画到同一个坐标系里，第二条记录却在中途突然抬高。我会先限定需要观察的上升行程，再把窗口内每个点同所在位置的上下边界比较。

## 在相同位置比较力

使用整数位移 1、2、3 三个必需采样位置，参考中心线取 `10 × x`，上下各留 3 个虚构单位。第四个点位于检查窗之外，特意用来制造相同峰值。

```python
def check(points):
    xs = [x for x,y in points]
    if any(a >= b for a,b in zip(xs,xs[1:])):
        return "行程方向异常"
    if not {1,2,3}.issubset(xs):
        return "覆盖不足"
    for x,y in points:
        if 1 <= x <= 3 and not 10*x-3 <= y <= 10*x+3:
            return f"越界 x={x}"
    return "窗口内"

print(check([(1,10),(2,20),(3,31),(4,40)]))
print(check([(1,10),(2,29),(3,31),(4,40)]))
print(check([(1,10),(3,31),(4,40)]))
```

第一条通过这组演示窗口。第二条在 x 为 2 时读到 29，超过上界 23。第三条干脆少了中间采样点，不能因为其余两个点都合适就把它归到窗口内。

## 回程和稀疏点要特别处理

示例使用精确整数网格。连续位移采样需要先确认方向、单调性和覆盖范围，再按最大允许间距决定是否可以插值。若跨过很大的空白用直线连接，恰好可能把中间那次异常消掉。

我在诊断图上会标出首个越界位置、当时的实际值和边界值，并把上升段与回程分开。这样复核时就能直接回到那一小段原始波形。

## 参考与延伸

[Kistler 力与位移测量](https://www.kistler.com/GB/en/force-displacement-measurement/C00000111) · [NumPy 一维线性插值](https://numpy.org/doc/stable/reference/generated/numpy.interp.html)
