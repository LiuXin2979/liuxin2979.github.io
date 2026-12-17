---
title: "工控机有多张网卡，怎样避免认错工位"
description: "用虚构地址集检查禁用网卡、重复映射和多工位冲突，不依赖枚举顺序"
date: "2026-12-17"
minutes: 4
topic: factory
tags: ["C#","MES","网卡","多网卡","工位配置"]
series: mes
example: dotnet
part: 5
order: -116
---

同一台工控机上有数据采集口、办公口，也可能装了虚拟网卡。取第一个地址去找工位，今天刚好命中，明天网卡枚举顺序变化就可能选错。我会把工位识别设计成一次集合匹配，并保留每个候选为什么入选。

## 用代号代替实际地址

输入是已经整理好的“接口是否可用、地址标记”二元组。演示映射里，a 与 b 都对应装配，c 对应检验。第一组有两个地址指向同一工位，第二组跨工位，第三组没有命中。

```csharp
var map = new Dictionary<string,string>{
    ["a"]="装配", ["b"]="装配", ["c"]="检验"
};
string Resolve(params (bool up, string address)[] links) {
    var candidates = links.Where(x => x.up && map.ContainsKey(x.address))
        .Select(x => map[x.address]).Distinct().ToArray();
    return candidates.Length switch {
        0 => "未匹配", 1 => candidates[0], _ => "工位冲突"
    };
}
Console.WriteLine(Resolve((true,"b"),(false,"c"),(true,"a")));
Console.WriteLine(Resolve((true,"c"),(true,"a")));
Console.WriteLine(Resolve((true,"x")));
```

结果依次为装配、工位冲突、未匹配。把每一行的参数反过来，输出应保持不变。这是我检查是否还依赖“第一个匹配项”的简单方法。

## 接口启用并不等于身份可信

实际枚举中要区分回环、虚拟接口和可用的单播地址。一个地址也可能在配置表中被维护两次，构造映射前就要检查这种冲突。网络可用性只描述当前连接条件，不能单独承担身份认证。

若启动时网络还没有准备好，可以在限定时间内重新读取配置。仍然有歧义时，把候选来源交给维护人员核查，避免自动套用上一次成功的工位配置。

## 参考与延伸

[.NET 网卡信息与网络可用性](https://learn.microsoft.com/en-us/dotnet/fundamentals/networking/network-info)
