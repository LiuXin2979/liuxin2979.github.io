---
title: "选垫时理论值落在两个规格之间，应该挑哪一个"
description: "把连续计算和离散选型拆开，枚举装配后的剩余量并识别多解"
date: "2026-12-17"
minutes: 3
topic: measurement
tags: ["Python","选垫","尺寸链","装配"]
series: measurement
example: python
part: 6
order: -115
---

有人问我，理论垫片厚度算成 25.6，四舍五入到 26 可不可以。要回答这个问题，我需要先知道装配后的目标余量、可用规格和多解时的选择规则。单独看理论厚度，无法决定最后的规格。

## 把规格放回尺寸链

用整数刻度演示一个简化模型。给定总间距 g 和垫片厚度 s，剩余量是 `g − s`。假设这次练习的余量允许 6 到 7，两个端点都包含，库存只有 20、25、26 三种规格。单位和范围均为虚构。

```python
def choices(gap, sizes, lower, upper):
    if lower > upper:
        raise ValueError("窗口颠倒")
    return [(s, gap-s) for s in sorted(set(sizes))
            if lower <= gap-s <= upper]

for g in [31,32,36]:
    print("候选", choices(g, [20,25,26], 6, 7))
```

31 只有一个候选，厚度 25，剩余量 6。32 同时允许 25 和 26。36 找不到任何候选。若程序一律取最接近的规格，第三组也会被强行分配一片。

## 我会怎样处理第二组

先把两个候选和各自的剩余量都显示出来。若工艺文件另有优先级，按经确认的规则筛选，并记录命中的规则版本。没有明确优先级时，应保留多解原因，不能让数据库碰巧返回的第一行决定选择。

回归测试还要包含单位转换、小数精度以及方向。若另一种结构里垫片增厚会增加目标量，必须重新列出尺寸链。这里的减法关系只属于这组演示数据。

## 参考与延伸

[Python 十进制定点运算](https://docs.python.org/3/library/decimal.html) · [NIST 关于偏倚与测量不确定度的讨论](https://www.nist.gov/publications/measurement-uncertainty-and-uncorrected-bias)
