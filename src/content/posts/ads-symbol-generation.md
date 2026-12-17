---
title: "TwinCAT ADS 重新连接后，怎样让旧变量句柄失效"
description: "把符号版本和连接代次加入缓存键，阻止迟到通知污染新会话"
date: "2026-12-17"
minutes: 4
topic: control
tags: ["C#","TwinCAT","ADS","缓存"]
series: plc
example: dotnet
part: 12
order: -111
---

一个数字句柄在断线前代表温度，重新建立映射后却可能对应另一项变量。我给 ADS 适配层写测试时，会刻意让两次会话拿到同一个数字，检查旧通知有没有机会更新新的字段。

## 句柄的有效期有边界

我把连接重建和符号表失效都处理成一次本地代次变化。旧缓存随之退役，等新的符号映射准备好再接收数据。下面的代次由程序生成，并非对 PLC 内部版本号的猜测。

```csharp
var symbols = new Dictionary<int,string> { [5] = "温度" };
int generation = 1;
string Resolve(int stamp, int handle)
{
    return stamp == generation && symbols.TryGetValue(handle, out var name)
        ? name : "拒收";
}
int old = generation;
Console.WriteLine(Resolve(old, 5));
generation++;
symbols = new() { [5] = "压力" };
Console.WriteLine(Resolve(old, 5));
Console.WriteLine(Resolve(generation, 5));
```

第二次解析必须得到“拒收”。如果删掉 `stamp == generation`，输出就会变成“压力”。旧值很可能格式正确，单靠强制转换也看不出错误。

## 回调必须携带注册时的代次

我在创建订阅时把当时的代次保存在不可变上下文中。若到了回调执行那一刻才去读取全局当前值，两次解析就都会通过。多线程实现还要让代次和映射作为一份快照切换。

出现符号版本失效时，先停止使用相关映射，重新解析变量及类型，再恢复订阅。原订阅与句柄的清理由接口生命周期负责。这个离线模型检验的是失效规则，无法代替 TwinCAT 运行时的版本切换与资源释放测试。

## 参考与延伸

[Beckhoff 符号版本变化事件](https://infosys.beckhoff.com/content/1033/tc3_ads.net/9407907595.html) · [Beckhoff ADS 错误枚举](https://infosys.beckhoff.com/content/1033/tc3_ads.net/9408165643.html)
