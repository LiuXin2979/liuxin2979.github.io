---
title: "ASP.NET Web API 接口应该如何表达业务拒绝"
description: "分开处理格式错误、业务冲突、正常受理与内部异常，用结果表验证接口契约"
date: "2026-12-17"
minutes: 4
topic: integration
tags: ["C#","ASP.NET Web API","HTTP","接口"]
series: integration
example: dotnet
part: 1
order: -120
---

接手一个接口时，我会先看调用方到底依据什么判断成功。如果调用方只看 HTTP 200，而接口把业务失败藏在一句描述里，就容易把被拒绝的任务当作已完成。我喜欢先和两端定一张很小的响应表。

## 为四个分支选择稳定的机器码

这份练习约定，缺少必要参数时拒绝请求，同一编号内容不同表示冲突，放入队列只表示受理，未处理的内部错误给出统一失败结果。示例用一个纯函数演示 Web API 控制器在构造响应前的决策。

```csharp
(int status,string code) Result(string? key, bool conflict, bool queued) {
    if (string.IsNullOrWhiteSpace(key)) return (400,"INVALID");
    if (conflict) return (409,"CONFLICT");
    if (queued) return (202,"QUEUED");
    return (500,"ERROR");
}
foreach (var response in new[] {
    Result("",false,false), Result("K",true,false),
    Result("K",false,true), Result("K",false,false)
}) Console.WriteLine($"{response.status} {response.code}");
```

输出依次为 400、409、202、500，代码分别是 INVALID、CONFLICT、QUEUED、ERROR。这里把 202 的含义约束在异步受理，调用方还需要一个能查到最终结果的业务编号。

## 从纯函数走到控制器

在 ASP.NET Web API 2 中，我会通过 IHttpActionResult 或 HttpResponseMessage 明确设置真实的 HTTP 状态，并在响应体中给出约定的业务码和关联号。服务内部记录详细异常，面向调用方的响应避免携带堆栈、配置和原始请求内容。

接下来还要做一次 HTTP 层的集成测试。检查路由、反序列化错误、异常过滤器及网关是否修改状态或响应类型。这段函数验证了分支选择，不能单独证明请求已经穿过这些环节。

## 参考与延伸

[ASP.NET Web API 2 操作返回值](https://learn.microsoft.com/en-us/aspnet/web-api/overview/getting-started-with-aspnet-web-api/action-results) · [RFC 9110 HTTP 语义](https://www.rfc-editor.org/rfc/rfc9110.html)
