---
title: "实时曲线只保留最后两秒，怎样避免每次都搬动整个数组"
description: "用环形缓冲保存固定窗口的波形，核对回绕后的时间顺序和缺点标记"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["C#","曲线","环形缓冲","实时采集"]
series: analytics
example: dotnet
part: 8
order: -113
---

每次收到一个点就在列表末尾添加，再删除第一项。窗口很小时看不出问题，曲线增长后就会频繁搬动数组。对于只显示最近一段时间的场景，我更愿意先固定内存，再让写入位置绕回起点。

## 用四个位置模拟一个显示窗口

假设每秒两个样本，两秒对应四个位置。这里用采样序号代替完整的时间和值，并故意跳过序号 5。next 始终表示下一个写入位置，used 表示有效点数。

```csharp
var ring = new int[4];
int next = 0, used = 0;
foreach (int seq in new[]{1,2,3,4,6,7}) {
    ring[next] = seq;
    next = (next+1) % ring.Length;
    used = Math.Min(used+1, ring.Length);
}
int begin = (next-used+ring.Length) % ring.Length;
var ordered = Enumerable.Range(0,used)
    .Select(i => ring[(begin+i)%ring.Length]).ToArray();
Console.WriteLine(string.Join(" ", ordered));
for (int i=1;i<used;i++)
    if (ordered[i] != ordered[i-1]+1)
        Console.WriteLine($"缺口 {ordered[i-1]}->{ordered[i]}");
```

物理数组发生回绕，读出来的顺序仍然是 3、4、6、7。第二行标出 4 到 6 之间有缺口。只输入前两个点时，也应该只输出两个有效值，不能把未写入的零填到曲线开头。

## 固定点数和固定时长的区别

采样率变化或者中途断采后，四个有效点覆盖的真实时间不一定是两秒。若需求严格限定最近两秒，我会再按时间戳裁剪，并对长间隔断开连线。容量根据预计峰值采样率和内存预算设定。

写入一个点是常数级操作，生成完整有序快照仍要遍历窗口。并发采集时要保证指针和数据属于同一份快照。环形显示缓存允许覆盖旧值，原始波形的持久化需要单独处理。

## 参考与延伸

[.NET Channels 与有界队列](https://learn.microsoft.com/en-us/dotnet/core/extensions/channels) · [NI 同步采集原理](https://www.ni.com/en/support/documentation/supplemental/10/synchronization-explained.html)
