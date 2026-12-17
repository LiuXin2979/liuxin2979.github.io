---
title: "BarTender 批量打印前，怎样发现漏填字段和上一张残值"
description: "用命名数据源做模板契约检查，为每一张标签创建独立的数据快照"
date: "2026-12-17"
minutes: 4
topic: factory
tags: ["Python","BarTender","标签打印","批量处理"]
series: logistics
example: python
part: 7
order: -114
---

第一张标签字段齐全，第二张少了批次号，打印预览却带出了第一张的批次。我查这种问题时会盯住模板实例的生命周期。如果每次只修改本行存在的字段，未被覆盖的旧值就可能继续留在对象里。

## 先验证一张标签的数据契约

模板约定 Part 和 Lot 两个必填命名数据源。每一行数据必须独立完成检查，字段名称拼错、缺失和空白都要在提交前识别。示例只构造预览数据，无需安装 BarTender。

```python
required = ("Part","Lot")
def prepare(row):
    if set(row) - set(required):
        return "字段未定义"
    data = {}
    for name in required:
        value = row.get(name)
        if not isinstance(value,str) or not value.strip():
            return "缺少 " + name
        data[name] = value
    return data

rows = [
    {"Part":"P1","Lot":"L9"},
    {"Part":"P2"},
    {"Part":"P3","L0t":"L8"}
]
for row in rows:
    print(prepare(row))
```

第一条生成一个新字典，第二条报告缺少 Lot，第三条故意把字母 o 改成数字 0，输出字段未定义。单独运行第二行和紧接第一行运行的结果应完全一样。

## 把数据检查和打印状态拆开

我会在加载模板时读取或核对数据源名称，区分可写字段、计算字段和允许为空的字段。可选字段为空时也应显式提供空值或模板约定的默认值。批次预检可以先收集全部错误行，让使用者一次处理。

数据检查通过只能说明这组值满足模板要求。提交任务、驱动接收、标签实际输出和扫码复核是不同的状态。遇到超时，先核对已有任务与实物，避免产生重复标签。

## 参考与延伸

[BarTender 模板与命名数据源](https://help.seagullscientific.com/2022/en/subsystems/activex/Content/Changing_data.htm) · [GS1 序列化与唯一标识](https://support.gs1.org/support/solutions/articles/43000734238-how-does-serialisation-differ-from-unique-identification-in-the-gs1-system-/)
