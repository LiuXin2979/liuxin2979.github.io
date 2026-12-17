---
title: "追溯查询的联合索引，等值列、时间列和返回列怎么放"
description: "用临时表验证半开时间窗与覆盖索引，说明为何小样本不适合承诺加速比例"
date: "2026-12-17"
minutes: 4
topic: database
tags: ["SQL Server","索引","查询优化"]
series: sql
example: sql
part: 7
order: -116
---

追溯页面一般先选产品，再给出起止时间，最后只展示几列读数。有人建议给每个字段加一个索引。我更想先把最常用的那条 SQL 单独拿出来，看看筛选、排序和返回分别需要哪些列。

## 让边界记录也参加试验

这个例子只查样品 A 在 5 月 2 日的记录。索引键从等值条件开始，接着是时间和同一时刻的排序号。ValueCode 只参与返回，放进包含列。临时表里有意插入第二天零点的数据。

```sql
SET NOCOUNT ON;
CREATE TABLE #Log (
    Part char(1), AtTime datetime2(3), Seq int, ValueCode int
);
INSERT #Log VALUES
('A','20250502',1,35),('A','2025-05-02T23:59:59.999',2,36),
('A','20250503',3,40),('B','20250502',4,99);
CREATE INDEX IX_Lab ON #Log(Part,AtTime,Seq) INCLUDE (ValueCode);
SELECT Seq,ValueCode FROM #Log
WHERE Part='A' AND AtTime >= '20250502' AND AtTime < '20250503'
ORDER BY AtTime,Seq;
```

输出是 `1,35` 和 `2,36` 这两条记录。若把上界写成小于等于第二天零点，第三条就被多算一次。把上界写死到 23:59:59 又可能漏掉带毫秒的读数。

## 我怎样评估索引有没有价值

我会先确认加索引前后的结果集合完全一致，再用有代表性的数据量对比逻辑读、实际执行计划、估算行数和执行时间。只有四条记录的表即使选择扫描也很合理。

另外还要看写入成本。包含列越宽，采集写入和维护索引需要的空间也可能越大。如果另一类报表只查时间、不选产品，这个键顺序未必适合它。更多对照步骤可以参考[逻辑读取量实验](/posts/sql-query-diagnostics/)。

## 参考与延伸

[SQL Server 索引体系与设计](https://learn.microsoft.com/en-us/sql/relational-databases/sql-server-index-design-guide?view=sql-server-ver17)
