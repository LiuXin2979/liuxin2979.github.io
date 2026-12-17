---
title: "叉车任务怎样核对取货与交货两个确认点"
description: "把任务、载具和位置组成一次交接记录，检测错载具、重复回执和先交后取"
date: "2026-12-17"
minutes: 4
topic: factory
tags: ["Python","叉车","物流","追溯"]
series: logistics
example: python
part: 2
order: -119
---

仓库系统记录“已交货”，接收端却没有查到同一载具的取货记录。只检查一个完成字段，很难区分漏消息、重复上报和载具扫错。我会把一次搬运拆成取货、交货两张可对应的回执。

## 用最小的事件序列做复核

假设日志已按同一任务筛选，指定载具为 T1，取货点和交货点分别用 P、Q 表示。每条回执还有独立事件号。这个例子只核查任务历史，不调度任何车辆。

```python
steps = [("取","P"),("交","Q")]
accepted = {}
for event, tray, action, place in [
    (1,"T1","交","Q"),(2,"T2","取","P"),(3,"T1","取","P"),
    (3,"T1","取","P"),(4,"T1","交","Q")]:
    body = (tray,action,place)
    if event in accepted:
        print("重复" if body==accepted[event] else "回执冲突")
    elif tray != "T1":
        print("载具不符")
    elif len(accepted)>=2 or steps[len(accepted)]!=(action,place):
        print("顺序异常")
    else:
        accepted[event] = body
        print("已"+action)
```

第一条出现得太早，第二条载具不符。第三、四条是同一份回执，只消耗一个取货步骤。最后一次才得到“已交”。把第四条的载具改为 T2，重复就变成了同号内容冲突。

## 怎样处理乱序的历史

我会把拒绝原因和原始发生时间保留在独立的核查记录里。若确实只是交货信息先到，等相关取货证据齐全再按发生顺序复算。发生顺序无法确认时，显示“待核实”更准确。

实际物流还有拆分、换载具和部分交付，每一次交接都需要明确对应关系。这个两步模型只适合单任务、单载具、一次完整交付。

## 参考与延伸

[GS1 全球追溯标准](https://ref.gs1.org/standards/global-traceability/2.0.0/#page=16) · [物料补货策略](https://learn.microsoft.com/en-us/dynamics365/supply-chain/warehousing/replenishment)
