---
title: "点击取消以后，旧查询为什么还能覆盖新结果"
description: "用受控的完成顺序复现异步竞态，再给结果提交加上轮次检查"
date: "2026-12-17"
minutes: 4
topic: desktop
tags: ["C#","WinForms","异步","取消令牌"]
series: desktop
example: dotnet
part: 6
order: -119
---

查历史记录时，我先选了昨天，再改成今天。今天的数据很快显示出来，过两秒却变回昨天。日志里确实有“已请求取消”，但慢查询在收到请求之前就已经把结果送到了返回队列。

## 取消和提交有两个时间点

`CancellationToken` 让底层操作有机会停止。即使已经调用 `Cancel()`，不检查令牌的旧库仍可能正常返回。我会在界面上再加一道检查。每次发起新查询，就给这一轮分配一个编号，只有仍然持有最新编号的回调才可以更新界面。

## 让第二次请求先完成

用两个手动控制的任务代替数据库，不靠延时猜测谁先返回。下面故意模拟了忽略取消的底层调用。

```csharp
int latest = 0;
string current = "";
async Task Load(Task<string> reply)
{
    int mine = ++latest;
    string value = await reply;
    if (mine != latest) {
        Console.WriteLine("忽略 " + value);
        return;
    }
    current = value;
    Console.WriteLine("保存 " + value);
}
var slow = new TaskCompletionSource<string>();
var first = Load(slow.Task);
await Load(Task.FromResult("B"));
slow.SetResult("A");
await first;
Console.WriteLine("当前 " + current);
```

输出依次是“保存 B”“忽略 A”“当前 B”。去掉轮次判断，末行会变成“当前 A”。两个请求都成功，错误发生在结果归属上。

## 收尾代码也会争用界面

在窗体里我把发起请求和最后提交都安排在 UI 线程。若从多个线程发起，就要把编号分配和提交检查纳入同步策略。只用原子递增并不能保护检查之后的整段更新。

旧请求的 `finally` 也可能把新请求的进度条关掉。测试时我会多加两种顺序，旧请求抛错和窗口先关闭。关闭时先让当前编号失效，再请求取消，避免返回结果继续访问已经释放的控件。

## 参考与延伸

[.NET 托管线程的协作取消](https://learn.microsoft.com/en-us/dotnet/standard/threading/cancellation-in-managed-threads) · [WinForms 跨线程访问控件](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/controls/how-to-make-thread-safe-calls)
