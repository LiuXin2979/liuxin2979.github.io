---
title: "TCP 一次 Read 只回来两个字节，后面的消息去哪了"
description: "把长度前缀、正文和断开三种状态拆开，用任意切分的字节流测试解析器"
date: "2026-12-17"
minutes: 4
topic: control
tags: ["Python","TCP","Socket","协议解析"]
series: bench
example: python
part: 2
order: -119
---

设备网关一次发送了一批消息，接收日志却记录到多次短读。为了区分通信问题和解析错误，我会先做一个不需要联网的实验。只要字节顺序一致，接收缓冲区怎样切段都应该得到同样的完整消息。

## 一个只有两字节长度的协议

约定长度采用大端无符号整数，只统计正文。第一段输入故意只给半个头。第二段补齐第一帧再带上第二帧的一部分。第三段送完第二帧，又开始了第三帧。

```python
chunks = ["00", "03 41 42 43 00 02 58", "59 00 04 61"]
buf, messages = bytearray(), []
for chunk in chunks:
    buf.extend(bytes.fromhex(chunk))
    while len(buf) >= 2:
        size = int.from_bytes(buf[:2], "big")
        if size == 0 or size > 1024:
            raise ValueError("bad size")
        if len(buf) < 2 + size:
            break
        messages.append(buf[2:2+size].decode("ascii"))
        del buf[:2+size]
print(messages)
print("未完成", len(buf))
```

输出 `['ABC', 'XY']`，另有三个字节待处理。末帧声明正文长 4，现在只有一个 a。此时如果收到流结束，就应记录一帧截断。新连接要用新缓冲区。

## 一个 while 比一个 if 多做了什么

把所有片段并在一起传入，循环仍能一次取出两帧。若改成每次调用只尝试取一帧，第二帧就可能停在内存里，直到又有字节到达。

在 .NET 的 NetworkStream 上，我还会先确认请求读取的长度大于零。此时读取返回 0 表示对端已正常关闭发送方向。超时、主动取消和正常结束应该分别记录，便于判断剩余字节能否继续等待。

## 参考与延伸

[NetworkStream.Read 返回值](https://learn.microsoft.com/en-us/dotnet/api/system.net.sockets.networkstream.read)
