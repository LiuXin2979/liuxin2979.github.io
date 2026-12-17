---
title: "把测量结果存进 XLSX，怎样验证压缩包和业务内容都完整"
description: "流式写入一千条虚构读数，检查 ZIP、工作表结构、行数和校验和"
date: "2026-12-17"
minutes: 5
topic: delivery
tags: ["Python","XLSX","Excel","数据存档"]
series: delivery
example: python
part: 2
order: -119
---

一份测量报告有文件名、有大小，双击也能打开，但最后几十行没有保存。我会把文件完整性分成容器和内容两层。ZIP 成员可以正常解压，只能说明字节层面的检查通过，无法证明本轮应有的行都写进去了。

## 用容易心算的序列做一次往返

先安装 `python -m pip install openpyxl`。本例将 1 到 1000 作为已知序号，第二列为双倍值。采用顺序写入模式，生成后先验证压缩包，再逐行读回。

```python
from io import BytesIO
from zipfile import ZipFile
from openpyxl import Workbook, load_workbook

data = BytesIO()
book = Workbook(write_only=True)
sheet = book.create_sheet("Wave")
sheet.append(["seq","value"])
for i in range(1,1001):
    sheet.append([i,2*i])
book.save(data)
with ZipFile(data) as z:
    if z.testzip() is not None:
        raise ValueError("ZIP member error")
print("ZIP 正常")
data.seek(0)
read = load_workbook(data, read_only=True)
rows = read["Wave"].values
assert next(rows) == ("seq","value")
count = total = 0
for seq,value in rows:
    count += 1
    if seq != count or value != 2*seq:
        raise ValueError("行内容不一致")
    total += seq
read.close()
print(count,total)
assert (count,total)==(1000,500500)
```

预期是 ZIP 正常、1000 行、序号和 500500。把循环上界改成 1000，ZIP 检查仍然通过，末尾的断言会指出只有 999 行。将某一行的数值改成三倍，逐行校验会更早发现问题。

## 文件落盘还有一个发布时刻

我会先把文件写到独立的暂存位置，关闭写入端，重新打开做内容检查，通过后再交给查询入口。报告里保留格式版本、单位和预期样本数。实际项目还应验证磁盘空间不足、同名文件占用与中途退出的恢复行为。

这个小实验用内存演示格式和校验，无法证明一次真实断电后的文件系统状态。

## 参考与延伸

[Python ZIP 完整性检查](https://docs.python.org/3/library/zipfile.html) · [openpyxl 的流式读写模式](https://openpyxl.readthedocs.io/en/latest/optimized.html)
