---
title: "WPF 数值变了，为什么判定文字还停在上一轮"
description: "通过 PropertyChanged 事件列表检查计算属性的依赖关系"
date: "2026-12-17"
minutes: 5
topic: desktop
tags: ["C#","WPF","MVVM"]
series: desktop
example: dotnet
part: 11
order: -114
---

我喜欢把画面上的“待复核”写成一个只读计算属性。问题是，原始数值在变化，绑定到计算属性的文字却没有跟随。打断点看 getter，结果又完全正确。缺的那一步是告诉绑定系统该重新调用哪个 getter。

## 把依赖写在赋值处

原始值从 4 变为 7 时，`Value` 和 `Label` 都受影响。如果同样的 7 连续来了十次，就没有必要重复触发十轮界面更新。下面用事件订阅代替界面，直接观察属性名序列。

```csharp
using System.ComponentModel;

var model = new Reading();
var seen = new List<string>();
model.PropertyChanged += (_, e) => seen.Add(e.PropertyName!);
model.Value = 4;
model.Value = 7;
model.Value = 7;
Console.WriteLine(string.Join(",", seen));
Console.WriteLine(model.Label);

class Reading : INotifyPropertyChanged {
    public event PropertyChangedEventHandler? PropertyChanged;
    private int value;
    public int Value {
        get => value;
        set {
            if (this.value == value) return;
            this.value = value;
            Changed(nameof(Value));
            Changed(nameof(Label));
        }
    }
    public string Label => Value > 5 ? "待复核" : "正常";
    void Changed(string name) =>
        PropertyChanged?.Invoke(this, new PropertyChangedEventArgs(name));
}
```

预期第一行是 `Value,Label,Value,Label`，第二行是“待复核”。注释掉第二个 `Changed` 再运行，最后的标签仍然算得对，事件列表却只剩两个 Value。只检查最终属性值的单元测试抓不到这个缺陷。

## 当判定还依赖另一个字段

若阈值也可编辑，阈值变化时同样要通知 Label。一批字段来自同一帧设备快照时，我会先替换完整快照，再统一发通知，避免先读新值、后读旧限值的瞬间组合。实际窗口还需要检查 DataContext、绑定模式与线程归属。

## 参考与延伸

[WPF 属性变更通知](https://learn.microsoft.com/en-us/dotnet/desktop/wpf/data/how-to-implement-property-change-notification)
