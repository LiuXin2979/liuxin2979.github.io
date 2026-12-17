---
title: "CANoe FDX 日志里少了一帧，怎样保留正确的时间线"
description: "按会话和数据组统计序号，给乱序、重复和暂时缺口留出不同的位置"
date: "2026-12-17"
minutes: 3
topic: control
tags: ["Python","CANoe","FDX","UDP"]
series: bench
example: python
part: 6
order: -115
---

把台架和外部程序的数据放到同一条时间线上时，我发现到达顺序是 1、2、4、3、4。如果看见 4 就永久累计一次丢包，那么迟到的 3 会使统计发生偏差。另一方面，最后一个 4 也不能当成新样本。

## 把协议解析和统计约定分开

FDX 用于 CANoe 与外部系统之间的数据交换，底层采用 UDP。下面处理的是转换后的日志。为了便于分组，测试端在一个数据组里额外提供了应用序号。它不代表所有 FDX 报文都必定携带相同的字段。

```python
seen, holes = set(), set()
largest = 0
for seq in [1, 2, 4, 3, 4]:
    if seq in seen:
        print("重复", seq)
        continue
    if seq > largest + 1:
        holes.update(range(largest + 1, seq))
        print("候选缺口", sorted(holes))
    if seq in holes:
        holes.remove(seq)
        print("补到", seq)
    seen.add(seq)
    largest = max(largest, seq)
print("仍缺", sorted(holes))
```

## 如何读这四行输出

第一次看见 4，候选缺口里只有 3。随后 3 到达，缺口关闭。另一个 4 记作重复，最终仍缺的集合为空。删去输入中的 3，结尾会留下一个未闭合的缺口。

工程上我会用会话标识和组号隔离统计，额外保存接收端时间与数据源时间。示例假设序号从 1 开始且不回绕，适合短片段。长时间采集要使用有界窗口，遇到重启或回绕先切换代次。即使过了观察期限，日志里缺一条也只能证明采集链上缺了样本，无法单凭这一点认定网络丢包。

## 参考与延伸

[Vector CANoe 功能说明](https://www.vector.com/dam/jcr%3A712ee63e-f04a-42e8-84d7-149faf2cb4db/canoe-feature-matrix-en.2026-09-16-11-54-28.pdf#page=16)
