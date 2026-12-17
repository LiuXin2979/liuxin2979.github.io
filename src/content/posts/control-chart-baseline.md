---
title: "均值控制图的界限，为什么不能随着异常点一起移动"
description: "用固定子组大小复算 X̄ 图基线，检验新点超界时的提示"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["Python","SPC","控制图","极差"]
series: analytics
example: python
part: 3
order: -118
---

每来一组新数据就重新计算中心线和上下界，画面看起来一直在跟随过程变化。可一旦过程真的发生偏移，界限也会被拉向新位置。我通常把建立参考基线和监视后续数据分成两个阶段。

## 固定子组大小做一次手算

这组练习每组五个点，三个参考组的均值分别为 10、11、12，极差都是 4。使用 X̄-R 方法，组大小为 5 时，均值图系数 A₂ 取 0.577。上下控制限为总平均值加减 A₂ 与平均极差的乘积。

```python
from statistics import mean

reference = [[8,9,10,11,12],[9,10,11,12,13],[10,11,12,13,14]]
if any(len(g)!=5 for g in reference):
    raise ValueError("子组大小不匹配")
center = mean(mean(g) for g in reference)
rbar = mean(max(g)-min(g) for g in reference)
lo, hi = center - 0.577*rbar, center + 0.577*rbar
print(f"{lo:.3f} {center:.3f} {hi:.3f}")
for group in [[11,12,13,14,15],[12,13,14,15,16]]:
    x = mean(group)
    print(x, "界内" if lo <= x <= hi else "超界")
```

算出的区间为 8.692 至 13.308，中心线为 11。后续均值 13 在界内，14 超上界。两个判断使用同一份参考参数，便于回放。

## 超界点和不合格件要分开看

控制图用来提示过程出现值得调查的变化，不等于单件产品已经超出规格。正式建立基线时，我会先评估组内极差的稳定性、合理子组和参考期是否充分。这里只用三组来复算公式，不足以建立现场控制界限。

当组大小变化时系数也要跟着重新选择。若每个时刻只有一个读数，可进一步考察单值与移动极差图，不能把一个点硬套进五件一组的常数表。

## 参考与延伸

[NIST 均值与极差控制图](https://www.itl.nist.gov/div898/handbook/pmc/section3/pmc321.htm) · [NIST 单值控制图](https://itl.nist.gov/div898/handbook/pmc/section3/pmc322.htm)
