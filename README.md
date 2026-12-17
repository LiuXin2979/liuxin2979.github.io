# 工控笔记

[LiuXin2979 的工业软件开发手记](https://liuxin2979.github.io/)，用 Astro 和 Markdown 维护的静态中文博客。主题包括桌面开发、工业通信、装配测量、追溯、数据分析和工程交付。

## 本地开发

使用 Node.js 24 和 npm。下列命令在仓库根目录运行。

```sh
npm ci
npm run dev
```

开发服务器可预览页面和交互。全文搜索依赖 Pagefind 在构建后生成的中文索引。要验证搜索和最终发布内容，请使用构建预览。

```sh
npm run check
npm run build
npm run preview
```

构建会自动执行 `npm run verify`，检查内部链接和锚点、文章与系列顺序、示例代码块、文章结构化数据、RSS、站点地图与搜索索引。可单独重跑这个命令检查已有的 `dist`。

### 浏览器回归

在构建预览运行期间，另开一个终端执行 `npm run test:archive`。此测试使用 Playwright，检查文章库前进、后退后立即搜索时，分页与输入框是否保留。默认预览地址是 `http://127.0.0.1:4321/`，可用 `BLOG_URL` 指定实际端口。若使用已安装的 Edge，设置环境变量 `BROWSER_CHANNEL` 为 `msedge`，否则请先准备 Playwright Chromium。

## 发布笔记

- 在 `src/content/posts/` 新增 Markdown。文件名就是公开 URL 中的固定标识，沿用相邻文章的元数据结构。
- `date` 使用实际发布日期，`updated` 可选。日期相同时按系列、`order`、文件名排序，首页优先展示当天不同系列的文章。
- `series` 和 `part` 成对使用。篇号从 1 开始连续递增。系列、分类、关联项目和图标定义见 `src/lib/catalog.ts` 与 `src/components/TopicIcon.astro`。
- `example` 用于已经验证的可运行示例。可选 `dotnet`、`framework`、`python`、`sql` 或 `java`，正文需写明额外依赖和假设。示例用虚构输入，避免上传客户资料、生产记录与连接信息。
- 项目放在 `src/content/projects/`。使用 `/posts/文件名/`、`/projects/文件名/` 或 `/series/系列标识/` 建立站内链接，保留末尾斜线。
- `main` 更新后 GitHub Actions 会执行构建和校验，成功后发布到 GitHub Pages。

## 开源基础

内容集合、主题切换逻辑沿用了 [AstroPaper](https://github.com/satnaing/astro-paper) 的做法，MIT 许可见 LICENSE。图标来自 [Lucide](https://lucide.dev/) 和 [Simple Icons](https://simpleicons.org/)。全文检索使用 [Pagefind](https://pagefind.app/)，RSS 使用 [@astrojs/rss](https://github.com/withastro/astro/tree/main/packages/astro-rss)。
