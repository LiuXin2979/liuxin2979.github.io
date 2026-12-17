---
title: "Modbus TCP 遇到半包时，MBAP 长度从哪里开始算"
description: "用两段虚拟缓冲区拼成完整响应，验证事务标识和剩余字节"
date: "2026-12-17"
minutes: 4
topic: control
tags: ["Python","Modbus TCP","TCP","MBAP"]
series: plc
example: python
part: 11
order: -112
---

有些接收程序按照七字节 MBAP 头再加 Length 去截取报文，碰到连续两帧时总会多吃一个字节。原因藏在计数起点里。长度字段后面的单元标识已经算在 Length 中。

## 先确认外框

| 字节下标 | 含义 |
| --- | --- |
| 0 至 1 | 事务标识，配对应答 |
| 2 至 3 | 协议标识 |
| 4 至 5 | 后续字节数 |
| 6 起 | 单元标识和协议数据单元 |

因此完整长度是 `6 + Length`。我用一条虚拟响应演示，第一段不够一帧，第二段尾部还带了下一帧的两个字节。

```python
buf = bytearray()
for chunk in ("002a000000050103", "02007b002b"):
    buf.extend(bytes.fromhex(chunk))
    if len(buf) < 6:
        continue
    tx, proto, size = (int.from_bytes(buf[i:i+2],"big") for i in (0,2,4))
    if proto != 0 or not 2 <= size <= 254:
        raise ValueError("invalid header")
    end = 6 + size
    if len(buf) < end:
        print("等待", len(buf))
        continue
    frame, buf = buf[:end], buf[end:]
    if tx != 42 or frame[6:9] != bytes([1,3,2]) or size != 5:
        raise ValueError("unexpected reply")
    print(tx, int.from_bytes(frame[9:11],"big"), len(buf))
```

第一行显示等待 8，第二行是 `42 123 2`。取走 11 字节后，下一条事务标识 `00 2B` 完整留在缓冲区。

## 试着让配对失败

将首段的 `002a` 改成 `0029`。帧长度依旧成立，但当前等待的事务不匹配。多请求场景要按连接和事务标识分派，异常应答单独解释。正式读取循环还要持续取出所有完整帧，不能等下一次回调才处理已经收齐的数据。

## 参考与延伸

[Modbus 官方协议与实现指南](https://www.modbus.org/modbus-specifications) · [NetworkStream.Read 返回值](https://learn.microsoft.com/en-us/dotnet/api/system.net.sockets.networkstream.read)
