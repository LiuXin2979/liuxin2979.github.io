---
title: "同一个工件重复试漏，如何避免沿用上一次的结果"
description: "用工件号、轮次和阶段关联迟到数据，验证重复通知只完成一次"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["C#","试漏","复测","状态机"]
series: assembly
example: dotnet
part: 4
order: -117
---

第一次试漏结束后马上复测，工件条码完全没有变化。第一个结果如果晚到半秒，只检查条码的程序很可能把它保存到第二轮。现场日志里两次条码相同，单看最后一行又很难解释为什么发生了覆盖。

## 用同一条时间线制造三种冲突

我给每次启动分配独立轮次，给每个测试阶段分配标识。举例时让一件样品正在第 2 轮的 B 工步，按顺序送入上轮结果、当前轮的另一工步、正确结果和一条重复记录。

```csharp
using System.Globalization;
var expected = (part:"P", round:2, stage:"B");
decimal? stored = null;
string Submit(string part, int round, string stage, decimal value) {
    if (part != expected.part || round != expected.round) return "旧轮次";
    if (stage != expected.stage) return "工步不符";
    if (stored.HasValue) return "已有结果";
    stored = value;
    return "接收 " + value.ToString(CultureInfo.InvariantCulture);
}
Console.WriteLine(Submit("P",1,"B",1.2m));
Console.WriteLine(Submit("P",2,"A",2.4m));
Console.WriteLine(Submit("P",2,"B",0.8m));
Console.WriteLine(Submit("P",2,"B",0.9m));
```

最后保存的是 0.8。末条即使值不同也不能覆盖它。实际系统里遇到同一身份却数值不同的情况，我会另外标记冲突，保留可核查的两份证据。

## 如果设备没有轮次字段

最危险的做法是收到数据后直接填上“当前轮次”。这相当于提前替结果作了归属判断。要回到协议，确认是否能从请求标识、已确认的开始事件和设备队列状态建立可靠关联。无法确认时单独保留待核结果。

本例按顺序处理。多个线程可能同时提交时，还需要串行消费或用事务和唯一键保障一次提交。

## 参考与延伸

[GS1 全球追溯标准](https://ref.gs1.org/standards/global-traceability/2.0.0/#page=16) · [Python 单调时钟](https://docs.python.org/3/library/time.html)
