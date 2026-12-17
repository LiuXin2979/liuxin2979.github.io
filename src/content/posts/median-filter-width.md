---
title: "中值滤波消掉了毛刺，也会消掉窄缺口吗"
description: "用三点和五点窗口处理同一个低谷，按特征宽度选择实验参数"
date: "2026-12-17"
minutes: 4
topic: measurement
tags: ["Python","信号处理","中值滤波","激光检测"]
series: measurement
example: python
part: 3
order: -118
---

第一次给扫描曲线加中值滤波，最容易得到的反馈是“顺眼多了”。我更关心一个不太好看的问题，最窄的有效缺口还剩多少。为此我把背景固定在 10，让低谷连续出现一、二、三个采样点。

## 比窗口宽度更有用的是多数关系

奇数窗口的中位数取决于排序后的中间位置。对于只有 0 和 10 的理想样本，五个点里至少有三个 0，中位数才会变成 0。这能帮助判断某个窄特征是否会被多数背景覆盖。

```python
from statistics import median

def filtered(y, width):
    if width <= 0 or width % 2 == 0:
        raise ValueError("odd window required")
    radius = width // 2
    return [median(y[i-radius:i+radius+1])
            for i in range(radius, len(y)-radius)]

for length in (1, 2, 3):
    trace = [10]*5 + [0]*length + [10]*5
    print(length, [filtered(trace, w).count(0) for w in (3,5)])
```

| 缺口宽度 | 三点滤波后 | 五点滤波后 |
| --- | --- | --- |
| 1 点 | 0 点 | 0 点 |
| 2 点 | 2 点 | 0 点 |
| 3 点 | 3 点 | 3 点 |

两点缺口就是两组参数分歧最大的地方。仅凭滤后曲线，很难知道这里曾经有一个低谷。

## 把采样点换成空间长度

我会记录扫描速度和相邻点间距。相同的五点窗口，在密集采样和稀疏采样下代表不同的物理跨度。若速度变化明显，先检查能否按位置重采样。

示例舍弃了两端不够完整的窗口，所以输出第零点对应原始索引 radius。绘图时若忘记修正这个偏移，可能把滤波造成的下标变化误认为工件位置漂移。

## 参考与延伸

[Python 统计函数与中位数](https://docs.python.org/3/library/statistics.html) · [SciPy 峰值、峰间距与显著度](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.find_peaks.html)
