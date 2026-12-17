---
title: "双编码器采样，怎样判断两轴读数属于同一帧"
description: "用锁存序号、轴身份和重复样本检查组合快照，演示缺一轴时的处理"
date: "2026-12-17"
minutes: 4
topic: measurement
tags: ["C#","IK220","编码器","数据采集"]
series: gears
example: dotnet
part: 3
order: -119
---

从两个通道各读到一个数字，只能说明两次调用各自有了结果。如果中间跨过了下一次采样事件，直接把它们拼成一行，就会混入一个看似合理、实际不存在的角度组合。

## 先给每个值一个来源

为了单独试验配对逻辑，假定离线数据已经包含统一的锁存序号。A 为主轴，B 为从轴。这里的序号来自示例采集器，不假设某个板卡函数一定会提供该字段。

```csharp
var samples = new[] {
    (id:7, axis:"B", pos:208), (id:8, axis:"A", pos:107),
    (id:7, axis:"A", pos:104), (id:9, axis:"B", pos:212)
};
var missing = new List<int>();
foreach (var frame in samples.GroupBy(p => p.id)) {
    var a = frame.Where(p => p.axis == "A").ToArray();
    var b = frame.Where(p => p.axis == "B").ToArray();
    if (a.Length != 1 || b.Length != 1) {
        missing.Add(frame.Key);
        continue;
    }
    Console.WriteLine($"{frame.Key} {a[0].pos} {b[0].pos}");
}
Console.WriteLine("未配对 " + string.Join(",", missing));
```

序号 7 虽然从轴先到，最后仍能组成 `104, 208`。序号 8 和 9 的两个单值不会被拼在一起。再加一条重复的 7 号主轴样本，示例会把这一帧也列为异常，避免随意选择一个值。

## 序号从哪里来比序号本身重要

如果编号只是在两次软件读取之后统一加一，它并不能证明两个物理采样同时发生。我会分开记录板卡与通道绑定、触发来源、每次读取的时间范围和异常码。没有统一触发条件时，应明确标注软件配对的局限。

完整的读卡背景和数据流见[IK220 测量记录](/posts/ik220-gear-backlash-measurement/)。

## 参考与延伸

[HEIDENHAIN 接口电子设备资料](https://www.heidenhain.com/fileadmin/pdf/en/01_Products/Prospekte/PR_Evaluation_Electronics_ID1102714_en.pdf#page=11) · [NI 同步采集原理](https://www.ni.com/en/support/documentation/supplemental/10/synchronization-explained.html)
