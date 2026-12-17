---
title: "激光检测如何通过自适应定位减少位置偏移的影响"
description: "用差分找基准边缘，再让测量窗口跟着工件移动，同时拒绝多解"
date: "2026-12-17"
minutes: 3
topic: measurement
tags: ["Python","激光检测","自适应定位","信号处理"]
series: measurement
example: python
part: 2
order: -119
---

一条轮廓换了起扫位置，峰的形状没有变化，固定窗口里的均值却变小了。此时如果直接放宽高度范围，偏移带来的问题会被藏起来。我想验证的是另一个假设，能不能先找到一个稳定的边缘，再从边缘往后量固定距离。

## 定位与测量用不同的量

在这组虚构样本里，前沿是一个向上的台阶。搜索区内相邻点的上升量至少为 5 才算候选。找到唯一前沿后，跳过台阶本身，对后面两个点求均值。所有数字都只服务于这组练习。

```python
from statistics import mean

def inspect(y):
    edges = [i for i in range(1, min(7, len(y)))
             if y[i] - y[i-1] >= 5]
    if len(edges) != 1:
        return "定位不唯一"
    i = edges[0]
    window = y[i+1:i+3]
    if len(window) != 2:
        return "窗口不完整"
    return f"{i} {mean(window):.1f}"

print(inspect([0,0,6,7,7,2]))
print(inspect([0,0,0,0,6,7,7,2]))
print(inspect([0,6,1,7,7,7,2]))
```

前两行分别是 `2 7.0` 和 `4 7.0`。边缘移动了两个采样点，测量值没变。第三条轮廓有两个候选边缘，输出“定位不唯一”。取最大值或最靠前的一个会让这次歧义消失在日志里。

## 给算法安排反例

我会固定边缘位置，只降低窗口内的高度。此时测量值应该跟着下降。如果算法每次都自动寻找能通过判定的窗口，就可能漏掉真正的异常。

位置搜索的范围、最大平移量、有效点和最终限值应分别验证。只有正常样本可以检查偏移稳定性，无法评价对真实缺陷的检出能力。

## 参考与延伸

[SciPy 峰值、峰间距与显著度](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.find_peaks.html) · [Python 统计函数与中位数](https://docs.python.org/3/library/statistics.html)
