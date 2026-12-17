---
title: "ADO.NET 换成 ORM，怎样确认查询结果没有悄悄改变"
description: "用 DataTableReader 和 LINQ 比较投影、空值与排序，给数据访问层重构留一组基准"
date: "2026-12-17"
minutes: 5
topic: database
tags: ["C#","ADO.NET","EF Core","SQL Server"]
series: sql
example: dotnet
part: 10
order: -113
---

旧报表用 IDataReader 一行行取值，新版准备用 ORM 做投影。我会先写一份很小的对照样本，里面同时放零、空值和乱序记录。这几种组合，比十条正常数据更容易暴露映射差异。

## 先定义可见结果

练习约定只显示名称和可选读数，按序号升序排列。旧路径使用 DataTableReader，另一条路径用 LINQ 表达投影。两条路径都从同一份内存数据读取，着重验证输出语义。

```csharp
using System.Data;

var table = new DataTable();
table.Columns.Add("Seq", typeof(int));
table.Columns.Add("Name", typeof(string));
table.Columns.Add("Value", typeof(int));
table.Rows.Add(2, "A", DBNull.Value);
table.Rows.Add(1, "B", 0);

var old = new List<(int Seq,string Text)>();
using (var reader = table.CreateDataReader()) {
    while (reader.Read()) {
        string v = reader.IsDBNull(2) ? "缺失" : reader.GetInt32(2).ToString();
        old.Add((reader.GetInt32(0),reader.GetString(1)+":"+v));
    }
}
var expected = old.OrderBy(x=>x.Seq).Select(x=>x.Text);
var rows = table.AsEnumerable().OrderBy(r=>r.Field<int>("Seq"))
    .Select(r=>r.Field<string>("Name")+":"+(r.Field<int?>("Value")?.ToString()??"缺失"))
    .ToArray();
Console.WriteLine(string.Join(",", rows));
Console.WriteLine(expected.SequenceEqual(rows));
```

预期为 `B:0,A:缺失` 和 True。若把投影中的空值替换成默认整数 0，第二行就会变为 False。若去掉排序，原始插入顺序也会暴露出来。

## 再检查真实的数据库执行

此处用的是 LINQ to Objects，没有验证 EF Core 的 SQL 翻译。迁移到 IQueryable 时，我会先在数据库端筛选并投影需要的原始列，取回后再做显示格式化。逐条查看生成 SQL，统计往返次数，尤其留意循环里触发的关联查询。

语义一致和性能改善需要分别证明。结果一样时，仍要用真实数据量的隔离副本核对传输列数、分页和查询计划。

## 参考与延伸

[EF Core 高效查询与投影](https://learn.microsoft.com/en-us/ef/core/performance/efficient-querying) · [ROW_NUMBER 排序规则](https://learn.microsoft.com/en-us/sql/t-sql/functions/row-number-transact-sql?view=sql-server-ver17)
