---
title: "OPC 返回了数值，为什么我还要看质量字和时间戳"
description: "从质量主类、子状态和数据年龄判断一份快照能否参与计算"
date: "2026-12-17"
minutes: 3
topic: control
tags: ["C#","OPC DA","质量位"]
series: plc
example: dotnet
part: 6
order: -117
---

温度始终停在 24.6，可能是过程稳定，也可能是设备已经断线，画面还留着最后一次成功读取的值。我把一次采样拆成值、质量和时间三个字段，任何一个字段都不能替另一个作证。

## 先看主类，再看业务允许什么

OPC DA 质量字低字节中的高两位用于区分主类。用 `0xC0` 掩码取出主类之后，还要保留原始字。比如本地覆盖产生的读数可能仍属 Good，但自动计算是否能用它，需要额外的业务许可。UA StatusCode 有自己的结构，不能把这段 DA 掩码直接搬过去。

```csharp
string Classify(int word, int age)
{
    int major = word & 0xC0;
    if (major == 0x40) return "不确定";
    if (major != 0xC0) return "无效";
    if (word != 0xC0) return "复核子状态";
    return age is >= 0 and <= 500 ? "可用" : "过期";
}
foreach (var (q, ms) in new[]{(192,10),(192,501),(64,6),(8,5),(216,3)})
    Console.WriteLine($"{q:X2} {Classify(q,ms)}");
```

## 同一个 Good 也有两种结果

输出依次为可用、过期、不确定、无效、复核子状态。我在本例中只接受普通 Good，年龄上限暂定 500 毫秒。这是为实验选定的白名单和时间窗。遇到其他低位或厂商扩展，先保留原始质量字再解释。

还有一个容易误判的细节。某些订阅只在值变化时才报告时间戳。稳定温度很久不变时，旧时间戳未必代表链路异常。要先弄清服务器时间语义，再结合心跳、主动读取结果和本地单调计时器判断新鲜度。

## 参考与延伸

[OPC Foundation 的质量字映射](https://reference.opcfoundation.org/specs/OPC-10000-8/a-4-3-3) · [OPC 质量码示例](https://www.opcdatahub.com/Docs/re-dhs-getqualityname.html) · [OPC UA 的数据值与时间戳](https://reference.opcfoundation.org/Core/Part4/v105/docs/7.11)
