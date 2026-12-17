---
title: "工位换件的瞬间，怎样阻止上一件的测量结果串入下一件"
description: "把载具、工件和装夹轮次封装成不可变快照，核对在途任务的归属"
date: "2026-12-17"
minutes: 3
topic: factory
tags: ["C#","MES","工件身份","异步"]
series: mes
example: dotnet
part: 3
order: -118
---

一件产品刚送走，新的条码就出现在画面上。恰好此时，上一轮后台计算完成了。如果保存逻辑读取的是当前文本框，前一件的测量值就会挂在后一件名下。后来我把这个问题抽象成“任务开始时看见了谁，结束时还认不认得它”。

## 载具会复用，条码也会再次出现

我给一次采集分配一个不可变的身份对象。除了载具和条码，再加一个装夹轮次。相同条码重新装夹也属于新的上下文。下面让三次回调分别带着旧产品、同产品的旧轮次和本轮身份回来。

```csharp
var active = new Identity("T", "B", 3);
var replies = new[] {
    new Identity("T", "A", 2),
    new Identity("T", "B", 1),
    new Identity("T", "B", 3)
};
foreach (var request in replies)
    Console.WriteLine(request == active ? "可关联" : "已换件");

record Identity(string Carrier, string Part, int Generation);
```

预期前两行都是“已换件”，最后一个才允许关联。去掉 Generation 后，第二组就会失去区分度。若把载具从 T 改成其他值，最后一组同样应失败。

## 哪里获取这份快照

我在任务入队之前生成快照，并让每个异步分支显式携带它。回调返回时先核对，再把检查与保存安排到同一串行处理范围，避免刚检查完身份就切换了工件。多进程场景还需在持久化端检查条件。

收到迟到数据时应保留来源和拒绝原因，供后续核对。示例只验证归属判断，没有涉及生产过站或设备操作。

## 参考与延伸

[GS1 全球追溯标准](https://ref.gs1.org/standards/global-traceability/2.0.0/#page=16) · [GS1 序列化与唯一标识](https://support.gs1.org/support/solutions/articles/43000734238-how-does-serialisation-differ-from-unique-identification-in-the-gs1-system-/)
