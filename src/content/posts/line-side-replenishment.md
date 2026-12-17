---
title: "线边要料如何把在途数量算进去"
description: "用库存位置、整箱包装和未结任务推演一次补料建议，检查重复呼叫"
date: "2026-12-17"
minutes: 3
topic: factory
tags: ["Python","物流","线边要料","看板"]
series: logistics
example: python
part: 3
order: -118
---

线边库存跌到下限，第一条要料任务已经受理，物料还在途中。下一次轮询如果只看货架上的数量，可能又发起同样的请求。我会先算一个包含在途量的库存位置，再决定是否需要产生新的建议。

## 用整箱数量做离线推演

约定库存位置等于在手量加已确认在途量，再扣除已预留量。低于 8 件时计算补到 20 件需要多少箱，每箱 6 件。这些数字是练习设定，方法是否适用要看实际的包装和补货政策。

```python
def suggest(stock, transit, reserved, pack=6):
    if min(stock, transit, reserved) < 0 or pack < 1:
        raise ValueError("inventory")
    position = stock + transit - reserved
    if position >= 8:
        return 0
    gap = 20 - position
    return (gap + pack-1) // pack

for data in [(7,0,1),(7,12,1),(9,0,1)]:
    print(suggest(*data), "箱")
```

第一组库存位置为 6，距离目标差 14 件，按整箱向上取整应为 3 箱。两箱只有 12 件，还差两件。订三箱时会比目标量多 4 件。第二组将已接受的在途量纳入计算，第三组恰好等于触发下限，都不会产生新建议。

## 库存变化与任务变化要对上

如果接收了六件，在手量增加六件的同时，未结在途量应减少六件。两个字段更新时刻错开，会使同一箱物料短暂计入两次。我会在同一数据版本上复算，检查任务取消、部分收货、重复签收和换箱规格。

示例允许整箱补货后稍高于目标量。若货位存在硬容量限制，还需要对超出容量的情况单独提示，不能把这个算式直接当作调度结果。

## 参考与延伸

[领料看板补货](https://learn.microsoft.com/en-us/dynamics365/supply-chain/warehousing/material-replenishment-withdrawal-kanban) · [物料补货策略](https://learn.microsoft.com/en-us/dynamics365/supply-chain/warehousing/replenishment)
