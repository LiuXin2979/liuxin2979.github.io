---
title: "BOM 防错为什么不能只比较零件种类"
description: "用计数器检查缺件、多装和替代件，区分同一条码重复扫码与多件需求"
date: "2026-12-17"
minutes: 4
topic: factory
tags: ["Python","MES","BOM","装配防错"]
series: mes
example: python
part: 2
order: -119
---

假设一件样品需要两个环和一个盖，现场扫到了环、环、盖、盖。只比较名称集合，两边都是“环、盖”。但如果前两个环来自同一串码，实际还缺一个环，并且多出一个盖。

## 两次计数使用不同的键

我先按唯一序列号去掉扫码重发，再按物料代码统计真实件数。这里有个明确前提，练习里的每件零件都有自己的唯一序列号。供应商批次号不能直接拿来做单件去重。

```python
from collections import Counter

need = Counter({"环":2, "盖":1})
scans = [("R1","环"),("R1","环"),("C1","盖"),("C2","盖")]
seen, repeats = {}, []
for serial, item in scans:
    if serial in seen:
        if seen[serial] != item:
            raise ValueError("同码异料")
        repeats.append(serial)
        continue
    seen[serial] = item
actual = Counter(seen.values())
print("缺少", dict(need-actual))
print("多出", dict(actual-need))
print("重复", repeats)
```

预期得到缺少一个环、多出一个盖、R1 被重复扫描。把第二个 R1 改成 R2，再移除 C2，三项异常都会清空。

## 替代件怎么处理

如果某种环有批准的替代料，我会先按产品版本、工序和生效日期找出候选关系。一个实物只能占用一个需求位置。若两组需求都接受同一替代料，逐行贪心分配可能让后面的专用位置缺件，需要明确优先顺序或做完整匹配。

保存结果时仍要保留实际扫入的物料和序列号。只存归并后的 BOM 名称，后续追溯就无法还原究竟装了哪个零件。

## 参考与延伸

[物料清单与版本管理](https://learn.microsoft.com/en-us/dynamics365/supply-chain/production-control/bill-of-material-bom) · [GS1 全球追溯标准](https://ref.gs1.org/standards/global-traceability/2.0.0/#page=16)
