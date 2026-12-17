---
title: "CAN 记录里两个相同的 ID，为什么要分开统计"
description: "把总线通道、帧格式和有效长度纳入离线报文归档"
date: "2026-12-17"
minutes: 4
topic: control
tags: ["Python","CAN","设备采集"]
series: bench
example: python
part: 3
order: -118
---

抓到一段总线记录后，我想回答一个简单问题，某类报文在这一秒里到底来了几次。按数字 ID 分组看似足够，直到把第二路总线的记录也导入进来，频率突然翻了一倍。

## 先定义一条记录的身份

对离线的经典 CAN 数据帧，我保留通道、标准帧或扩展帧标记、仲裁 ID、有效载荷长度、原始字节和时间。远程帧和错误帧另作分类。即便标准帧与扩展帧的 ID 数值恰好相同，解释它们的信号表也可能不同。

```python
from collections import Counter
frames = [
    ("A", False, 0x21, 2, "11 22 00 00"),
    ("A", True,  0x21, 2, "33 44"),
    ("B", False, 0x21, 2, "55 66"),
    ("A", False, 0x21, 2, "77 88"),
]
counts, payloads = Counter(), []
for bus, extended, ident, length, raw in frames:
    data = bytes.fromhex(raw)
    if not 0 <= length <= min(8, len(data)):
        raise ValueError("length")
    if not 0 <= ident < (1 << (29 if extended else 11)):
        raise ValueError("identifier")
    counts[bus, extended, ident] += 1
    payloads.append(data[:length])
print(len(counts), counts["A", False, 0x21])
print(payloads[0].hex(" "))
```

四条记录归入三组，A 通道上标准帧只出现两次。第一条的缓冲区有四个字节，有效数据只有 `11 22`。剩余两个位置即使恰好是零也不能视为设备上报的信号。

## 哪些导出格式容易读错

有些驱动把扩展标志放进 ID 的高位，有些单独提供标志。我先按对应驱动的定义规范化，之后才做分组。这个例子限定在经典 CAN 的普通数据帧。CAN FD 要另外处理长度编码与实际字节数，不能沿用这里的八字节上限。

## 参考与延伸

[Linux 内核的 CAN 帧结构](https://docs.kernel.org/networking/can.html)
