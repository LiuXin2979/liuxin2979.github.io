---
title: "同一条并发队列，为什么不能同时装状态和结果"
description: "对比有界 Channel 的等待与淘汰策略，设计能观察到积压的消费端"
date: "2026-12-17"
minutes: 5
topic: desktop
tags: ["C#","并发队列","Channels"]
series: desktop
example: dotnet
part: 7
order: -118
---

界面只关心最近一次温度，追溯库却要知道每个工件的测量结果。我把两类消息放在同一张纸上推演，发现只用一个“队列满了就丢最旧”的策略，很快就会丢掉一件产品的历史记录。

## 给消费者制造一次停顿

先让消费者停住，连续送入四条记录，缓冲区只有两个位置。下面用 .NET 的 Channel 做实验。`DropOldest` 允许用新状态替换过时状态。`Wait` 模式下尝试同步写入时，如果队列满了，`TryWrite` 会返回失败，调用方可以明确看见未接收的记录。

```csharp
using System.Threading.Channels;

var state = Channel.CreateBounded<int>(new BoundedChannelOptions(2) {
    FullMode = BoundedChannelFullMode.DropOldest
});
var results = Channel.CreateBounded<int>(2);
var pending = new List<int>();
foreach (int i in new[] {1, 2, 3, 4}) {
    state.Writer.TryWrite(i);
    if (!results.Writer.TryWrite(i)) pending.Add(i);
}
state.Writer.Complete();
results.Writer.Complete();
Console.Write("状态");
await foreach (int x in state.Reader.ReadAllAsync()) Console.Write(" " + x);
Console.Write("\n结果");
await foreach (int x in results.Reader.ReadAllAsync()) Console.Write(" " + x);
Console.WriteLine("\n未入队 " + string.Join(" ", pending));
```

状态读到 3、4，结果读到 1、2，3、4 明确留在待处理列表里。这个列表仅为了展示拒绝路径，进程退出时它会一起消失。

## 把“没接收”和“没保存”分开

可以暂停的生产者适合使用带取消令牌的 `WriteAsync`。对不能阻塞的设备回调，我会单独记录积压量、拒绝次数和最老一条的等待时间，设计可恢复的本地存储，并给结果分配去重键。

验收时除了看队列是否清空，还要对比输入编号集合与最终提交编号集合。取走最后一条消息的瞬间，数据库事务可能还没有完成。

## 参考与延伸

[.NET Channels 与有界队列](https://learn.microsoft.com/en-us/dotnet/core/extensions/channels)
