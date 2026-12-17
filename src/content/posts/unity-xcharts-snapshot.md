---
title: "Unity 看板刷新时，怎样让 XCharts 的标签和数值同时换班"
description: "用带版本的图表快照演示设备排序变化、异步刷新和旧结果丢弃"
date: "2026-12-17"
minutes: 4
topic: quality
tags: ["C#","Unity","XCharts","看板"]
series: analytics
example: dotnet
part: 7
order: -114
---

图表上两根柱子的高度都正确，站名却对调了。检查请求返回值后我发现，标签数组沿用旧排序，数值数组按最新产量重新排过。更麻烦的是，前一个班次的请求可能在新班次之后才返回。

## 把图表数据当作一个整体

我给每次刷新分配递增版本，保留工位代码与数值的配对关系。版本在请求发出时确定，不能等响应回来才分配。下面用控制台模拟交给 Unity 主线程的两次回调。

```csharp
int requested = 2;
void Render(int version, (string Code,int Count)[] snapshot)
{
    if (version != requested) {
        Console.WriteLine("忽略版本 " + version);
        return;
    }
    var ordered = snapshot.OrderByDescending(r => r.Count)
        .ThenBy(r => r.Code,StringComparer.Ordinal).ToArray();
    Console.WriteLine(string.Join(" ", ordered.Select(r => $"{r.Code}={r.Count}")));
}
Render(2, [("A",5),("B",8)]);
Render(1, [("A",9),("B",2)]);
```

首行显示 B=8 和 A=5，第二行提示忽略版本 1。将 B 的值也改成 5，次级排序会让 A 稳定出现在 B 前面，避免刷新时同值柱子来回跳动。

## 接到 XCharts 的最后一步

在 Unity 主线程上，我会先从同一个 ordered 数组生成类目和数值。若类目集合与顺序不变，可以按索引更新数据。若班次切换导致工位增加或减少，就按新快照一起重建类目和序列，再请求一次图表刷新。

还要测试空结果与读取失败。空结果可以明确显示本班暂无数据，失败时保留上次成功的时间并标记过期。本例只验证数据准备逻辑，具体组件方法、场景切换和帧率要在所用 XCharts 版本与 Unity 工程中检查。

## 参考与延伸

[XCharts 教程](https://github.com/XCharts-Team/XCharts/blob/master/Documentation~/en/tutorial01.md) · [Python 数据类](https://docs.python.org/3/library/dataclasses.html)
