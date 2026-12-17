---
title: "SQLite 里还没查到测量结果，是失败还是写入晚了"
description: "用内存数据库重放旧记录、半成品和迟到结果，避免查到上一件的最后一行"
date: "2026-12-17"
minutes: 5
topic: database
tags: ["Python","SQLite","测量","超时"]
series: sql
example: python
part: 11
order: -112
---

一轮检测刚结束，采集软件已经收到结束事件，测量程序却还在写本地数据库。如果马上取最后一条记录，要么读到上一件，要么拿到一条还没填完的结果。我会把“结束通知已收到”和“本轮结果已完整”放在两个独立的状态里。

## 不用真的睡三秒

以下用 Python 自带的 SQLite 内存库按步重放。开始前先写入旧轮次的值。第 1 步出现同一条码的新记录，第 2 步又来了一件其他产品，第 3 步本轮读数才变成有效的零。

```python
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE sample(part TEXT, cycle INTEGER, value REAL,"
           "PRIMARY KEY(part,cycle))")
db.execute("INSERT INTO sample VALUES('P',1,9.5)")
for tick in range(4):
    if tick == 1:
        db.execute("INSERT INTO sample VALUES('P',2,NULL)")
    if tick == 2:
        db.execute("INSERT INTO sample VALUES('Q',1,5.0)")
    if tick == 3:
        db.execute("UPDATE sample SET value=0 WHERE part='P' AND cycle=2")
    db.commit()
    row = db.execute("SELECT value FROM sample WHERE part=? AND cycle=?",
                     ("P",2)).fetchone()
    print(tick, "等待" if row is None or row[0] is None else row[0])
db.close()
```

前三次输出等待，第四次返回 0.0。如果条件写成 `if not row[0]`，最后一个有效零值也会被判成没有数据。仅按插入时间倒序则可能在第 2 步选中 Q。

## 把等待做成有边界的状态

我在应用端会设定明确的等待期限和取消条件，每次检查都核对工件与轮次。到期仍没有完整结果时，保留超时原因。迟到记录另行核对，不能转交给下一轮。

这个实验在一条连接上模拟数据可见顺序。真实的并发读写还要验证事务快照、数据库忙和写入端异常，避免把连接错误也解释成“没有数据”。

## 参考与延伸

[Python sqlite3 事务控制与内存数据库](https://docs.python.org/3/library/sqlite3.html) · [Python 单调时钟](https://docs.python.org/3/library/time.html)
