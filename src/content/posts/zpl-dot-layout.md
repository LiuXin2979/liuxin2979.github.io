---
title: "Zebra ZPL 标签从毫米换成点，为什么右侧内容容易越界"
description: "把标签原点、字段位置和宽度统一到同一坐标系，离线检查布局边界"
date: "2026-12-17"
minutes: 4
topic: factory
tags: ["Python","Zebra","ZPL","标签打印"]
series: logistics
example: python
part: 6
order: -115
---

设计标签时，我常见到一种误解。模板软件里填的是毫米，序列化出来的位置却是打印点数。如果只缩放坐标，没有把标签原点和图形宽度一起换算，最右边的字段就会先出问题。

## 把原点的移动也算进去

ZPL 的 `^LH` 可以设置标签原点，`^FO` 描述字段相对原点的位置。下面只做几何检查。假设画布宽 40 毫米，原点右移 2 毫米，字段从相对位置 36 毫米开始，占用 8 毫米。练习没有连接打印机。

```python
from decimal import Decimal as D, ROUND_HALF_UP

def dots(mm, dpi):
    value = D(mm) * dpi / D("25.4")
    return int(value.to_integral_value(rounding=ROUND_HALF_UP))

for dpi in (203,300):
    width = dots(40,dpi)
    start = dots(2,dpi) + dots(36,dpi)
    end = start + dots(8,dpi)
    print(dpi,width,start,end,"越界" if end>width else "范围内")
```

在 203 dpi 的假设下，画布宽 320 点，字段起点 304 点，右边界到 368 点。改成 300 dpi 后，坐标数字变大，物理越界问题依然存在。把字段位置从 36 改到 29 毫米，两组都应该回到画布内。

## 为什么还要测一条最长的字符串

上面的字段宽度是已知量。若实际打印的是可变长度的文本或条码，就要根据字体、模块宽度和内容得到最终边界，连同条码静区一起检查。旋转字段还要重新计算外接范围。

我会把不同分辨率分别保存为预览样本，检查实际设备使用的每毫米点数。标称 dpi 与设备的整数点阵换算可能略有差异，边缘不要压在最后一个可用点上。

## 参考与延伸

[Zebra ZPL 字段坐标](https://docs.zebra.com/us/en/printers/software/zpl-pg/c-zpl-zpl-commands/r-zpl-fo.html) · [ZPL 标签原点](https://docs.zebra.com/us/en/printers/software/zpl-pg/c-zpl-zpl-commands/r-zpl-lh.html)
