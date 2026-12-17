---
title: "称重读数连续三次相同，就能当作稳定值吗"
description: "同时检查采样编号、时间跨度和波动范围，避免把重复刷新当成新读数"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["Python","称重","滑动窗口","稳定性"]
series: assembly
example: python
part: 5
order: -116
---

界面每隔一小段时间读一次缓存，同一个重量可能连续显示好几次。如果仪表还没有送来新帧，画面上的三次相同只是一次采样被展示了三次。我决定给每个模拟读数配上独立序号和采样时刻。

## 三个条件各拦住一种错误

把窗口缩到三条，时间按毫秒、重量按整数分度表示。实验要求序号和时间都递增，首尾至少跨 200 毫秒，窗口内极差不超过 2 格。数字只用于展示不同分支。

```python
def stability(rows):
    if len(rows) != 3:
        return "样本不足"
    if any(a[0] >= b[0] or a[1] >= b[1] for a,b in zip(rows, rows[1:])):
        return "重复或乱序"
    if rows[-1][1] - rows[0][1] < 200:
        return "时间不足"
    values = [r[2] for r in rows]
    return "稳定" if max(values)-min(values) <= 2 else "波动过大"

for ids, times, data in [
    ([1,1,1],[0,100,200],[50,50,50]),
    ([1,2,3],[0,10,20],[50,50,50]),
    ([1,2,3],[0,100,200],[50,53,51]),
    ([1,2,3],[0,100,200],[50,52,51])]:
    print(stability(list(zip(ids,times,data))))
```

四组输出依次为重复或乱序、时间不足、波动过大、稳定。最后一组故意压在极差和时长边界上，容易发现比较符写错的问题。

## 还要防止一段很长的空白

如果三次读数之间隔了几分钟，这段程序仍可能返回稳定。因此我还会核对相邻采样的最大允许间隔、最近一次更新的年龄和仪表自身的状态。设备切换、重新置零或工件更换都应重新开始统计窗口。

## 参考与延伸

[Flintec 称重显示仪用户手册](https://www.flintec.com/media/downloads/ft-10-indicator-manual-en.pdf#page=98) · [Python 单调时钟](https://docs.python.org/3/library/time.html)
