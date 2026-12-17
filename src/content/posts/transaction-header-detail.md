---
title: "主记录成功、明细失败，怎样验证事务真的回滚了"
description: "故意制造一次唯一键冲突，读取错误号和两张临时表的最终行数"
date: "2026-12-17"
minutes: 4
topic: database
tags: ["SQL Server","T-SQL","事务","LocalDB"]
series: sql
example: sql
part: 4
order: -119
---

一轮测量有一条汇总和多条明细。页面只查汇总时，偶尔能看到一条点进去却没有曲线的记录。要判断写入边界是否正确，我会主动让第二条明细失败，再看汇总是否也一起撤销。

## 让最后一次写入失败

在同一个本地测试连接中执行整段 SQL。两张临时表在事务前创建，便于回滚之后继续查询。第二次写入相同的复合主键，触发主键约束错误。

```sql
SET NOCOUNT ON;
SET XACT_ABORT ON;
CREATE TABLE #Run(RunId int PRIMARY KEY);
CREATE TABLE #Point(RunId int, Seq int, PRIMARY KEY(RunId,Seq));
BEGIN TRY
    BEGIN TRANSACTION;
    INSERT INTO #Run VALUES(7);
    INSERT INTO #Point VALUES(7,1);
    INSERT INTO #Point VALUES(7,1);
    COMMIT;
END TRY
BEGIN CATCH
    IF XACT_STATE() <> 0 ROLLBACK;
    SELECT ERROR_NUMBER() AS ErrorCode;
END CATCH;
SELECT (SELECT COUNT(*) FROM #Run) AS Runs,
       (SELECT COUNT(*) FROM #Point) AS Points;
```

预期先看到错误号 2627，然后两张表的记录数均为 0。新开一个测试连接，把最后一个序号改成 2，再运行就会得到 1 条汇总、2 条明细。

## 为什么要再查一次表

只有捕获异常，没有核实落库结果，仍可能遗漏一部分提交。例如汇总通过另一个独立连接提前写入，当前事务回滚就不会覆盖它。实际使用 ADO.NET 时，我会检查每个命令使用的连接和事务对象。

这里的 CATCH 为了展示错误号而结束。业务接口应继续向调用方传达失败，避免外层收到成功标记。若调用端在提交后失去连接，结果需要用稳定业务键核查，不能从连接异常推出一定回滚。

## 参考与延伸

[SET XACT_ABORT 与错误回滚](https://learn.microsoft.com/en-us/sql/t-sql/statements/set-xact-abort-transact-sql) · [XACT_STATE 事务状态](https://learn.microsoft.com/en-us/sql/t-sql/functions/xact-state-transact-sql?view=sql-server-ver15)
