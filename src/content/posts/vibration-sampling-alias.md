---
title: "测振记录里有一个 70 Hz 峰，原信号一定是 70 Hz 吗"
description: "用两个不同频率的合成信号复现采样混叠，检查频率轴与采样率元数据"
date: "2026-12-17"
minutes: 3
topic: measurement
tags: ["Python","测振","FFT","采样"]
series: measurement
example: python
part: 10
order: -111
---

整理测振采集程序时，我给自己留了一道延伸题。假如手里只有一段按固定时间间隔保存的数列，能不能从频谱里唯一恢复真实的振动频率？这篇只用合成正弦波做验证，不对原设备的内部算法作假设。

## 先让两种频率落到同一个谱峰

安装 `python -m pip install numpy`。每次截取一秒数据，信号恰好包含整数个周期。先用每秒 200 个点分别采样 70 Hz 和 130 Hz，再提高采样率观察第二种信号。

```python
import numpy as np

def peak(source_hz, rate):
    t = np.arange(rate) / rate
    y = np.sin(2*np.pi*source_hz*t)
    axis = np.fft.rfftfreq(len(y), d=1/rate)
    amplitude = np.abs(np.fft.rfft(y - y.mean()))
    return axis[1 + np.argmax(amplitude[1:])]

print(peak(70,200))
print(peak(130,200))
print(peak(130,400))
```

前两次都输出 70.0。每秒 200 点时，130 Hz 的分量折回到了 70 Hz，幅值谱无法区分这两个来源。改到每秒 400 点以后，第三次读到 130.0。

## 我会先向数据文件确认三件事

采样率是原始采样率还是抽点后的速率，时间轴是否连续，采样前是否已经做了适当的带宽限制。若高频内容已经混叠到低频，单靠事后增加 FFT 点数，无法还原原来那段高频。

这个例子故意避开了非整周期带来的谱泄漏。实际做频谱比较时，还需要记录窗函数、有效时长和幅值归一化方式。上面的函数只找非直流峰的位置，没有把谱线幅值换算成物理振幅。

## 参考与延伸

[NI 频谱与窗函数](https://www.ni.com/en/shop/data-acquisition/measurement-fundamentals/analog-fundamentals/understanding-ffts-and-windowing.html) · [NumPy 实数离散傅里叶变换](https://numpy.org/doc/stable/reference/generated/numpy.fft.rfft.html)
