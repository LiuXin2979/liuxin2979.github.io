---
title: "研华采集卡的多通道缓冲区怎样拆回各条曲线"
description: "用斜率不同的模拟信号检查交错顺序、通道偏移和残留样本"
date: "2026-12-17"
minutes: 3
topic: control
tags: ["Python","研华","DAQ","多通道采集"]
series: bench
example: python
part: 9
order: -112
---

同时画三条测量曲线时，最难发现的一类错误是接收数组被错误地分列了。三路信号如果都接近常数，波形还能看起来很平稳。我做离线测试时会刻意让三路数值相差一个数量级。

## 交错排列与分通道排列

先确认适配层的缓冲区约定。本例使用逐次扫描交错排列，每次扫描依次交付 A、B、C。前一个回调交付了 A 和 B 的时候，下一次回调的第一个数字应归入 C。按回调边界重新从 A 开始，就会整体错位。

```python
channels = {key: [] for key in "ABC"}
pending = []
for block in [[1,10,100,2,20], [200,3,30,300,4]]:
    pending.extend(block)
    usable = len(pending) // len(channels) * len(channels)
    for i, key in enumerate(channels):
        channels[key].extend(pending[i:usable:len(channels)])
    pending = pending[usable:]
for name, values in channels.items():
    print(name, values)
print("尾部", pending)
```

输出的 A 为 1、2、3，B 和 C 分别是它的 10 倍和 100 倍。还剩一个 4 等待配齐。若把第一个块切成两个块，通道结果应保持一致。

## 核对“点数”指的是什么

我会把每通道采样数、实际返回的标量总数、通道顺序和数据单位一起写进诊断记录。某个接口给出的长度可能按字节、元素或每通道点数计量，要按实际模式核对。

若数据已经按通道分段，不能使用这里的步进切片。采集中断时也要给未完成的扫描做标记，避免把上次会话的 4 拼到下次会话开头。

## 参考与延伸

[研华多通道采集卡手册](https://advdownload.advantech.com/productfile/Downloadfile4/1-1UMV1BH/PCIE-1816_1816H_User_Manual_Ed.1-FINAL.pdf#page=18)
