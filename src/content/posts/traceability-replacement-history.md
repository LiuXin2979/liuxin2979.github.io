---
title: "零件换装以后，如何同时查到现在和当时的装配关系"
description: "用生效区间保留拆装历史，检查换件时刻的归属和重叠记录"
date: "2026-12-17"
minutes: 3
topic: factory
tags: ["Python","MES","扫码追溯","返修"]
series: mes
example: python
part: 4
order: -117
---

一件产品返修后换了一只零件。如果把旧绑定直接改成新条码，当前查询看起来很干净，质量分析却再也查不到第一次检测时装的是什么。我倾向于把“当前装配关系”和“历史变化过程”放回同一条时间线上。

## 用半开区间表示一段装配关系

练习只看同一产品上的一个位置。R1 从时刻 2 生效，在 10 拆下，R2 正好在 10 装入，到 16 拆下。开始包含、结束不包含，这样在时刻 10 就不会同时选到两只零件。

```python
history = [
    ("P","左","R1",2,10),
    ("P","左","R2",10,16),
    ("P","右","R3",2,None),
]

def at(part, seat, t):
    rows = [serial for p,s,serial,start,end in history
            if (p,s)==(part,seat) and start <= t and (end is None or t < end)]
    if len(rows)>1:
        raise ValueError("装配区间重叠")
    return rows[0] if rows else "未装"

for t in [9,10,16]:
    print(f"{t:02d}", at("P","左",t))
```

时刻 9 读到 R1，10 读到 R2，16 为未装。把第一段的结束时间改成 11，时刻 10 会命中两条记录，程序明确报告重叠。

## 发生时间和录入时间都要留

如果返修事件第二天才补录，我仍然希望按真实发生时间还原当时状态，同时能看见它何时被补录。每次拆装最好有独立事件标识、原因和原始扫码信息，重发时沿用事件标识去重。

实际查询还要处理时间精度。多个事件落在同一秒时，应有明确的先后序号，不能靠数据库的默认返回顺序决定哪件在前。

## 参考与延伸

[GS1 全球追溯标准](https://ref.gs1.org/standards/global-traceability/2.0.0/#page=16) · [GS1 序列化与唯一标识](https://support.gs1.org/support/solutions/articles/43000734238-how-does-serialisation-differ-from-unique-identification-in-the-gs1-system-/)
