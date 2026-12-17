---
title: "OPC DA 放到 STA 后，怎样发现一条会卡住的同步等待"
description: "把 COM 调用和 UI 回调画成等待关系，在不挂起线程的情况下复现循环依赖"
date: "2026-12-17"
minutes: 4
topic: control
tags: ["C#","COM","STA","OPC DA"]
series: plc
example: dotnet
part: 8
order: -115
---

把 COM 调用集中到一个 STA 线程以后，偶尔仍会遇到关闭窗口时无响应。我排查时会先把“谁创建了对象”和“谁正在等谁”分别画出来。线程归属正确，也可能存在一个没有出口的等待环。

## 两条同步调用就够了

设 UI 发出读取请求并阻塞到任务完成。STA 正在处理请求，却又通过同步 Invoke 要求 UI 更新状态。UI 等 STA 返回，STA 等 UI 执行委托，两个参与者都没有继续处理下一个消息的机会。

我用一条线程最多等待一个目标的简化模型做检查。它不会启动真正的死锁。

```csharp
string Chain(Dictionary<string,string> waits)
{
    var path = new List<string>();
    string current = "UI";
    while (waits.TryGetValue(current, out var next)) {
        if (path.Contains(current))
            return string.Join(" -> ", path.Append(current));
        path.Add(current);
        current = next;
    }
    return "无环";
}
var waits = new Dictionary<string,string> {
    ["UI"] = "STA", ["STA"] = "UI"
};
Console.WriteLine(Chain(waits));
waits.Remove("STA");
Console.WriteLine(Chain(waits));
```

第一次输出 `UI -> STA -> UI`。改成只投递界面更新、无需等待 UI 返回，图里就少了一条边，第二次输出“无环”。

## 回到真正的 COM 宿主

我会在创建对象的线程上维护消息循环，记录入队、开始、结束三个时间点。长时间停在入队阶段，优先查队列和消息泵。已经进入调用却没有返回，就要继续查具体的服务交互。

这个模型不处理 COM 重入、锁和多个等待目标。关闭时还要停止接收新任务，明确处理队列里尚未开始的操作，并在所属线程释放资源。只设置 STA 标志无法自动完成这些工作。

## 参考与延伸

[Microsoft COM 单线程单元](https://learn.microsoft.com/en-us/windows/win32/com/single-threaded-apartments) · [WinForms 跨线程访问控件](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/controls/how-to-make-thread-safe-calls)
