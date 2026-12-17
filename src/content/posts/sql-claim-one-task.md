---
title: "两个采集进程怎样避免同时领取同一条任务"
description: "用带条件的 UPDATE 和 OUTPUT 验证任务归属，再讨论并发时锁的作用"
date: "2026-12-17"
minutes: 3
topic: database
tags: ["SQL Server","并发","任务队列","T-SQL"]
series: sql
example: sql
part: 5
order: -118
---

一次处理任务的日志里出现了两条“准备执行”。如果两个消费者先各自查到待处理记录，再分两次更新任务状态，它们都有机会认为自己已经领到了任务。我会先把“我能不能领”和“这条归谁”合并成一次有条件的修改。

## 用同一条任务模拟两次竞争

以下脚本在本地临时表上依次尝试领取编号 1。第二个消费者仍然使用第一次看到的编号。条件中的 `Owner IS NULL` 要在实际更新时再次成立。

```sql
SET NOCOUNT ON;
CREATE TABLE #Todo(Id int PRIMARY KEY, Owner varchar(8) NULL);
INSERT #Todo VALUES(1,NULL);
UPDATE #Todo
SET Owner='A'
OUTPUT inserted.Id, inserted.Owner
WHERE Id=1 AND Owner IS NULL;
UPDATE #Todo
SET Owner='B'
WHERE Id=1 AND Owner IS NULL;
SELECT @@ROWCOUNT AS ClaimedByB;
SELECT Id,Owner FROM #Todo;
```

第一次返回 1 和 A，第二次影响行数为 0，最终归属仍是 A。把第二条语句的空值条件移掉，B 就能覆盖 A。这个对照能证明谓词的作用，单会话顺序执行还没有覆盖真实的阻塞时序。

## 怎样做双会话验证

我会在隔离的共享实验表上让 A 开启事务，更新后暂不提交，随后从另一连接尝试同一条件。分别观察 A 提交和回滚之后 B 的影响行数，记录隔离级别、等待与可能的更新冲突。连接私有的 #Todo 不能直接给第二个连接使用。

我另用 SQL Server LocalDB 的两条独立连接复核了这个条件，隔离级别为 READ COMMITTED。练习表由两个会话共享，并给每次测试分配不同的临时表名。两次在 A 事务结束前检查，B 的异步更新都还没有完成。

| A 的处理 | B 的更新行数 | 最终归属 |
| --- | --- | --- |
| 提交 | 0 | A |
| 回滚 | 1 | B |

这是单条主键记录的离线试验。换成其他隔离级别、索引或多条竞争任务时，等待和冲突行为仍须重新验证。

如果要先排序再选首条，可以在同一事务中研究 UPDLOCK 和适用条件下的 READPAST。锁提示受隔离级别、索引和锁粒度影响。领取成功只表示获得处理权，消费者中途退出后的恢复还要靠租约和业务去重。

## 参考与延伸

[SQL Server 表提示与锁语义](https://learn.microsoft.com/en-us/sql/t-sql/queries/hints-transact-sql-table?view=sql-server-ver17)
