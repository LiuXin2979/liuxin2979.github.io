---
title: "欧姆龙 EtherNet/IP 接入时，先用样本核对标签布局"
description: "以一份虚构的 CIP 数据区为例，检查字段顺序、位宽、字节序和版本"
date: "2026-12-17"
minutes: 3
topic: control
tags: ["Python","欧姆龙","CIP","EtherNet/IP"]
series: plc
example: python
part: 13
order: -110
---

我在接入标签数据时会向两端各要一份字段定义。相同的总字节数并不意味着同一份布局。一个保留字节的插入、对齐方式的变化，甚至两项同宽字段互换，都足以让后面的数值失去原来的含义。

## 先约定一份假的标签内容

例子只看通信适配器已经交付的应用数据，不解析以太网帧和 CIP 服务头。双方在本例中约定第 0 字节是版本，第 1 字节是状态，第 2、3 字节存有符号差值，最后两个字节存无符号计数。全部按小端紧密排列。

```python
from struct import Struct

layout = Struct("<BBhH")
def decode(data):
    if len(data) != layout.size or data[0] != 1:
        return "布局不匹配"
    version, flags, error, count = layout.unpack(data)
    return f"{version} {bool(flags & 4)} {error} {count}"

raw = bytes.fromhex("01 04 F4 FF FA 00")
print(decode(raw))
print(decode(bytes([2]) + raw[1:]))
```

首行 `1 True -12 250` 同时覆盖了位判断、负数和字节顺序。第二次只改版本，内容即使可以解析也要停下核对。当对端没有版本字段时，我会用经双方确认的外部配置版本关联解析器。

## 单看长度发现不了的错误

交换最后两组字节，布局检查仍通过，差值和计数却变成 250 和 65524。测试向量要能让每一列的值都容易辨认。再做一次截断和一次多余填充测试，两个都应拒绝。

实际标签结构、连接类型和对齐规则以所用控制器与配置为准。示例里的版本字节和状态位是人为约定，不能直接套用到其他设备。

## 参考与延伸

[欧姆龙 NX 系列 EtherNet/IP 单元手册](https://assets.omron.eu/downloads/latest/manual/en/w627_nx_series_ethernetip_unit_users_manual_en.pdf#page=185) · [ODVA 的 CIP 技术概览](https://www.odva.org/technology-standards/key-technologies/common-industrial-protocol-cip/)
