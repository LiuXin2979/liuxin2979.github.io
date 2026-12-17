---
title: "条码里的批次号长度不固定，怎样找到下一段序列号"
description: "用 GS 分隔符拆解两段变长字段，验证前导零与缺失边界"
date: "2026-12-17"
minutes: 3
topic: factory
tags: ["Python","条码","GS1","扫码枪"]
series: logistics
example: python
part: 4
order: -117
---

我给条码解析器设计了一条容易读错的样本。它包含两个“21”，一个在批次号中间，另一个才是序列号字段的起点。如果扫描器返回的数据丢失了分隔符，凭字符串搜索反而容易制造一条格式看似正确的假记录。

## 先明确扫描器输出了什么

本例只演示两个变长字段，约定 10 为批次，21 为序列号，并且上游已处理码制前缀。假设扫码器把中间的 FNC1 分隔信息转换成 ASCII GS，也就是字节 29。实际设备可能有不同输出约定。

```python
def split_sample(raw):
    batch, sep, serial = raw.partition("\x1d")
    if not sep or not batch.startswith("10") or not serial.startswith("21"):
        return "无法分段"
    if "\x1d" in serial or not batch[2:] or not serial[2:]:
        return "字段异常"
    return batch[2:] + " " + serial[2:]

print(split_sample("10LOT21B\x1d210007"))
print(split_sample("10LOT21B210007"))
```

第一条分成 LOT21B 和 0007。批次内的 21 被保留，序列号前面的零也没有丢掉。删掉分隔符之后，第二条明确返回“无法分段”。

## 为什么相同的码在记事本里看着一样

GS 属于控制字符，渲染时有可能看不出来。我会先检查虚构测试码的字节长度和十六进制表示，再检查接收控件是否过滤了控制字符。把字符串当作整数保存也会让 0007 变成 7，破坏追溯标识。

该函数只支持这里约定的两个字段与顺序。完整的 GS1 解析还需要应用标识符字典、固定及变长规则、长度限制和字符集检查。

## 参考与延伸

[GS1 对 FNC1 的说明](https://support.gs1.org/support/solutions/articles/43000734196-what-is-the-function-1-character-fnc1-and-what-is-it-used-for-) · [GS1 序列化与唯一标识](https://support.gs1.org/support/solutions/articles/43000734238-how-does-serialisation-differ-from-unique-identification-in-the-gs1-system-/)
