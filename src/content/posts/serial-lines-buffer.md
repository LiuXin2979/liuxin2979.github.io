---
title: "C# 串口通信如何处理半包、粘包和连续报文"
description: "给扫码枪的行协议留一段跨回调缓冲区，测试回车换行恰好被切开时的行为"
date: "2026-12-17"
minutes: 4
topic: control
tags: ["C#","串口","扫码枪"]
series: bench
example: dotnet
part: 1
order: -120
---

为了定位扫码枪偶尔少一位的问题，我把一串正常输入人为切成三段。第一段有半个条码，第二段刚好停在回车后，最后一段包含剩余的换行和第二条完整记录。三次 DataReceived 不等于三次扫码。

## 先找边界，再解码

假设测试协议只允许 ASCII 字符，以 CR LF 作为结束符。我让一个接收者独占缓冲区，每收到一段就继续向后扫描。遇到结束符时提取刚刚完成的行，其余内容保留到下一次调用。

```csharp
using System.Text;

var pending = new List<byte>();
foreach (string part in new[] { "A", "12\r", "\nB34\r\nC" }) {
    foreach (byte b in Encoding.ASCII.GetBytes(part)) {
        pending.Add(b);
        if (pending.Count > 66) throw new InvalidDataException("line too long");
        if (pending.Count < 2 || pending[^2] != 13 || b != 10) continue;
        var line = pending.Take(pending.Count - 2).ToArray();
        if (line.Length > 0) Console.WriteLine(Encoding.ASCII.GetString(line));
        pending.Clear();
    }
}
Console.WriteLine("剩余 " + Encoding.ASCII.GetString(pending.ToArray()));
```

结果是 A12、B34，缓冲区里还剩 C。把三段合成一段，或者把每个字节单独交给循环，结果都应该相同。把这个性质放进测试，比只保存一份完整的输入更有用。

## 卡在半行怎么办

本例允许 64 个正文字节，再为结束符留两个位置。一直等不到结束符会报错。实际接收端还需定义恢复办法，例如记录一次坏帧，丢弃到下一个明确边界，再接收新行。

遇到多字节编码，我会先缓存字节，完整成帧以后再解码。串口关闭或设备切换时也要让旧缓冲区失效，否则上一个扫码枪留下的半行可能接到下一台的条码前面。

## 参考与延伸

[SerialPort 的 DataReceived 事件](https://learn.microsoft.com/en-us/dotnet/api/system.io.ports.serialport.datareceived?view=netframework-4.8.1)
