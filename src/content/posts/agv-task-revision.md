---
title: "AGV 到达消息晚了一步，怎样防止覆盖已完成的任务"
description: "让任务标识、计划版本和事件顺序共同决定接收结果，演示重复到达和旧版本消息"
date: "2026-12-17"
minutes: 4
topic: factory
tags: ["Python","AGV","物流","状态机"]
series: logistics
example: python
part: 1
order: -120
---

物流看板上的任务已经结束，过一会儿又变回“已到达”。我会把原始事件按接收时间排列，再与每条消息所带的任务版本、事件序号对照。接收得晚，有可能只是网络上迟到的旧状态。

## 三道检查放在状态更新之前

本例约定任务为 W，计划版本为 2。只处理同一版本的新事件，状态沿“运输、到达、完成”单向变化。下面是离线的业务模型，字段名称经过简化，没有构造任何车辆控制指令。

```python
current = ("W",2)
state, last = "运输", 0
allowed = {"运输":"到达", "到达":"完成"}
events = [("W",1,8,"到达"), ("W",2,1,"到达"),
          ("W",2,2,"完成"), ("W",2,1,"到达")]
for task, version, seq, new in events:
    if (task,version) != current:
        print("旧版本")
    elif seq <= last:
        print("过期事件")
    elif allowed.get(state) != new:
        print("转移异常")
    else:
        state, last = new, seq
        print("已记录")
print(state)
```

即使旧版本的序号 8 比新版本的序号 1 大，也不能跨版本比较。末条重复到达不会覆盖完成状态。把最后一条的序号改成 3，它会被识别为状态转移异常。

## 真正的任务还有取消与改派

改派之后可能仍有旧任务的回执。我的做法是分别保存调度侧任务版本和设备侧事实，标记冲突并交给对账流程。状态缺失时也不能简单推断车辆的位置。

VDA 5050 可作为理解订单和状态消息的公开参考。这里的三状态练习没有实现该标准，也不能用于判断真实设备的运行条件。

## 参考与延伸

[VDA 5050 订单与状态定义](https://github.com/VDA5050/VDA5050/blob/main/VDA5050_EN.md?plain=1) · [竞争消费者模式与消息顺序](https://learn.microsoft.com/en-us/azure/architecture/patterns/competing-consumers)
