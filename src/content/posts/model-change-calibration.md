---
title: "换型以后，哪些标定记录还能继续用"
description: "把产品映射到独立的标定组，推演同班切回和配置变化的结果"
date: "2026-12-17"
minutes: 4
topic: factory
tags: ["Python","MES","换型","标定"]
series: mes
example: python
part: 6
order: -115
---

我把一次换型简化成 A、B、A 三个时刻。A 已经完成标定，切到 B 时不能直接沿用 A 的记录。切回 A 时，又希望知道 A 原来的依据是否仍然成立。如果程序只有一个“已标定”布尔量，两种要求很容易互相打架。

## 一份记录只对一组条件负责

下面的演示约定 A 与 A2 经确认共享夹具组 G1，B 单独使用 G2。标定记录按工位、班次实例和组别查找，还要核对参数版本。组别关系是显式配置，不根据型号字符串的相似程度猜测。

```python
mapping = {"A":"G1", "A2":"G1", "B":"G2"}
records = {("台架","早班-1","G1"): "r1"}

def status(model, revision):
    if model not in mapping:
        return "未知型号"
    key = ("台架","早班-1",mapping[model])
    if key not in records:
        return "需标定"
    return "有效" if records[key] == revision else "版本变化"

for row in [("A","r1"),("B","r1"),("A2","r1"),("A","r2")]:
    print(status(*row))
```

第一次有效，第二次需标定，切回共享组仍有效，最后一次因版本变化失效。把 A2 移到独立组，第三个结果也应变成需标定。这能检验规则是否真正来自配置。

## 不要把“同班”当成唯一条件

我会继续问三个问题，夹具是否更换、标准件是否仍有效、是否存在主动撤销记录。每个问题都可能让一条本来有效的记录失效。新版本配置生效以后，还要考虑历史记录没有组别字段的情况。无法明确映射的记录不能推测为全部型号通用。

示例只推演标定记录的适用性，不产生生产许可，也没有修改设备状态。

## 参考与延伸

[工艺路线与工序](https://learn.microsoft.com/en-us/dynamics365/supply-chain/production-control/routes-operations) · [NIST 关于偏倚与测量不确定度的讨论](https://www.nist.gov/publications/measurement-uncertainty-and-uncorrected-bias)
