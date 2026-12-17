---
title: "读一段 UDS 诊断日志，怎样区分等待和最终结果"
description: "对已重组的虚构应答做离线分类，保留中间状态、截断和未完成请求"
date: "2026-12-17"
minutes: 4
topic: control
tags: ["Python","UDS","CAN","日志"]
series: bench
example: python
part: 5
order: -116
---

我用离线诊断记录整理耗时时，发现同一次读取对应了两条响应。如果把第一条直接算作最终失败，就会同时高估失败次数、低估等待时间。这里仅用四条虚构字节串来讲日志分类，不连接车辆或设备。

## 先明确日志在哪一层

输入假设已经完成传输层重组，且分析器已知本轮读取的服务和虚构参数标识。以下只覆盖一个读取场景。否定响应中等待码 `0x78` 表示仍在处理，应保留本轮上下文。最终正响应还应与原来的读取标识对应。

```python
def classify(data):
    if not data:
        return "截断"
    if data[0] == 0x7f:
        if len(data) < 3:
            return "截断"
        if data[1] != 0x22:
            return "未关联"
        return "等待" if data[2] == 0x78 else "否定响应"
    if data[0] != 0x62:
        return "未关联"
    if len(data) < 4:
        return "截断"
    return "成功" if data[1:3] == bytes.fromhex("12 34") else "未关联"

for line in ["7f 22 78", "62 12 34 05", "7f 22", "62 12 35 06"]:
    print(classify(bytes.fromhex(line)))
```

## 把等待时间算回原请求

四行输出依次是等待、成功、截断、未关联。假设请求时间为 0 毫秒，等待应答出现在 30 毫秒，最终应答出现在 160 毫秒。这轮端到端耗时就是 160 毫秒。若记录到此结束却只有等待应答，我会标成“观察期内未看到最终结果”。

示例的“成功”仅表示指定应答结构匹配。真实日志还需参考数据记录长度、会话、通信方向和时间窗。存在并行请求时，不能把时间上最近的两个包自动凑成一对。

## 参考与延伸

[udsoncan 的响应与等待处理](https://udsoncan.readthedocs.io/en/v1.24.1/udsoncan/client.html)
