---
title: "从 LabVIEW 迁移到 C#，我怎样比较同一轮测量"
description: "把数据流拆成可比较的中间结果，先发现采样起点差异，再检查最终指标"
date: "2026-12-17"
minutes: 4
topic: measurement
tags: ["Python","LabVIEW","C#","离线回放"]
series: gears
example: python
part: 2
order: -120
---

要把一段 LabVIEW 测量逻辑迁移到 C#，我的第一步是画出数据依赖。两个框图节点左右相邻，并不能单凭位置断定执行先后。把线上的数据、错误流和状态依赖整理清楚，才知道 C# 代码该在哪里等待、在哪里可以独立计算。

## 为什么只比较最终极差不够

两条曲线即使错开一个采样点，最大值和最小值也有可能完全一样。我会把同一轮虚构输入分别交给两边，再导出相同单位、相同字段顺序的中间结果。比较器遇到首个不一致时，返回它的样本编号和列名。

```python
from math import isclose, isfinite

def compare(a, b):
    if len(a) != len(b):
        return "长度不同"
    for i, (left, right) in enumerate(zip(a, b)):
        if len(left) != 2 or len(right) != 2:
            return "列数不同"
        for j, key in enumerate(["角度", "位置"]):
            x, y = left[j], right[j]
            if not (isfinite(x) and isfinite(y)
                    and isclose(x, y, abs_tol=1e-6, rel_tol=0)):
                return f"样本 {i} / {key}"
    return "一致"

base = [(0,10), (1,12), (2,11)]
print(compare(base, [(0,10), (2,12), (3,11)]))
print(compare(base, [(0,10), (1,12.0000001), (2,11)]))
```

第一次报 `样本 1 / 角度`，第二次在本例绝对容差内通过。刻意让位置列保持原样，就能看出最终极值比较漏掉了什么。

## 给迁移设置几道检查点

我一般按原始数组、有效区间、插值网格、滤波后曲线、最终结果的顺序核对。每一步单独约定单位、边界是否包含和容差。整数编号要求完全一致，浮点量按工程分辨率设容差。

这里验证的是比较器的辨错能力。只有实际把两个实现对同一批输入的输出拿来比较，才有依据评价迁移一致性。

## 参考与延伸

[NI 的 LabVIEW 数据流模型](https://www.ni.com/docs/en-US/bundle/labview/page/block-diagram-data-flow.html) · [NI 的 TDMS 文件结构](https://www.ni.com/en/support/documentation/supplemental/07/tdms-file-format-internal-structure.html)
