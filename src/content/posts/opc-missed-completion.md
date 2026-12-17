---
title: "为什么 PLC 已经置位，上位机却没有收到通知"
description: "用事件丢失、缓存补读和重复通知三组样本验证完成状态的恢复条件"
date: "2026-12-17"
minutes: 4
topic: control
tags: ["C#","PLC","OPC","状态机"]
series: plc
example: dotnet
part: 7
order: -116
---

一个工件还停在“处理中”，后来查看的快照里完成位已经为真。仅凭这两条记录，无法分辨信号是什么时候变化的，也不能直接断言订阅漏报。我会先构造一个确定丢掉通知的离线试验，验证恢复逻辑有没有能力处理这种情况。

## 通知负责及时，补查负责核对

假设业务约定完成状态一直保持到本轮被确认。事件回调和定时补查都进入同一个判定函数，函数检查轮次、数据质量、完成状态和已处理记录。示例把不同来源的事件按顺序送进一个消费者，不做任何设备写入。

```csharp
var done = new HashSet<int>();
int active = 9;
var snapshots = new[] {
    (round:8, good:true,  ready:true),
    (round:9, good:false, ready:true),
    (round:9, good:true,  ready:true),
    (round:9, good:true,  ready:true)
};
foreach (var s in snapshots) {
    bool accept = s.round == active && s.good && s.ready && done.Add(s.round);
    Console.WriteLine((accept ? "记录 " : "忽略 ") + s.round);
}
```

第一次是上轮遗留，第二次质量无效。第三次模拟补查拿到本轮完整结果，第四次是迟到的原始通知。最终只有一行“记录 9”。

## 哪种信号补不回来

把第三、第四个快照中的 `ready` 都改成假，模拟短脉冲已经结束且通知没有送到。此时补查不会产生记录。要恢复这种信息，数据源必须留下序号、事件历史或可保持的状态。

生产记录还要经得住程序重启。我会把持久化去重键和结果写入放在同一事务里，并在读取快照时核对工件身份。内存集合只能验证本次进程内的顺序，不能作为跨进程去重凭证。

## 参考与延伸

[OPC Foundation 订阅与数据变化回调](https://reference.opcfoundation.org/specs/OPC-10000-8/a-4-6) · [OPC UA 的数据值与时间戳](https://reference.opcfoundation.org/Core/Part4/v105/docs/7.11)
