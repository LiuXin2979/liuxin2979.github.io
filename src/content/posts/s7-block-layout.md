---
title: "S7 数据块批量读取，先把绝对偏移换成相对下标"
description: "为回环读取得到的一段缓冲区建立字段布局，分清位号、字节序和符号"
date: "2026-12-17"
minutes: 5
topic: control
tags: ["C#","PLC","S7.Net","字节序"]
series: plc
example: dotnet
part: 3
order: -120
---

在[本机模拟读取](/posts/s7net-siemens-plc-simulation/)那篇文章里，我从数据块起点读取。后来把读取窗口缩到中间一段，原来的字段下标就不再成立了。这个问题隐蔽的地方在于，有些字段依然落在数组内部，读出的数值甚至看起来很正常。

## 给字节画两把尺子

这次用一个独立的虚构数据块。缓冲区从第 40 字节开始，长度 8。偏移量先统一成字节，位号保持原样。

| 字段 | 块内偏移 | 窗口下标 | 解释 |
| --- | --- | --- | --- |
| 有效标记 | 40 的第 2 位 | 0 | 低位起算 |
| 有符号误差 | 42 | 2、3 | 大端 INT |
| 数量 | 44 | 4、5 | 大端 WORD |

## 离线解出三个字段

```csharp
using System.Buffers.Binary;

byte[] data = { 4, 0, 255, 244, 0, 250, 0, 0 };
int At(int absolute, int size) {
    long local = (long)absolute - 40;
    if (size < 1 || local < 0 || local + size > data.Length)
        throw new ArgumentOutOfRangeException(nameof(absolute));
    return (int)local;
}
bool valid = (data[At(40, 1)] & (1 << 2)) != 0;
short delta = BinaryPrimitives.ReadInt16BigEndian(data.AsSpan(At(42, 2)));
ushort count = BinaryPrimitives.ReadUInt16BigEndian(data.AsSpan(At(44, 2)));
Console.WriteLine($"{valid} {delta} {count}");
```

输出为 `True -12 250`。`FF F4` 解释成无符号数会得到 65524，交换字节又会得到另一组数。我在测试里会保留一个负值和一个非对称字节对，两个字节恰好相同的测试数据发现不了端序问题。

## 还要验证窗口边界

把数量字段移到第 47 字节，最后一个字节可读，但第二个字节已经越界。这里应明确拒绝，不能拿半段内容补零。真实数据块是否支持此布局要根据实际访问方式和发布的变量定义确认。一次批量读取也不能单独证明这些变量来自同一个业务周期。

## 参考与延伸

[S7.Net Plus 的数据块读写接口](https://github.com/S7NetPlus/s7netplus/wiki)
