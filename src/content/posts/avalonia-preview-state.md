---
title: "Avalonia 离线预览如何覆盖缺数据、过期和零值"
description: "分离设备输入与显示状态，让同一套 ViewModel 在无硬件的机器上也能复现异常画面"
date: "2026-12-17"
minutes: 4
topic: desktop
tags: ["C#","Avalonia","MVVM","离线验证"]
series: desktop
example: dotnet
part: 12
order: -113
---

做跨平台界面预览时，我最先准备的样本往往是一串零。它能暴露一个问题，程序是否把正常的零读数和没有收到数据画成了同一种状态。设备离线时显示一个看似可信的 0.0，很容易让人误读。

## 给视图一份可以独立解释的状态

我把输入拆成读数、数据年龄和有效性，再由一段纯函数转换成显示文字。Avalonia 视图只绑定转换后的属性。设计期可以提供固定的 DataContext，运行期再接入订阅源，两边使用相同的转换规则。

```csharp
using System.Globalization;

string Display(double? value, int ageMs)
{
    if (value is null) return "等待采样";
    if (!double.IsFinite(value.Value) || ageMs < 0) return "读数无效";
    if (ageMs > 800) return "数据过期";
    return value.Value.ToString("F1", CultureInfo.InvariantCulture) + " kPa";
}
Console.WriteLine(Display(null, 0));
Console.WriteLine(Display(0, 800));
Console.WriteLine(Display(0, 801));
Console.WriteLine(Display(double.NaN, 10));
```

在这个虚构的刷新约定中，800 毫秒仍显示 `0.0 kPa`，多 1 毫秒就显示“数据过期”。首行是等待采样，末行是无效值。阈值来自本次试验，实际应用要根据数据刷新约定确定。

## 静态预览还漏了什么

当设备完全停止推送时，数据年龄仍在增长。只在收到回调时计算年龄，界面会一直保留最后一个正常值。我会给 ViewModel 注入一个可推进的时钟，多跑一步“没有新消息，时间继续前进”的测试。

最后再检查窄窗口、深色模式和长单位名。离线函数验证状态分支，控件是否截字、焦点是否能移动，还得在真实的 Avalonia 视图中验证。

## 参考与延伸

[Avalonia 数据绑定](https://docs.avaloniaui.net/docs/data-binding/introduction-to-data-binding) · [WPF 属性变更通知](https://learn.microsoft.com/en-us/dotnet/desktop/wpf/data/how-to-implement-property-change-notification)
