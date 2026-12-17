---
title: "Excel 导入以后，为什么 0007 只剩一个 7"
description: "用实际 XLSX 工作簿比较文本单元格、数字格式和空单元格，核对导出回读"
date: "2026-12-17"
minutes: 4
topic: delivery
tags: ["Python","Excel","XLSX","数据导入"]
series: delivery
example: python
part: 1
order: -120
---

两个单元格在 Excel 里看起来都是 0007，读进程序却一个是字符串，一个是数字。碰到条码、序列号或供应商料号时，我会先核对底层类型，再看显示格式。外观相同不代表原始内容相同。

## 写入三种单元格再读回来

安装 `python -m pip install openpyxl`。下面用内存文件完成一次 XLSX 保存和重新打开。第一格写入文本，第二格写入数字 7 再应用四位显示格式，第三格保持空白。

```python
from io import BytesIO
from openpyxl import Workbook, load_workbook

book = Workbook()
sheet = book.active
sheet["A1"] = "0007"
sheet["A2"] = 7
sheet["A2"].number_format = "0000"
sheet["B3"] = "保留空行"
stream = BytesIO()
book.save(stream)
stream.seek(0)
loaded = load_workbook(stream)
for address in ["A1","A2","A3"]:
    c = loaded.active[address]
    print(c.value, c.data_type, c.number_format)
loaded.close()
```

第一格读出 `0007 s General`，第二格是 `7 n 0000`，第三格是 `None n General`。空格的类型标记可能仍显示 n，是否存在值应先看 value。

## 定义导入列的类型契约

我会把标识列定义为文本，导入时保留原串，导出再回读一次比较。若旧模板有数字标识列，只有在业务约定明确要求固定长度且原值没有丢失精度时才按规则补位。已经被表格软件舍入的长整数无法凭显示格式找回。

数量和测量值仍然使用数值列。把一张表所有单元格都转成字符串，反而会给排序、计算和区域格式带来新的歧义。

## 参考与延伸

[Open XML 单元格取值方式](https://learn.microsoft.com/en-us/office/open-xml/spreadsheet/how-to-retrieve-the-values-of-cells-in-a-spreadsheet) · [openpyxl 的流式读写模式](https://openpyxl.readthedocs.io/en/latest/optimized.html)
