---
title: "用 Python 写一份 TDMS，再按通道名称离线回放"
description: "在内存里生成实际 TDMS 数据，核对组、通道、单位与样本数量"
date: "2026-12-17"
minutes: 5
topic: measurement
tags: ["Python","TDMS","npTDMS","离线回放"]
series: gears
example: python
part: 8
order: -114
---

把采集文件交给另一套程序复算时，我会先做一次往返测试。写入端明确知道三个通道的含义，读取端不依赖列号，靠组名、通道名和单位把它们找回来。这样即使写入顺序改变，也不会把角度误读成位置。

## 在内存中构造一轮测量

先安装 `python -m pip install nptdms numpy`。示例用内存字节流保存真实的 TDMS 格式，运行过程中不会打开任何现场文件。两条位置曲线在写入前已对齐到共同网格。

```python
from io import BytesIO
import numpy as np
from nptdms import ChannelObject, TdmsWriter, TdmsFile

def channel(name, samples, unit):
    return ChannelObject("Trial", name, np.array(samples, dtype="float64"),
                         properties={"unit_string": unit})

buf = BytesIO()
with TdmsWriter(buf) as writer:
    writer.write_segment([
        channel("back", [116,132,148], "count"),
        channel("angle", [20,30,40], "deg"),
        channel("out", [100,120,140], "count")
    ])
buf.seek(0)
group = TdmsFile.read(buf)["Trial"]
angle, out, back = (group[n] for n in ["angle","out","back"])
units = [c.properties["unit_string"] for c in (angle,out,back)]
if units != ["deg","count","count"] or not len(angle)==len(out)==len(back):
    raise ValueError("incompatible channels")
print(units[0], angle[:].tolist())
print(np.abs(out[:] - back[:]).tolist())
```

第一行返回单位 deg 和 20、30、40 三个角度。第二行是位置差 16、12、8。现在交换两条 ChannelObject 的写入顺序，输出仍应一致。再把 back 的单位改为 deg，读取端会主动拒绝这组数据。

## 样本数相等也可能没有对齐

两条原始通道即使等长，也可能起点不同或采样率不同。只有元数据和采集约定能证明它们共用网格时，才适合直接逐点相减。否则先恢复时间轴、对齐角度，再做上面的计算。大文件回放还可使用 npTDMS 的分块接口，避免一次把整轮波形全部读入内存。

## 参考与延伸

[NI 的 TDMS 文件结构](https://www.ni.com/en/support/documentation/supplemental/07/tdms-file-format-internal-structure.html) · [npTDMS 读取组、通道与属性](https://nptdms.readthedocs.io/en/stable/reading.html) · [npTDMS 写入通道与分段](https://nptdms.readthedocs.io/en/latest/writing.html)
