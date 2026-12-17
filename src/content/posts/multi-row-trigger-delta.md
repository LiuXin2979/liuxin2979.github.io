---
title: "一条 SQL 改了多行，触发器怎样算对每个分组的增量"
description: "用临时快照模拟 inserted 与 deleted，复算跨组移动和数量修订"
date: "2026-12-17"
minutes: 4
topic: database
tags: ["SQL Server","触发器","T-SQL","批量处理"]
series: sql
example: sql
part: 8
order: -115
---

测试时只改一条记录，汇总数量始终正确。换成批量导入，一次更新多条，某些分组就没有同步。我遇到这种现象会先检查触发器里有没有把 inserted 直接赋给一个标量变量。

## 先在纸上算一遍

原来 A 有两条明细，数量 5 和 4，B 有一条数量 2。本次把 A 的第一条移到 B，第二条从 4 改为 2，再增加 C 的一条数量 3。B 原来的那一条没有变化，不出现在变化集合里。

```sql
SET NOCOUNT ON;
DECLARE @Old TABLE (Bucket char(1),Qty int);
DECLARE @New TABLE (Bucket char(1),Qty int);
INSERT @Old VALUES('A',5),('A',4);
INSERT @New VALUES('B',5),('A',2),('C',3);
WITH Deltas AS (
    SELECT Bucket, CAST(Qty AS bigint) AS Amount FROM @New
    UNION ALL
    SELECT Bucket, -CAST(Qty AS bigint) FROM @Old
)
SELECT Bucket, SUM(Amount) AS Delta FROM Deltas
GROUP BY Bucket ORDER BY Bucket;
```

A 减少 7，B 增加 5，C 增加 3。合计变化为 1，刚好等于明细数量总和的变化。若使用 UNION 去重，两条同组同数量的变化可能被合并成一条，因此要用 UNION ALL。

## 映射到实际触发器

这里的 @Old 和 @New 分别扮演 deleted、inserted。我用普通查询检查集合运算，没有创建真实触发器。纯新增时旧集合为空，纯删除时新集合为空，更新要同时考虑两侧。

再做一组对照，把两条相同数量同时移入同一个分组，检查汇总是否翻倍。正式实现还要处理目标组尚未存在、并发更新和事务回滚，并避免把耗时的外部调用放入触发器。

## 参考与延伸

[SQL Server 多行触发器](https://learn.microsoft.com/en-us/sql/relational-databases/triggers/create-dml-triggers-to-handle-multiple-rows-of-data?view=sql-server-ver17) · [inserted 与 deleted 表](https://learn.microsoft.com/en-us/sql/relational-databases/triggers/use-the-inserted-and-deleted-tables)
