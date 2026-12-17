---
title: "拧紧设备显示 OK，为什么还要核对扭矩与螺栓位置"
description: "把设备原判、配方二次判定和工件齐套性分开，避免漏配方与错位置被混为一谈"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["Python","拧紧","扭矩","角度","MES"]
series: assembly
example: python
part: 8
order: -113
---

有一类记录很容易造成争论。设备给了 OK，追溯系统却需要再看这颗螺栓对应的扭矩范围。先别急着覆盖设备状态，我会把设备原判、螺栓位置、实测扭矩、角度和复核结果分开保存，让每一步都能解释。

## 配方为什么要带螺栓位置

同一产品的不同连接点可能有不同要求。本例固定产品和工位，只让位置发生变化。匹配不到配方时保留设备原判，同时标记未执行二次判定。配置重复或范围无效需要单独处理，不能当作未配置。

```python
def review(device, position, torque, recipes):
    matches = [r for r in recipes if r[0] == position]
    if not matches:
        return device, "无匹配配方"
    if len(matches) != 1:
        return "NG", "配方冲突"
    _, low, high = matches[0]
    if low > high or torque is None:
        return "NG", "范围或读数无效"
    if device != "OK":
        return device, "设备原判"
    return ("OK","范围内") if low <= torque <= high else ("NG","扭矩越界")

demo = [("A",8,12),("B",10,14),("B",11,15)]
for row in [("OK","A",13), ("OK","C",13), ("NG","A",10), ("OK","B",12)]:
    print(*review(*row, demo))
```

输出依次为扭矩越界、无匹配配方、设备原判、配方冲突。C 位置保留了 OK，但记录清楚说明没有匹配到配方。数据库读取失败不属于“查询成功且零条匹配”，要走独立错误路径。

## 角度和齐套检查放在哪里

我会保留原始角度及单位，只有存在明确角度规则时才单独计算角度复核。本例没有角度限值，不能凭扭矩范围发明一条角度规则。

工件层面的复核还要按必需位置逐项核对。A 位置重复两次 OK 不能代替缺失的 B。若存在同一位置复测，还应先按业务约定确定有效轮次，避免从多次记录中随意挑一次通过。

## 参考与延伸

[Atlas Copco 扭矩与角度监测](https://www.atlascopco.com/en-us/itba/expert-hub/articles/torque-and-angle) · [质量与不合格项管理](https://learn.microsoft.com/en-us/dynamics365/supply-chain/inventory/quality-management-processes)
