---
title: "CSV 波形回放，为什么按逗号分割会多出一列"
description: "保留引号内的逗号、换行和空值，用标准 CSV 读取器核对样本顺序"
date: "2026-12-17"
minutes: 4
topic: delivery
tags: ["Python","CSV","离线回放","编码"]
series: delivery
example: python
part: 3
order: -118
---

用户发来一份 CSV，第一行解析正常，到了备注里有逗号的记录，后面所有字段都错位了。另一个问题更隐蔽，备注里如果有换行，按物理行号统计样本数也会多算一条。

## 让读取器自己决定记录边界

示例构造一个带逗号的备注、一个跨行备注和一个缺失读数。数值使用十进制文本，序号连续递增。读取真实文件时我会明确指定编码并使用 `newline=""`，让 CSV 读取器处理字段内的换行。

```python
from io import StringIO
from csv import DictReader
from decimal import Decimal

raw = 'seq,value,note\r\n1,12.50,"左,右"\r\n2,,"两\n行"\r\n'
rows = DictReader(StringIO(raw, newline=""), strict=True)
if rows.fieldnames != ["seq","value","note"]:
    raise ValueError("header")
for n, row in enumerate(rows,1):
    if None in row or None in row.values() or int(row["seq"])!=n:
        raise ValueError("row")
    value = Decimal(row["value"]) if row["value"] else None
    note = "".join(row["note"].splitlines())
    print(n, value if value is not None else "缺失", note)
```

第一条输出 `1 12.50 左,右`。第二条仍然只有一条记录，输出 `2 缺失 两行`。这里把备注合并到一行只是方便展示，归档时保留原始内容。

## 把格式错误和测量异常分开

我会分别测试多余列、少一列、重复序号、0 和空字符串。0 是一个具体读数，空字符串需要进一步查明缺测原因。若使用带 BOM 的 UTF-8 文件，应在输入约定中明确处理，否则首列名称可能多出一个不可见字符。

对于波形复算，最重要的是先核对列名、单位和顺序，再决定缺失样本怎样影响指标。把缺失值统一转成零，可能凭空制造一个谷底。

## 参考与延伸

[Python CSV 方言与换行处理](https://docs.python.org/3/library/csv.html) · [Python 十进制定点运算](https://docs.python.org/3/library/decimal.html)
