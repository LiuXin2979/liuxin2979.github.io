---
title: "Modbus RTU 校验失败，先确认 CRC 的两个字节顺序"
description: "从固定样本手算校验字节，区分内容损坏、顺序颠倒和帧边界错误"
date: "2026-12-17"
minutes: 4
topic: control
tags: ["Python","Modbus RTU","串口","CRC"]
series: plc
example: python
part: 10
order: -113
---

调串口解析器时，我先拿一串固定字节做校验。这样可以把接收时序的问题和算法本身分开。最常碰到的混淆是监视工具把一个十六位整数显示成四位十六进制数，线上字节却是低位先到。

## 把校验整数变成两个字节

下面用标准测试串 `123456789`。它只是一段 ASCII 字节，不代表设备命令。按 Modbus RTU 的 CRC 约定，寄存器从全 1 开始，低位优先迭代，最后用小端方式排列两个校验字节。

```python
def checksum(payload):
    acc = 0xFFFF
    for byte in payload:
        acc ^= byte
        for _ in range(8):
            low = acc & 1
            acc >>= 1
            if low:
                acc ^= 0xA001
    return acc.to_bytes(2, "little")

def valid(block):
    return len(block) >= 2 and checksum(block[:-2]) == block[-2:]

raw = b"123456789"
tail = checksum(raw)
print(tail.hex(" ").upper())
print(valid(raw + tail), valid(raw + tail[::-1]))
```

CRC 数值是 `0x4B37`，追加到字节串末尾的顺序是 `37 4B`。正序检查返回 True，颠倒后返回 False。也可以把输入的第一个字符改成 2，同时保留原校验尾，再跑一次损坏测试。

## 校验正确之后还要查什么

CRC 匹配说明这段候选字节通过了一次差错检测。能否接受为业务响应，还要核对地址、功能、数据长度和当前请求。校验不做身份认证。

如果固定样本稳定通过而串口数据偶发失败，我会记录每段到达时间和实际长度，先核对一帧是否被拆成两次接收、是否混入下一帧开头，再根据设备采用的传输参数检查帧间隔。

## 参考与延伸

[Modbus 官方协议与实现指南](https://www.modbus.org/modbus-specifications)
