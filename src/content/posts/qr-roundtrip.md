---
title: "二维码生成成功以后，我为什么还要再扫一次"
description: "用 qrcode 编码、ZXing 解码，核对留白、整数倍缩放与序列号前导零"
date: "2026-12-17"
minutes: 4
topic: factory
tags: ["Python","二维码","ZXing","条码"]
series: logistics
example: python
part: 5
order: -116
---

标签预览里有一个清晰的方块，并不能告诉我它究竟编码了哪个字符串。一次导出中，序号的前导零在进入编码器前就有可能丢失。对这类问题，我会把生成之后的独立解码列进最小回归测试。

## 用两个不同的库做一次往返

安装 `python -m pip install qrcode numpy zxing-cpp`。练习使用短文本，纠错级别 M，四周各保留四个模块的空白。为了避免图形插值让边缘变灰，每个模块展开成 5 × 5 个完全同色的像素。

```python
import numpy as np
import qrcode
import zxingcpp

source = "LAB-007"
qr = qrcode.QRCode(version=1, border=4, box_size=1,
                   error_correction=qrcode.constants.ERROR_CORRECT_M)
qr.add_data(source)
qr.make(fit=False)
cells = np.array(qr.get_matrix(), dtype=bool)
gray = (~cells).astype(np.uint8) * 255
pixels = np.kron(gray, np.ones((5,5), dtype=np.uint8))
result = zxingcpp.read_barcode(pixels)
if result is None:
    raise ValueError("没有读到二维码")
print(cells.shape[0], pixels.shape[0])
print(result.text)
print(result.text == source)
```

版本 1 的图案是 21 个模块，加上左右各 4 个模块后得到 29，最终边长 145 像素。运行后还会打印 LAB-007 和 True。把编码前的内容换成 LAB-7，仍然能生成图案，但与预期字符串的比较会失败。

## 从内存图到实体标签

文字更长时固定版本可能装不下，自动升版又会改变模块数量。我会在确定打印尺寸之后重新计算每个模块能占用的整数点数，保留完整静区，再检查打印流程有没有二次缩放。

这次往返只证明内存里的编码内容能被独立解码器还原。实际标签材料、打印浓度、磨损与读码距离都需要实物抽检。

## 参考与延伸

[DENSO WAVE 的二维码留白计算](https://www.qrcode.com/en/howto/code.html/index.html) · [Python qrcode 项目](https://pypi.org/project/qrcode/) · [ZXing-C++ Python 接口](https://pypi.org/project/zxing-cpp/)
