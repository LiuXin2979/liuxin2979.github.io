---
title: "SqlBulkCopy 批量写入时，怎样证明这一批数据完整"
description: "在独立 LocalDB 会话中把列顺序故意打乱，用显式映射和汇总校验检查暂存结果"
date: "2026-12-17"
minutes: 7
topic: database
tags: ["C#","SQL Server","SqlBulkCopy","LocalDB"]
series: sql
example: framework
part: 3
order: -120
---

三万条测量明细逐行写入，主要时间总花在哪里？我会先拆开客户端构造数据、传输和数据库执行。批量传输可以减少往返，但如果源列和目标列碰巧都是整数，映射错误时连类型检查都不一定能发现。

## 做一次反序列测试

这个练习只连接专用的本机 LocalDB 实例。安装 SQL Server Express LocalDB 后，在独立实验环境运行 `SqlLocalDB create BlogExamples1217 -s`。使用 .NET Framework 4.8 控制台项目，引用 System.Data。临时表只在当前连接中可见。

```csharp
// .NET Framework 4.8
using System;
using System.Data;
using System.Data.SqlClient;

class Demo {
    static void Main() {
        var b = new SqlConnectionStringBuilder {
            DataSource = @"(localdb)\BlogExamples1217",
            InitialCatalog = "tempdb", IntegratedSecurity = true
        };
        var data = new DataTable();
        data.Columns.Add("Reading", typeof(int));
        data.Columns.Add("Seq", typeof(int));
        for (int i = 1; i <= 3; i++) data.Rows.Add(10*i, i);
        using (var db = new SqlConnection(b.ConnectionString)) {
            db.Open();
            using (var cmd = db.CreateCommand()) {
                cmd.CommandText = "CREATE TABLE #Sample(Seq int PRIMARY KEY, Reading int)";
                cmd.ExecuteNonQuery();
                using (var copy = new SqlBulkCopy(db)) {
                    copy.DestinationTableName = "#Sample";
                    copy.ColumnMappings.Add("Seq", "Seq");
                    copy.ColumnMappings.Add("Reading", "Reading");
                    copy.WriteToServer(data);
                }
                cmd.CommandText = "SELECT COUNT(*), SUM(Reading) FROM #Sample";
                using (var r = cmd.ExecuteReader()) {
                    r.Read();
                    Console.WriteLine("{0} / {1}", r[0], r[1]);
                }
            }
        }
    }
}
```

表格按 Reading、Seq 排列，目标表却按 Seq、Reading 排列。由于显式指定映射，运行得到 `3 / 60`。在这个独立例子里同时去掉两个映射，再运行会看到行数仍是 3，合计却变成 6。

## 暂存之后核对什么

我先校验批次标识、行数和唯一键，再检查关键列的空值与范围。合计只能捕捉部分错误，两条记录的数值互换就不会改变它。更严格的测试需要按编号逐项比较。

批大小控制一次传输的组织方式，事务边界要单独设计。若还要从暂存区合并到业务表，必须明确部分失败后哪些内容可以重做，以及重复提交如何识别。

## 参考与延伸

[SqlBulkCopy 与事务边界](https://learn.microsoft.com/en-us/sql/connect/ado-net/sql/transaction-bulk-copy-operations) · [SQL Server Express LocalDB](https://learn.microsoft.com/en-us/sql/database-engine/configure-windows/sql-server-express-localdb)
