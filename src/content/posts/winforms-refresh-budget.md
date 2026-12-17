---
title: "WinForms 每秒收到一千个点，界面该刷新几次"
description: "把采样、绘图和存盘拆开，用一秒钟的模拟波形验证峰值有没有跟着刷新频率一起丢掉"
date: "2026-12-17"
minutes: 4
topic: desktop
tags: ["C#","WinForms","实时曲线"]
series: desktop
example: dotnet
part: 5
order: -120
---

假设扭矩曲线滚得很顺，峰值却像被削平了一截。把刷新间隔缩短，窗口拖动又开始发涩。我会先往输入里放一个只持续一个采样周期的尖峰，分别核对原始记录、显示曲线和数值标签。

## 一帧需要保存多少信息

假设采集每毫秒得到一个值，界面每 50 毫秒画一次。显示“当前值”的标签只需要第 50 个读数。曲线如果也照做，一个出现在第 17 个读数上的尖峰就会消失。我的做法是让显示层每个时间桶保留最小值、最大值和最后一个值。需要还原峰谷先后顺序时，再记下极值的时间。

| 用途 | 每个时间桶留下什么 |
| --- | --- |
| 当前读数 | 最后一个有效样本和时间 |
| 缩略曲线 | 极值包络，必要时带发生顺序 |
| 复算和追溯 | 全部原始样本，独立存放 |

## 给曲线做一次尖峰试验

```csharp
var raw = Enumerable.Range(0, 1000)
    .Select(i => i == 16 ? 96 : 12);
var frames = raw.Chunk(50)
    .Select(w => (Low: w.Min(), High: w.Max(), Last: w[^1]))
    .ToArray();
Console.WriteLine($"{frames.Length} 帧，峰值 {frames.Max(f => f.High)}，末值 {frames[^1].Last}");
```

运行后得到 `20 帧，峰值 96，末值 12`。把 `f.High` 换成 `f.Last`，峰值立刻变成 12。这一处替换能判断测试样本有没有能力发现漏峰。

## 从等间隔样本回到窗口

上面的分桶依赖等间隔假设。实际接收可能成批到达，我按采样时间划桶，把一组完整结果交给 UI 线程。WinForms Timer 只负责取出可用的帧并请求重绘。UI 忙时 Tick 会推迟，所以时间轴要用原始时间戳。

最后再拖动窗口、最小化并恢复，比较原始样本数和图上极值。断采区间要留空，否则一条直线会掩盖中间的数据缺口。

## 参考与延伸

[WinForms Timer 的工作机制](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/controls/timer-component-overview-windows-forms) · [WinForms 跨线程访问控件](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/controls/how-to-make-thread-safe-calls)
