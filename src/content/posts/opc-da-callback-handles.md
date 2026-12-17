---
title: "OPC DA 回调的第一个值属于哪个点"
description: "通过客户端句柄关联订阅项，用乱序子集验证回调分发逻辑"
date: "2026-12-17"
minutes: 4
topic: control
tags: ["C#","OPC DA","订阅","COM"]
series: plc
example: dotnet
part: 5
order: -118
---

我把三个订阅项按顺序画成表格，再模拟一次只有两项发生变化的通知。假如第一项直接对应点表第一行，后面的变量就可能全部串位。做 OPC DA 适配时，我把订阅清单和每批回调当作两份长度可以不同的集合。

## 给每次注册保留一份映射

建立一组订阅时，给每个项分配可识别的客户端句柄。收到通知后，用这一批的句柄数组定位逻辑字段，并把同一下标的值、质量和时间放到一起。服务器分配的句柄供相应服务调用使用，两个命名空间要分开。

下面模拟三个订阅项，本次只有温度和开关变化，最后再混入一个旧句柄。

```csharp
var byHandle = new Dictionary<int, string> {
    [10] = "开关", [20] = "计数", [30] = "温度"
};
int[] handles = {30, 10, 90};
int[] values = {26, 1, 88};
if (handles.Length != values.Length)
    throw new InvalidDataException();
for (int i = 0; i < handles.Length; i++) {
    if (!byHandle.TryGetValue(handles[i], out var name)) {
        Console.WriteLine($"未知句柄 {handles[i]}");
        continue;
    }
    Console.WriteLine($"{name}={values[i]}");
}
```

预期输出是温度 26、开关 1 和未知句柄 90。计数没有出现在通知里，它原来的快照应保持原值及原时间。

## 三种边界值得单独回放

我会交换两对句柄和值的位置，确认结果仍按名字归属。再让数组长度不同，观察整批是否在写入缓存前就被拒绝。第三次模拟重连后复用数字句柄，此时还要带上会话编号，防止旧回调误投新点表。

示例使用零基数组。COM 自动化接口返回的数组可能有不同下界，适配层应读取实际边界再转换。质量的解读放在下一篇单独验证。

## 参考与延伸

[OPC Foundation 订阅与数据变化回调](https://reference.opcfoundation.org/specs/OPC-10000-8/a-4-6) · [OPC Foundation 的 DA 数据与错误映射](https://reference.opcfoundation.org/specs/OPC-10000-8/a-3-2) · [Microsoft COM 单线程单元](https://learn.microsoft.com/en-us/windows/win32/com/single-threaded-apartments)
