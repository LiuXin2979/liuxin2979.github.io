---
title: "如何使用 LocalDB 给工业软件做数据库回归测试"
description: "用一张临时表同时跑旧查询和修正查询，确认测试样本确实能够暴露重复计数"
date: "2026-12-17"
minutes: 4
topic: delivery
tags: ["SQL Server","LocalDB","回归测试","离线验证"]
series: delivery
example: sql
part: 8
order: -113
---

我给数据库修复写回归时，最希望先看到一次失败。要是旧版查询和新版查询都能通过同一组样本，这份测试很可能没有触及真正的缺陷。下面模拟一件产品在同一工序复测，两次都留下了完成记录。

## 在本机重建一个最小反例

安装 SQL Server Express LocalDB 后，可以为练习创建单独的命名实例。连接本机实验实例的 tempdb，用同一个新查询窗口执行以下脚本。开头检查连接类型和数据库，数据只存在于这个连接的临时表里。

```sql
SET NOCOUNT ON;
IF COALESCE(CONVERT(int,SERVERPROPERTY('IsLocalDB')),0)<>1 OR DB_NAME()<>'tempdb'
    THROW 50001, 'LocalDB tempdb only', 1;
CREATE TABLE #Events(Item char(1), StepId int, Attempt int, Done bit);
INSERT #Events VALUES ('A',1,1,1),('A',1,2,1),('B',1,1,0);
SELECT 'OLD',COUNT(*) FROM #Events WHERE Done=1;
WITH Ranked AS (
    SELECT *, ROW_NUMBER() OVER (
        PARTITION BY Item,StepId ORDER BY Attempt DESC
    ) AS pos
    FROM #Events
)
SELECT 'NEW',COUNT(*) FROM Ranked WHERE pos=1 AND Done=1;
```

旧查询数到两条完成记录，新查询只数到一个当前已完成的工件工序组合。这里把统计对象定义为每件产品每道工序的最新一次尝试。如果报表要统计操作次数，第一条查询反而更接近需求。

## 再添两组样本

把 A 的第二次结果改成 0，新查询应得到 0。再添加 A 在另一道工序的完成记录，应当单独计入。若一次尝试可以有多条明细，还要补唯一的排序字段和明细汇总约定。

我会把数据库脚本、预期结果、连接类型和测试实际使用的程序版本一起保留。这里比较的是两条演示查询，尚未覆盖生产库权限、网络延迟和真实并发负载。

## 参考与延伸

[SQL Server Express LocalDB](https://learn.microsoft.com/en-us/sql/database-engine/configure-windows/sql-server-express-localdb) · [ROW_NUMBER 排序规则](https://learn.microsoft.com/en-us/sql/t-sql/functions/row-number-transact-sql?view=sql-server-ver17)
