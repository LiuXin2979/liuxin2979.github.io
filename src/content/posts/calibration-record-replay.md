---
title: "传感器换件后，怎样避免读错上一只的标定记录"
description: "离线校验传感器身份、版本和校准点顺序，保留不可变的计算输入"
date: "2026-12-17"
minutes: 3
topic: control
tags: ["Python","传感器","标定","Melexis"]
series: bench
example: python
part: 13
order: -108
---

同一台架连续测两只传感器，界面上的参数表可能一模一样。我的检查重点是这些参数来自哪一只器件、哪一个版本，以及回放时选择的曲线和原始记录能否对应。只把最后一次读取的系数保存在全局变量里，很难回答这些问题。

## 先验证记录能不能用于本轮

下面用两个虚构序列号和两组点演示。假定这一类校准表的输入坐标必须严格递增。函数检查保存记录与当前回放请求之间的关系，完全不访问芯片。

```python
def check(serial, version, points):
    if serial != "S2":
        return "身份不符"
    if version != "v2":
        return "版本不符"
    if len(points)<2 or any(a[0]>=b[0] for a,b in zip(points,points[1:])):
        return "顺序异常"
    return "可回放"

curve = ((0,1),(5,6),(10,12))
print(check("S2","v2",curve))
print(check("S1","v2",curve))
print(check("S2","v1",curve))
print(check("S2","v2",curve[::-1]))
```

第一组可回放。即使系数完全一样，第二组因器件身份不同仍然被拒绝。第三组版本不匹配，第四组则违反本次坐标约定。

## 切换工件时要处理在途回调

我会把读取动作开始时的设备标识与产品序号一起记入上下文。若返回途中已经换件，旧回调不能覆盖当前画面的校准表。历史记录用当轮取得的点集和单位，避免复算时悄悄引用后来修订的版本。

这里的“可回放”只表示满足演示中的三个前置条件。真实标定还要核对参考源、测量范围、数值有效性和校准记录。代码没有进行固件操作或器件写入。

## 参考与延伸

[Melexis PTC04 标定软件手册](https://media.melexis.com/-/media/files/documents/software/ptc04/ptc04-user-manual-calibration-software.pdf) · [NIST 关于偏倚与测量不确定度的讨论](https://www.nist.gov/publications/measurement-uncertainty-and-uncorrected-bias)
