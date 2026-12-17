---
title: "把 DevExpress 表格换成 DataGridView，怎样保住当前工件"
description: "排序、过滤和重新绑定之后，用稳定的业务键恢复选中行"
date: "2026-12-17"
minutes: 3
topic: desktop
tags: ["C#","WinForms","DevExpress","DataGridView"]
series: desktop
example: dotnet
part: 10
order: -115
---

替换第三方表格控件时，我会先让测试数据包含两条外观相似但编号不同的记录。列宽、字体和行色很容易对照，最容易被漏掉的是用户刷新前究竟选中了哪一件。

## 行号只在当前视图里有效

一些旧代码把控件返回的行句柄当作列表下标。经过排序、过滤或分组以后，屏幕位置和数据源顺序可能不同。在 DataGridView 里我从选中行的 `DataBoundItem` 提取稳定标识，刷新后再到新的可见列表定位它。

```csharp
var before = new[] { "A", "B", "C" };
int oldIndex = 1;
var selected = before[oldIndex];
var after = new[] { "A", "C", "B" };
Console.WriteLine("旧行号指向 " + after[oldIndex]);
int index = Array.IndexOf(after, selected);
Console.WriteLine($"恢复 {selected} 在第 {index} 行");
Console.WriteLine("移除后 " + Array.IndexOf(after[..2], selected));
```

输出里出现的是 C、B 对应的零基下标 2，以及 -1。最后一个值表示当前列表已经找不到 B。此时我会清空明细并提示重新选择。自动跳到第一行容易让读者误以为那还是刷新前的记录。

## 刷新时会触发几次事件

我把重绑过程分成“暂存标识、替换数据、恢复选中、刷新明细”四步。重绑中间产生的 `SelectionChanged` 只记录状态，等绑定完成再发起一次明细查询。若查询异步返回，还要核对当前选择。

验收会覆盖空列表、重复显示名、筛选移除当前项和点击列头排序。最后在干净目录验证程序能否实际打开这张表单。单看输出目录缺少某个 DLL，不能排除另一个程序集仍然间接引用它。

## 参考与延伸

[WinForms 的 BindingSource](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/controls/bindingsource-component-overview) · [DataGridView 虚拟模式](https://learn.microsoft.com/en-us/dotnet/desktop/winforms/controls/virtual-mode-in-the-windows-forms-datagridview-control)
