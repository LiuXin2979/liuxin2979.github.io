export const topics = {
  desktop: "桌面开发",
  control: "工业通信",
  measurement: "工业测量",
  factory: "生产业务",
  database: "数据工程",
  integration: "系统集成",
  quality: "质量分析",
  delivery: "工程实践",
} as const;

export const catalog = [
  {
    id: "desktop",
    name: "C# 与桌面开发",
    about: "让高频采集、后台任务与界面刷新各按自己的节奏运行",
    project: "gear-backlash-measurement",
  },
  {
    id: "plc",
    name: "PLC 与工业通信",
    about: "从数据块和质量位读懂设备，追踪一次请求如何得到应答",
    project: "handshake-simulator",
  },
  {
    id: "bench",
    name: "设备与测试台",
    about: "从一串字节入手，拆解总线报文、仪器响应与采集通道",
    project: "handshake-simulator",
  },
  {
    id: "measurement",
    name: "工业测量算法",
    about: "从采样点找出特征，理解基准、偏差与装配选配",
    project: "gear-backlash-measurement",
  },
  {
    id: "gears",
    name: "齿轮啮合与编码器",
    about: "把两个轴的读数放回同一个时刻，再比较往返曲线",
    project: "gear-backlash-measurement",
  },
  {
    id: "assembly",
    name: "试漏与装配检测",
    about: "识别有效工步，核对压力、重量、扭矩和每轮结果的归属",
    project: "trace-query-workbench",
  },
  {
    id: "mes",
    name: "MES 与工位业务",
    about: "沿一件产品的路径，理解计划、标定、追溯与下线复核",
    project: "trace-query-workbench",
  },
  {
    id: "sql",
    name: "SQL Server 与数据管理",
    about: "用可重复的小实验检验查询、事务、锁和数据迁移",
    project: "trace-query-workbench",
  },
  {
    id: "integration",
    name: "系统集成与消息通信",
    about: "在接口超时、重复投递和重连时保存业务事实",
    project: "handshake-simulator",
  },
  {
    id: "logistics",
    name: "物流、条码与打印",
    about: "把一次搬运、一张标签和一个可追踪的任务关联起来",
    project: "trace-query-workbench",
  },
  {
    id: "analytics",
    name: "数据分析与生产看板",
    about: "从班次时间窗到过程能力，逐步复算看板上的数字",
    project: "trace-query-workbench",
  },
  {
    id: "delivery",
    name: "文件存储与工程交付",
    about: "保留可回放的数据，让版本升级和回归测试有据可查",
    project: "blog",
  },
] as const;

export type SeriesId = (typeof catalog)[number]["id"];
export const seriesById = new Map<string, (typeof catalog)[number]>(catalog.map((s) => [s.id, s]));
export const author = { name: "LiuXin2979", url: "https://github.com/LiuXin2979", avatar: "/liuxin2979.png" };
export const archiveSize = 12;
