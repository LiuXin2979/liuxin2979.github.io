---
title: "返修以后怎样做下线复核，别让两次 OK 顶替两个位置"
description: "按必需位置、有效轮次和最新事件逐项核对，识别缺失、返修失败和未完成"
date: "2026-12-17"
minutes: 4
topic: factory
tags: ["Python","返修","下线复核","MES"]
series: mes
example: python
part: 8
order: -113
---

一件样品要求 A 和 B 两个位置都通过。查询到两条 OK 就算完成，遇到同一个位置重复拧紧时会出问题。更棘手的是，B 曾经通过，返修拆装后又测了一次，这时还能否使用旧结果？

## 先确定哪些结果仍有资格参与复核

我给每个位置维护独立的有效轮次。A 没有拆动，仍然使用第一轮。B 已经返修，只检查第二轮。每条事件还有一个严格递增的序号，用来确定同一轮的最后一次记录。

```python
required = {"A":1, "B":2}
events = [("A",1,1,True), ("A",1,2,True), ("B",1,3,True)]

def inspect(rows):
    issues = []
    for seat, current in required.items():
        selected = [(seq,ok) for s,r,seq,ok in rows if (s,r)==(seat,current)]
        if not selected:
            issues.append(seat+" 缺失")
        elif len({seq for seq,ok in selected}) != len(selected):
            issues.append(seat+" 序号冲突")
        elif not max(selected, key=lambda p:p[0])[1]:
            issues.append(seat+" 未通过")
    return "、".join(issues) or "完整"

print(inspect(events))
events.append(("B",2,4,False))
print(inspect(events))
events.append(("B",2,5,True))
print(inspect(events))
```

第一次虽然已经有三条成功记录，B 在当前轮仍然缺失。第二次 B 有记录却未通过。第三次新记录使这组虚构条件完整。把事件列表倒序，输出应保持不变。

## 复核范围由返修内容决定

如果返修影响到相邻位置，受影响位置也要按已确认的规则失效。是否允许同轮覆盖、是否要求重新标定，都必须在确定有效集合之前决定。空的必需位置清单也应先检查配置，避免空集合被误读为全部满足。

这里的“完整”只表达这一组数据的覆盖情况。更多装配、测量和追溯要求仍须独立核对。

## 参考与延伸

[质量与不合格项管理](https://learn.microsoft.com/en-us/dynamics365/supply-chain/inventory/quality-management-processes) · [GS1 全球追溯标准](https://ref.gs1.org/standards/global-traceability/2.0.0/#page=16)
