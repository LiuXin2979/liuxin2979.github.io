---
title: "数据库升级脚本重复执行，怎样判断字段真的准备好了"
description: "用同一张临时表连续检查两次，区分字段不存在与类型不兼容"
date: "2026-12-17"
minutes: 4
topic: database
tags: ["SQL Server","数据库迁移","LocalDB"]
series: sql
example: sql
part: 9
order: -114
---

假设升级脚本只检查“字段存在”，一个旧版本里同名但类型不同的列就会被跳过。直到应用尝试写入，问题才暴露出来。我会给迁移脚本准备这样一个反例，把结构检查和实际修改分成两个步骤。

## 写出这次迁移的后置条件

这次练习给临时表添加一个可空的 int 列。若已经存在就不再添加，但每次都检查系统类型、长度与可空性。整段脚本只在当前 LocalDB 会话建立的临时表上演示。

```sql
SET NOCOUNT ON;
CREATE TABLE #Versioned (Id int NOT NULL);
DECLARE @n int=1;
WHILE @n<=2
BEGIN
    IF COL_LENGTH('tempdb..#Versioned','Revision') IS NULL
        ALTER TABLE #Versioned ADD Revision int NULL;
    SELECT @n AS RunNo, COL_LENGTH('tempdb..#Versioned','Revision') AS Bytes;
    SET @n+=1;
END;
SELECT COUNT(*) AS Compatible
FROM tempdb.sys.columns
WHERE object_id=OBJECT_ID('tempdb..#Versioned')
  AND name='Revision' AND system_type_id=TYPE_ID('int')
  AND max_length=4 AND is_nullable=1;
```

两次运行都读到长度 4，最后匹配到 1 列。把初始建表语句改成已经带有 `Revision real NULL`，新开连接再执行。real 也可能占四个字节，最后的类型检查却会返回 0。

## 为正式迁移准备反例

我会分别准备空库、旧版结构、升级一半和已经升级的副本，逐一执行预检、升级、复核和重复执行。元数据查询还受可见性影响，COL_LENGTH 返回空也可能是对象名或权限问题，不能据此盲目修改未知对象。

涉及精度、默认约束或现有数据时，还需要检查分布与转换损失。这里没有执行任何生产库迁移。

## 参考与延伸

[COL_LENGTH 的返回值和权限](https://learn.microsoft.com/en-us/sql/t-sql/functions/col-length-transact-sql?view=sql-server-ver17) · [SET XACT_ABORT 与错误回滚](https://learn.microsoft.com/en-us/sql/t-sql/statements/set-xact-abort-transact-sql)
