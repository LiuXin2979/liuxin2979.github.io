---
title: "工业相机回调拿到一帧图像，为什么第二行开始错位"
description: "用两行 Mono8 模拟字节验证行步长、末尾填充和缓冲区复用"
date: "2026-12-17"
minutes: 3
topic: control
tags: ["Python","工业相机","机器视觉","图像采集"]
series: bench
example: python
part: 11
order: -110
---

我通常先用一张很小的人工矩阵排查相机回调里的错行现象。第一行正确、第二行向右错一格、第三行又多一格时，值得优先核对行步长。画面宽度按像素算，内存里下一行从哪里开始却要按字节算。

## 让每行留一个填充字节

假定是单通道 Mono8，宽 3 高 2，每个像素占一个字节，每行实际跨 4 个字节。故意把填充值设为 255，便于识别误读。这个例子只检查内存排列。

```python
raw = bytearray([1,2,3,255,4,5,6,255])
width, height, stride = 3, 2, 4
if stride < width or len(raw) < (height-1)*stride + width:
    raise ValueError("buffer size")
print("按宽度", list(raw[width:2*width]))
rows = [bytes(raw[i*stride:i*stride+width]) for i in range(height)]
print("按步长", list(rows[1]))
raw[4] = 99
print("快照", rows[1][0])
```

按宽度取第二行会得到 255、4、5。按步长取则得到正确的 4、5、6。回调返回后模拟底层复用缓冲区，把原数组的 4 改成 99。独立复制的那一帧仍能读到 4。

## 还有一个时间维度

如果把指针直接交给后台保存任务，等任务真正运行时，驱动可能已经写入下一帧。我会先查 SDK 明确规定的缓冲区有效期，再选择复制或持有库提供的可释放帧对象，同时限制等待保存的数量。

多字节、打包像素和倒序扫描的布局还要根据实际像素格式解释。这里的 width 作为每行有效字节数，仅适用于当前 Mono8 样本。

## 参考与延伸

[相机图像的尺寸与步长](https://docs.baslerweb.com/basler-vision-connector-messaging-image-format) · [工业相机像素格式](https://docs.baslerweb.com/pixel-format)
