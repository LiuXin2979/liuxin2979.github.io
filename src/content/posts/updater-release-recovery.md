---
title: "自动更新中断后，怎样判断应该启动哪个版本"
description: "用一份不可变候选清单和启动确认标志，推演不完整更新与回退"
date: "2026-12-17"
minutes: 4
topic: delivery
tags: ["Python","自动更新","发布包","版本管理"]
series: delivery
example: python
part: 7
order: -114
---

更新包已经复制了一半，程序突然退出。下一次打开时，目录里既有新文件又有旧文件。看文件修改时间挑一个启动程序，很难保证它引用的库也来自同一版。我更喜欢把版本选择写成一段能单独验证的状态逻辑。

## 把候选版本和已确认版本分开

用 A 表示已经验证的版本，B 表示候选。演示里假设发布来源已经通过独立的可信校验，程序只负责检查清单完整性、版本一致性和候选进程的启动结果。整个实验都在内存中进行。

```python
manifest = {"app":"B", "core":"B", "ui":"B"}
def choose(files, started, compatible):
    complete = all(files.get(k)==v for k,v in manifest.items())
    if not complete or not started or not compatible:
        return "A"
    return "B"

print(choose({"app":"B"}, True, True))
print(choose({**manifest,"ui":"A"}, True, True))
print(choose(manifest, True, True))
print(choose(manifest, False, True))
```

第一组缺文件，第二组混入旧 UI 库，都回到 A。第三组全部一致并得到启动确认，才选择 B。最后一组虽然文件齐全，但启动检查失败，结果仍为 A。

## 什么情况下不能只切回旧程序

配置格式或数据库结构如果已经发生不兼容变化，旧程序未必还能解释新数据。这里固定假设 A 仍可安全读取原有数据。若这个前提不成立，应中止自动选择并进入可诊断的恢复流程。

我会把版本文件与现场配置分开，把候选验证、切换、启动确认和失败恢复记录为不同阶段。清单里的字符串只是状态模型，实际交付还要验证可信来源和文件完整性。没有在这个例子里替换任何正在使用的程序。

## 参考与延伸

[ClickOnce 更新策略](https://learn.microsoft.com/en-us/visualstudio/deployment/how-to-manage-updates-for-a-clickonce-application?view=visualstudio) · [File.Replace 与备份文件](https://learn.microsoft.com/en-us/dotnet/api/system.io.file.replace?view=net-11.0)
