---
title: "MQTTnet 发布完成，订阅端的业务记录就一定存在吗"
description: "分开记录客户端发送、协议交互和业务回执，用三组事件理解 QoS 的边界"
date: "2026-12-17"
minutes: 3
topic: integration
tags: ["C#","MQTTnet","MQTT","QoS"]
series: integration
example: dotnet
part: 5
order: -116
---

看到发布方法返回成功，我会继续问，成功的是哪一段？客户端把数据交给网络、代理收到一条消息、订阅程序把结果写进数据库，分别发生在不同位置。混成一个绿色指示灯，掉线以后就很难定位缺失记录。

## 在记录上保留三层证据

MQTT 的 QoS 0 没有对应的发布确认，QoS 1 允许重复交付，QoS 2 使用额外协议交互保证相应传输环节的交付语义。它们没有替订阅程序的数据库事务生成提交回执。下面用独立状态表示本地发送、协议级完成和业务确认。

```csharp
string Describe(int qos, bool sent, bool acknowledged, bool receipt)
{
    if (receipt) return "业务已确认";
    if (!sent) return "待发送";
    if (qos == 0) return "仅本地发送";
    return acknowledged ? "等待业务回执" : "协议交互未完成";
}
Console.WriteLine(Describe(0,true,false,false));
Console.WriteLine(Describe(1,true,true,false));
Console.WriteLine(Describe(1,true,true,true));
```

第二行最值得关注。即便发布端已经完成与代理的确认交互，程序仍在等待独立的业务回执。若要证明处理完成，回执应包含可以同原始事件对应的标识。

## 接入 MQTTnet 时我会看什么

我将库的发布结果、异常、主题类别、QoS 和业务事件号记录为不同字段，按使用的库版本核对方法语义。模拟重复投递时，让消费者对同一事件只产生一条业务结果。模拟代理连接正常而消费端暂停时，看画面是否能区分“消息已送达代理”和“业务尚未处理”。

演示只处理状态，没有启动代理或连接任何主题。

## 参考与延伸

[OASIS MQTT 3.1.1 规范](https://docs.oasis-open.org/mqtt/mqtt/v3.1.1/mqtt-v3.1.1.html) · [MQTTnet 连接示例](https://github.com/dotnet/MQTTnet/blob/master/Samples/Client/Client_Connection_Samples.cs)
