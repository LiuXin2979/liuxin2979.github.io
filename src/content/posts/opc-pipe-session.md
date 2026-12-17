---
title: "用命名管道隔离 OPC 宿主，重启后还认得旧回复吗"
description: "设计会话号、关联号和长度字段，拒绝上一个宿主遗留的响应"
date: "2026-12-17"
minutes: 3
topic: control
tags: ["C#","命名管道","IPC","OPC"]
series: plc
example: dotnet
part: 9
order: -114
---

为了让旧版 COM 依赖留在兼容的进程里，我把上位机与采集宿主之间的边界想象成一条本地信箱。一个请求发出去后，如果宿主意外退出，新的进程可能又从请求 1 开始编号。只用请求号很难说清一封回信属于哪次连接。

## 一个可复算的信封

下面约定前三个字节依次为会话、请求号和正文长度。字段故意缩到一个字节，便于人工推演。生产实现应采用足够长且不复用的会话标识，并对正文长度设上限。

```csharp
var pending = new HashSet<int> {7};
string Accept(byte[] packet) {
    if (packet.Length < 3 || packet.Length != 3 + packet[2]) return "截断";
    if (packet[0] != 2) return "旧会话";
    if (!pending.Remove(packet[1])) return "未知请求";
    return "接收 " + packet[1];
}
foreach (byte[] frame in new byte[][] {
    [1,7,1,65], [2,7,1,66], [2,7,1,66], [2,8,2,67]
}) Console.WriteLine(Accept(frame));
```

同样的 7 号请求，旧会话不消耗待处理项，新会话第一次收到时接收，再到一份就归到未知请求。最后一帧声明有两个正文字节，实际只收到一个。

## 流读取和请求完成分开处理

该函数只检查已经组出的候选帧。字节流模式下，管道的一次读取可能连头都拿不全。我会先读满固定头，校验长度，再按长度累计正文。半途断开时丢弃这条连接的半帧，结束尚未完成的等待。

宿主重启时，旧请求只能标记为结果待核实。传输超时并不能证明对端没有执行，尤其涉及有副作用的操作时，不能仅凭超时自动重放。

## 参考与延伸

[.NET 命名管道](https://learn.microsoft.com/en-us/dotnet/standard/io/how-to-use-named-pipes-for-network-interprocess-communication) · [Microsoft COM 单线程单元](https://learn.microsoft.com/en-us/windows/win32/com/single-threaded-apartments)
