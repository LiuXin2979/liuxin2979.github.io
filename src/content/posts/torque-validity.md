---
title: "扭矩通道缺数据，极差为什么不能默认为零"
description: "用显式状态区分恒定扭矩、全缺测、部分缺测和无效采样"
date: "2026-12-17"
minutes: 4
topic: measurement
tags: ["C#","扭矩","数据有效性","齿轮间隙"]
series: gears
example: dotnet
part: 7
order: -115
---

扭矩波动为零听起来很理想，但打开文件后，扭矩列可能根本不存在。我更希望读者能从结果本身区分“确实没有变化”和“没有证据计算变化”。这两种状态在报表里都写成 0，后面的统计就很难补救。

## 给指标一个明确的前提

在这次练习里，扭矩波动 N1 定义为整轮有效样本的最大值减最小值。为了演示缺失处理，先假定期望采样数已知、每个位置都必须有一条有限读数。真实通道可能独立采样，应使用该通道自己的时间范围与完整性约定。

```csharp
string Metric(double?[] values, int expected)
{
    if (values.Length == 0) return "无样本";
    if (expected < 2 || values.Length != expected ||
        values.Any(v => !v.HasValue || !double.IsFinite(v.Value)))
        return "不完整";
    double[] xs = values.Select(v => v!.Value).ToArray();
    return "有效 " + (xs.Max() - xs.Min());
}
Console.WriteLine(Metric([4,4,4],3));
Console.WriteLine(Metric([],3));
Console.WriteLine(Metric([4,null,7],3));
Console.WriteLine(Metric([4,5,7],3));
```

第一组为“有效 0”，最后一组为“有效 3”。中间两组返回无样本与不完整。把 null 换成 `double.NaN`，也应进入不完整分支。

## 仍可以复算哪些部分

我会单独保留角度曲线和扭矩指标的可用状态。角度对齐成立时可以展示角度结果，同时把 N1 标成不可计算。若整轮判定要求 N1，有效证据不足时就不能给出整轮合格结论。

还有一类更隐蔽的错误，样本个数对了，但有一个重复序号顶替了另一个缺失序号。只有进一步检查序号与时间连续性，才能发现它。

## 参考与延伸

[NI 同步采集原理](https://www.ni.com/en/support/documentation/supplemental/10/synchronization-explained.html) · [NIST 关于偏倚与测量不确定度的讨论](https://www.nist.gov/publications/measurement-uncertainty-and-uncorrected-bias)
