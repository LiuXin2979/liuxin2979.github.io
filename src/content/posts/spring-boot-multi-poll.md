---
title: "Spring Boot 轮询多台设备，慢设备怎样影响下一次采集"
description: "用独立的 Java 时间线试验比较串行轮询和分设备调度，观察固定延迟的语义"
date: "2026-12-17"
minutes: 4
topic: integration
tags: ["Java","Spring Boot","PLC","轮询"]
series: integration
example: java
part: 8
order: -113
---

两台设备的目标轮询间隔相同，A 的读取只花 20 毫秒，B 偶尔要花 230 毫秒。看配置时我先确认这个间隔是从什么时候开始算的。若一个定时方法循环读取所有设备，慢设备会把整轮结束时间一起往后推。

## 用 Java 重建一轮时间线

在 Spring 的 fixedDelay 语义下，延迟从上一次执行完成后起算。这里给定延迟 100 毫秒，演示串行任务与拥有独立执行资源的两个任务。代码不启动 Spring，也不会访问网络。

```java
public class Demo {
    static long next(long begin, long duration, long delay) {
        if (duration < 0 || delay < 0) throw new IllegalArgumentException();
        return Math.addExact(Math.addExact(begin, duration), delay);
    }
    public static void main(String[] args) {
        long fast = 20, slow = 230, delay = 100;
        System.out.println("serial=" + next(0, fast + slow, delay));
        System.out.println("fast=" + next(0, fast, delay));
        System.out.println("slow=" + next(0, slow, delay));
    }
}
```

把代码保存为 Demo.java，用 `javac Demo.java` 编译后执行 `java Demo`。串行方式下，下一轮最早从 350 毫秒开始。独立任务的理论起点分别为 120 和 330 毫秒。真实调度还受线程池排队和系统负载影响。

## 只改注解为什么可能不够

如果两个任务最终还是共用一个繁忙线程，拆成两个方法也不一定实现隔离。我会记录计划时刻、实际开始时刻、读取结束时刻以及每个设备最后一次成功采样的年龄。这样能区分“排队太久”和“读取本身慢”。

还要限制同一设备并发读取，给超时和重连设计边界。若方法只是向另一个线程池提交任务就立即返回，调度器看到的结束时刻与真正的采集结束时刻也会不同。

## 参考与延伸

[Spring 调度与任务执行](https://docs.spring.io/spring-framework/reference/integration/scheduling.html)
