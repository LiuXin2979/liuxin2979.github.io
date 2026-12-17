---
title: "加油量复核，计算值或实际值缺失时应该怎样显示"
description: "分开记录原始测量结果与复核结论，测试空值、零值和允许偏差边界"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["C#","加油量","复核","数据有效性"]
series: assembly
example: dotnet
part: 6
order: -115
---

我在比较两条油量记录时，先检查它们是否都真的存在。一个应用里，计算量可能来自称重差，实际量来自另一个数据源。如果两边都用默认的 0 补齐，缺失数据竟然能算出零偏差。

## 把复核拆成前提和计算

本例约定双方已经换算到同一个单位，工件与轮次已经核对过。两个数都存在才比较绝对差，允许偏差包含端点。缺任一项时给出不通过的原因。数字仅用于测试，未关联任何设备参数。

```csharp
string Review(decimal? derived, decimal? measured, decimal tolerance)
{
    if (tolerance < 0) return "配置无效";
    if (derived is null) return "缺计算值";
    if (measured is null) return "缺实际值";
    return Math.Abs(derived.Value - measured.Value) <= tolerance
        ? "通过" : "超差";
}
Console.WriteLine(Review(12m,12.2m,0.2m));
Console.WriteLine(Review(12m,12.21m,0.2m));
Console.WriteLine(Review(null,12m,0.2m));
Console.WriteLine(Review(12m,null,0.2m));
Console.WriteLine(Review(0m,0m,0.2m));
```

前两组只差 0.01，输出从通过变成超差。第三和第四组都不能通过，原因分别指向计算值和实际值。最后一组说明零有可能是有效输入。它只通过了数值一致性检查，是否满足加注目标要由另一条规则判断。

## 明细里不要只留一个差

我会保存两项原值、单位、来源时刻、复核限值和原因。若称重用质量单位，仪表用体积单位，先确认经认可的换算条件。即使界面显示的小数位相同，也不能假设这两个数已经可比。

如果配置刚好在采样与复核之间修改，回放要能找到当轮实际使用的版本。否则同一条历史记录会因为今天的设置不同而得到另一个解释。

## 参考与延伸

[Python 十进制定点运算](https://docs.python.org/3/library/decimal.html) · [质量与不合格项管理](https://learn.microsoft.com/en-us/dynamics365/supply-chain/inventory/quality-management-processes)
