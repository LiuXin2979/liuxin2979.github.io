---
title: "录入生产计划时，如何避免订货号带出错误机型"
description: "把线体、班次与订货号的映射分开检查，识别多条生效关系"
date: "2026-12-17"
minutes: 4
topic: factory
tags: ["Python","MES","生产计划","数据校验"]
series: mes
example: python
part: 1
order: -120
---

同一个订货号在两条线体上可能对应不同的产品配置。下拉框把机型显示出来，并不代表保存时使用的内部代码就一定正确。我检查计划录入时，最先做的是把“上一次选择过的值”从当前有效选项中剥离出来。

## 一张表约束班次，一张表映射机型

在虚构样本中，北线允许早班和晚班，南线只允许早班。订货号 P 在两条线都存在。南线上还故意放了一条冲突记录，检验程序会不会直接取第一项。

```python
shifts = {"北": {"早","晚"}, "南": {"早"}}
catalog = [("北","P","M1"), ("南","P","M2"), ("南","P","M3")]

def resolve(line, shift, order):
    if shift not in shifts.get(line,set()):
        return "班次不适用"
    models = {m for l,o,m in catalog if l==line and o==order}
    if not models:
        return "未维护"
    if len(models)>1:
        return "机型冲突"
    return "机型 " + models.pop()

for row in [("北","早","P"),("南","晚","P"),("南","早","P"),("北","早","Q")]:
    print(resolve(*row))
```

只有第一条返回 M1。第二条模拟用户先选了晚班，再切换线体。第三条暴露冲突，第四条揭示基础数据缺口。集合去掉了完全相同的机型代码，若还需要限制记录条数，应再做独立的重复项检查。

## 我会把校验放在哪两处

线体改变时，界面重新加载可用班次并清除失效选择。保存时再使用当前工厂、线体、有效日期和订货号重新解析映射，记录最终的机型代码、班次代码和版本。若配置在录入过程中发生变化，宁可让使用者重新核对，也别沿用过期缓存。

## 参考与延伸

[生产订单生命周期](https://learn.microsoft.com/en-us/dynamics365/supply-chain/production-control/create-production-orders) · [物料清单与版本管理](https://learn.microsoft.com/en-us/dynamics365/supply-chain/production-control/bill-of-material-bom)
