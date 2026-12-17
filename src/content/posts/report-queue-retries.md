---
title: "报工队列里的一条坏消息，为什么拖住了后面所有工件"
description: "把临时失败、固定格式错误和业务顺序分开，给有限重试设计离线回放"
date: "2026-12-17"
minutes: 4
topic: integration
tags: ["Python","消息队列","报工","重试"]
series: integration
example: python
part: 7
order: -114
---

队列最前面有一条字段错误的消息，消费者捕获异常后又把它放回队首。后面几百条消息都合法，却没有机会处理。我通常先用三个事件重放这种现象，看失败项究竟占据了几次执行机会。

## 用两个失败类型做一次调度

假设 A 第一次遇到临时超时，第二次就能成功。B 一直缺字段，重跑不能改变内容。C 本身没有问题。三个事件相互独立，所以这次允许 A 排到队尾。

```python
from collections import deque, Counter

todo = deque("ABC")
attempts = Counter()
done, review = [], []
while todo:
    event = todo.popleft()
    attempts[event] += 1
    invalid = event == "B"
    timeout = event == "A" and attempts[event] == 1
    if invalid:
        review.append(event)
    elif timeout and attempts[event] < 3:
        todo.append(event)
    elif timeout:
        review.append(event)
    else:
        done.append(event)
print("完成", done)
print("待核", review)
print("总尝试", sum(attempts.values()))
```

预期先完成 C，再完成 A。B 进入待核集合，总尝试次数为 4。把超时条件改成 A 每次都超时，循环仍会结束，A 最终也会进入待核集合。

## 哪些场景不允许插队

如果 A 表示建立工件，C 表示给同一工件登记结果，C 就有前置依赖。我会按业务键维持局部顺序，让无关工件继续流转。超时后是否可以重新投递，还要核对接收端的幂等约定及上一次提交状态。

这个内存例子省略了定时退避和持久化。实际系统还要记录下次执行时刻、最后一次错误、原始事件编号和人工复核原因，重启后才能继续判断。

## 参考与延伸

[竞争消费者模式与消息顺序](https://learn.microsoft.com/en-us/azure/architecture/patterns/competing-consumers) · [暂时性故障与重试策略](https://learn.microsoft.com/en-us/azure/well-architected/design-guides/handle-transient-faults)
