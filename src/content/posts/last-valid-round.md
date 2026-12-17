---
title: "窗口函数选最后一次检测，先筛状态还是先排序"
description: "用相同时间戳和复测失败记录，对比两种查询得到的业务答案"
date: "2026-12-17"
minutes: 4
topic: database
tags: ["SQL Server","窗口函数","复测","追溯"]
series: sql
example: sql
part: 6
order: -117
---

某件产品下午返修，最新一轮检测没有通过。报表却显示上午的 OK。SQL 的语法没有问题，真正的分歧在“最后一次检测”和“最后一次通过的检测”这两个问题上。

## 给时间戳相同的记录补一个顺序

我用事件序号表示同一时刻的先后关系。每个工件单独分区，先按发生时刻降序，再按序号降序。这里明确约定序号与业务发生顺序一致。

```sql
SET NOCOUNT ON;
DECLARE @History TABLE(
    Part char(1), Seq int, SampleAt time(0), Verdict varchar(2)
);
INSERT @History VALUES
('A',1,'09:00','OK'),('A',2,'14:00','OK'),
('A',3,'14:00','NG'),('B',4,'11:00','OK');
WITH Ranked AS (
    SELECT *, ROW_NUMBER() OVER(
        PARTITION BY Part ORDER BY SampleAt DESC, Seq DESC
    ) AS rn
    FROM @History
)
SELECT Part,Seq,Verdict FROM Ranked
WHERE rn=1 ORDER BY Part;
```

结果是 A 的第 3 条 NG 和 B 的第 4 条 OK。把 `WHERE Verdict='OK'` 放进 Ranked 的 FROM 后面，A 就会返回第 2 条。若把相同的条件放在最外层并保留 rn=1，结果只剩 B。

## 先把“有效”写成定义

作废记录、测试件和不属于当前工序的数据可能不参与排名。这些条件要在窗口之前明确。正常记录里的 NG 是真实业务结果，通常不能为了展示通过率就提前过滤。

正式追溯还要核对分区是否需要带上工位、螺栓位置和返修轮次。入库自增号只反映插入顺序，遇到迟到数据时它不一定代表发生顺序。以上样本只跨同一天，跨日记录需使用完整日期时间。

## 参考与延伸

[ROW_NUMBER 排序规则](https://learn.microsoft.com/en-us/sql/t-sql/functions/row-number-transact-sql?view=sql-server-ver17)
