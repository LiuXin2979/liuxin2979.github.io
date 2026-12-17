---
title: "ATEQ 试漏曲线，先找对测试段再算压力变化"
description: "把充气、稳压、测试和排气分开，比较全程极差与测试段压差"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["Python","ATEQ","试漏","压力曲线"]
series: assembly
example: python
part: 1
order: -120
---

试漏曲线从零迅速升高，经过一段平台，又很快回落。第一次把整段波形交给通用统计函数，排气时的下降也被计入了变化量。这个结果可以描述一轮曲线的范围，却很难回答测试时压力变化了多少。

## 从阶段标记切片

我优先使用能和采样点对应的阶段记录。下面是人为构造的表压序列，状态字已经转成易读名称。它仅用于解释切片，和某台仪器的实际输出格式无关。

```python
rows = [(0,"fill",0),(1,"fill",510),(2,"settle",505),
        (3,"test",500),(4,"test",498),(5,"test",494),(6,"vent",0)]
p = [v for t,phase,v in rows]
positions = [i for i,r in enumerate(rows) if r[1]=="test"]
if len(positions)<2 or positions[-1]-positions[0]+1 != len(positions):
    raise ValueError("测试段缺失或不连续")
first, last = rows[positions[0]], rows[positions[-1]]
print("全程极差", max(p)-min(p))
print("测试压降", first[2]-last[2])
print("采样跨度", last[0]-first[0])
```

全程的最大最小差是 510，测试段从 500 下降到 494，压降只有 6。测试段里有三个点，但首尾时间只跨了两个间隔。若把点数直接当作持续时间，后续估计出来的斜率也会偏差。

## 一张图上应该保留什么

我会在曲线上标出实际阶段边界、压力通道名称和单位，再叠加仪器给出的结果。测试阶段的表压、差压和已经折算的漏率需要分别解释。这个例子没有做体积、温度或参考腔补偿，不能把 6 直接读作泄漏量。

把中间一个 test 改成 settle，程序会拒绝把两段测试拼起来。若同一轮允许多段测试，应先按段号分开复算。

## 参考与延伸

[ATEQ 测试周期与各阶段说明](https://ateq-leaktesting.com/wp-content/uploads/2024/02/QML_F28Plus_A_394_R00_WEB_01_ENG_2024027.pdf#page=8)
