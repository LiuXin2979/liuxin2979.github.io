---
title: "选瓦匹配表怎样防止串档和漏档"
description: "用轴颈与座孔的等级组合查表，核对边界和规则唯一性"
date: "2026-12-17"
minutes: 4
topic: measurement
tags: ["Python","选瓦","分档","查表"]
series: measurement
example: python
part: 7
order: -114
---

我排查选瓦结果时习惯把过程拆成两张表。第一张回答某个测量值属于哪个等级，第二张回答两个等级组合对应哪一种配对结果。这样能分清错误来自数值分档还是匹配关系。

## 明确一个刚好落在边界上的值

这里的轴颈演示范围为整数刻度 0 到 19。0 至 9 归为小档，10 至 19 归为大档。座孔等级在上游已给出。匹配表故意缺一条、多一条，观察程序能否识别不完整的规则。

```python
from bisect import bisect_right

rules = [("小","甲","A1"), ("大","甲","B1"),
         ("大","乙","B2"), ("大","乙","B3")]

def choose(journal, bore):
    if not 0 <= journal < 20:
        raise ValueError("量程外")
    grade = ["小","大"][bisect_right([10], journal)]
    found = [s for a,b,s in rules if (a,b)==(grade,bore)]
    if not found:
        return "缺少规则"
    return found[0] if len(found) == 1 else "规则重复"

for row in [(9,"甲"), (10,"甲"), (9,"乙"), (10,"乙")]:
    print(choose(*row))
```

预期结果为 A1、B1、缺少规则、规则重复。把 `bisect_right` 换成左侧插入，第二组的边界归属就发生了变化。这个小差异常常比计算公式更值得写进测试。

## 让配置在使用前暴露问题

我会枚举允许的等级组合，生成一张覆盖表。每个合法组合都应恰好匹配一条生效规则。若前后位置使用不同的配对关系，还要把位置和版本放进查找键。录入时检查一次，实际计算时再按工件上下文固定版本，防止同一轮使用两套分档。

## 参考与延伸

[Python 有序数组的二分查找](https://docs.python.org/3/library/bisect.html) · [Python 十进制定点运算](https://docs.python.org/3/library/decimal.html)
