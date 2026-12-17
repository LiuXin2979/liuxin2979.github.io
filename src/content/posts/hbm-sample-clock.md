---
title: "HBM 连续采集的时间轴应该跟着哪一个时钟"
description: "用首样本序号和采样率还原分块数据的时间，避免把回调抖动画成波形抖动"
date: "2026-12-17"
minutes: 3
topic: control
tags: ["Python","HBM","DAQ","时间戳"]
series: bench
example: python
part: 8
order: -113
---

连续采集回调有时隔了几毫秒才到，下一次却紧跟着到。如果把每块的第一个点都画在收到回调的时刻，明明等间隔采样的波形也会出现折叠。我会同时记录采样时间和到达时间，让它们各自回答一个问题。

## 先把每块放回采样序列

假设某个通道每秒采 2000 点，每块 4 点。采集适配层能提供统一的起始时间和块内第一个样本的绝对序号。下面直接计算相对于起点的毫秒数，接收时刻只留作诊断。

```python
rate = 2000
blocks = [(0,4,6.1), (4,4,6.4), (10,4,15.2)]
expected = 0
for start, count, arrival in blocks:
    if start < expected or count < 1:
        raise ValueError("overlap")
    if start > expected:
        print("缺", start - expected, "点")
    left = start * 1000 / rate
    right = (start + count - 1) * 1000 / rate
    print(left, right)
    expected = start + count
```

前两块依次覆盖 0 到 1.5、2 到 3.5 毫秒。第三块从 5 毫秒开始，中间少了序号 8 和 9。若只把有效块挨个拼接，第三块就会被错误地提前 1 毫秒。

## 没有绝对样本号时怎么办

我先检查采集库是否提供硬件时间、块序号或缓冲区溢出标志。依赖本地累计点数只能重建一个假设连续的时间轴，无法独立证明中途没有缺点。不同采样率的两个通道还需各自计算时间。跨设备对齐要另外确认时钟与触发来源。

这个实验验证的是时间轴计算，不涉及真实 HBM 硬件的带宽、时钟误差或同步精度。

## 参考与延伸

[HBM Genesis HighSpeed 采集概览](https://www.hbm.com/fileadmin/mediapool/hbmdoc/technical/S04053.pdf#page=2) · [NI 同步采集原理](https://www.ni.com/en/support/documentation/supplemental/10/synchronization-explained.html)
