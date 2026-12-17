---
title: "毫欧测量中，引线电阻怎样改变最终读数"
description: "用相同的模拟读数比较两线与四线等效模型，核对毫伏、安培和毫欧"
date: "2026-12-17"
minutes: 3
topic: control
tags: ["Python","Chroma","毫欧计","仪器"]
series: bench
example: python
part: 12
order: -109
---

在毫欧级数据里，测试线本身的电阻已经不能随手忽略。我检查这类测量软件时，会先把电压测量点画出来。仪器报告的是哪两个点之间的压降，决定了换算后包含哪些部分。

## 用一个理想等效模型分离误差

假设被测件为 10 mΩ，两段载流引线各为 4 mΩ。虚构的电流值仅用于算术计算。两线模型把三段压降都包含进来，理想四线模型只计算被测件两端的压降，忽略电压检测回路的微小电流。

```python
part, left, right = 10.0, 4.0, 4.0
current_A = 0.5
if current_A == 0:
    raise ValueError("无法计算")
two_mV = current_A * (left + part + right)
four_mV = current_A * part
two = two_mV / current_A
four = four_mV / current_A
print(f"两线 {two:.1f} mΩ")
print(f"四线 {four:.1f} mΩ")
print(f"偏高 {(two-four)/four:.0%}")
```

两个结果分别为 18 和 10 mΩ，相对偏高 80%。把两段引线电阻改成 0，结果应该一致。把被测件改为更大的电阻，绝对偏差仍是 8 mΩ，但相对偏差会变小。

## 我会给文件留哪些字段

记录测量方法、仪器返回单位、量程状态、原始读数和补偿是否已经由仪表执行。若设备直接返回电阻，软件不应再把它当作电压除以电流。若被测值为零，相对偏差没有定义，应改看绝对量。

该模型没有模拟热电势、接触位置和温漂。它只解释数据含义，不提供实体仪器的接线或操作参数。

## 参考与延伸

[Chroma 毫欧计产品资料](https://www.chromaate.com/eu/product/milliohm_meter_16502_246) · [Fluke 四线电阻测量说明](https://media.fluke.com/7ca33356-1726-47f2-ac33-b1060067011c_original%20file.pdf#page=1)
