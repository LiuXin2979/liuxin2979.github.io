---
title: "一次采集跨了五层调用，日志先记录哪些字段"
description: "用关联号和阶段名重建失败轨迹，保留错误类型并省去敏感载荷"
date: "2026-12-17"
minutes: 3
topic: delivery
tags: ["Python","日志","问题定位","数据采集"]
series: delivery
example: python
part: 4
order: -117
---

“保存失败”四个字可能来自读取配置、解析报文、数据库写入或生成应答。多个工件的日志交织时，我更希望先把属于同一次尝试的事件连起来，再判断最后一个确定完成的步骤。

## 用白名单生成诊断条目

我把业务关联号和本次尝试编号分开，下面只演示一次尝试。输入由单调计时、尝试编号、阶段和状态组成，刻意不放原始请求体与连接参数。输出采用相对毫秒数，便于观察阶段间隔。

```python
rows = [
    (100,"A","读取","完成"), (102,"B","读取","完成"),
    (108,"A","解析","完成"), (120,"B","入库","完成"),
    (133,"A","入库","失败")
]
trace = sorted(r for r in rows if r[1]=="A")
begin = trace[0][0]
for t, attempt, stage, status in trace:
    print(attempt,stage,t-begin)
    if status=="失败":
        print("失败阶段",stage)
        break
```

A 的三条记录相对时间是 0、8、33，失败阶段为入库。现在只能说最后一个错误是在入库阶段被报告。25 毫秒的间隔还可能包含队列等待、参数转换或连接建立，不能直接当成 SQL 执行耗时。

## 下一次怎样缩小范围

我会为关键阶段分别记录开始和结束、结果类别、稳定的错误代号和受影响数量。若只有开始没有结束，就检查超时、进程中断和异步日志是否完成刷写。跨机器比较时，单调计时不能直接跨进程相减，需要保留各自时钟来源。

诊断输出只选择明确允许的字段。即便异常消息由驱动生成，也可能包含环境细节。分享前再次检查路径、账号、标识和载荷，优先用合成事件复现问题。

## 参考与延伸

[.NET 结构化日志](https://learn.microsoft.com/en-us/dotnet/core/extensions/logging/) · [.NET 日志中的数据脱敏](https://learn.microsoft.com/en-us/dotnet/core/extensions/data-redaction)
