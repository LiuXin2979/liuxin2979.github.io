---
title: "DataGridView 查看十万行历史记录，滚动时只取哪几页"
description: "把可见行映射到缓存页，并隔离排序变化前后的查询结果"
date: "2026-12-17"
minutes: 4
topic: desktop
tags: ["C#","WinForms","DataGridView"]
series: desktop
example: dotnet
part: 8
order: -117
---

如果窗口里只放得下三十行，为什么要在显示第一行前构造十万个行对象？我先从可见区域估算一次滚动实际需要的数据量。分页可以减轻首屏负担，但连续滚动时还要处理跨页、乱序返回和排序切换。

## 从行号算缓存键

假设每页 64 行，行号从零开始。第 126 行在第 1 页，第 128 行已经进入第 2 页。视口从 126 开始显示 5 行时，必须准备两页。上界要先减一，否则刚好填满一页时会多取一页。

```csharp
int[] Pages(int start, int visible, int count, int size)
{
    if (size <= 0 || start < 0) throw new ArgumentOutOfRangeException();
    if (visible <= 0 || start >= count) return [];
    int last = start + Math.Min(visible, count - start) - 1;
    return Enumerable.Range(start / size, last / size - start / size + 1).ToArray();
}
Console.WriteLine(string.Join(",", Pages(126, 5, 100000, 64)));
Console.WriteLine(string.Join(",", Pages(0, 128, 100000, 64)));
Console.WriteLine(string.Join(",", Pages(192, 30, 195, 64)));
```

三次分别输出 `1,2`、`0,1` 和 `3`。最后一次只剩三行，继续往下滚动不应请求第 4 页。

## 虚拟模式的回调应该很短

我在 `VirtualMode` 下给表格设置总行数。`CellValueNeeded` 从本地缓存取值，尚未命中时显示占位符并合并同一页的加载请求。后台完成后，在 UI 线程检查查询版本，再让对应可见行重新取值。

缓存键里除了页码还得带查询条件和排序版本。按日期倒序时，同一秒可能有多条记录，我会再加唯一编号排序。测试时先在旧排序下拖到底，再立即换排序，看迟到的页面是否会把新列表填错。

## 参考与延伸

[DataGridView 虚拟模式](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/controls/virtual-mode-in-the-windows-forms-datagridview-control)
