---
title: "激光锁夹检测，怎样从两侧轮廓里读出高度差"
description: "先用局部基准消除整体高度变化，再保留左右两侧各自的特征和有效点数"
date: "2026-12-17"
minutes: 4
topic: measurement
tags: ["Python","激光检测","锁夹","轮廓"]
series: measurement
example: python
part: 1
order: -120
---

如果把一条激光轮廓压缩成一个最大值，左侧有一个完整凸起，右侧什么也没有，最大值仍可能和正常样本完全一样。我做锁夹轮廓回放时，喜欢先把两个观察窗口分别标出来，再问每一侧相对于自己的基准高了多少。

## 用邻近区域作为参照

这里用三个小窗口模拟左侧、基准、右侧，单位是虚构的高度格。每个窗口取有限读数的中位数，并要求至少三个有效点。真实测量要按扫描方向和结构重新定义观察区域，尤其要确认高度正方向。

```python
from math import isfinite
from statistics import median

def level(xs):
    good = [x for x in xs if x is not None and isfinite(x)]
    if len(good) < 3:
        raise ValueError("有效点不足")
    return median(good)

for right in [[15,16,17], [11,12,13], [16,None,None]]:
    try:
        base = level([9,10,11])
        a, b = level([15,16,18]) - base, level(right) - base
        print(f"{a:.1f} {b:.1f} {abs(a-b):.1f}")
    except ValueError as error:
        print(error)
```

第一组左右都是 6，差为 0。第二组右侧只剩 2，差扩大到 4。第三组没有足够的有效读数，输出原因。把缺测点强行补成零，会把采集故障伪装成很深的凹陷。

## 再试一次整体平移

给所有有效读数同时加 20，两侧相对高度应保持不变。这个试验可以验证公共零点偏移是否被抵消。如果安装倾斜造成横向坡度，就需要分别估计左右基准或拟合基准线。

我会在报告里并列保存左右特征、窗口位置和有效点数。两个凸起同时偏低时，高度差仍可接近零，单靠对称性无法判定装配质量。

## 参考与延伸

[Python 统计函数与中位数](https://docs.python.org/3/library/statistics.html) · [SciPy 峰值、峰间距与显著度](https://docs.scipy.org/doc/scipy/reference/generated/scipy.signal.find_peaks.html)
