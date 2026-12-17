import rss from "@astrojs/rss";
import type { APIContext } from "astro";
import { getPosts } from "../lib/content";
export async function GET({ site }: APIContext) {
  const posts = await getPosts();
  return rss({
    title: "工控笔记 · LiuXin2979",
    description: "工业软件开发、设备通信、测量算法与生产数据实践",
    site: site!,
    customData: "<language>zh-CN</language>",
    items: posts.map(({ data, id }) => ({
      title: data.title,
      description: data.description,
      link: "/posts/" + id + "/",
      categories: data.tags,
      pubDate: new Date(data.date + "T00:00:00+08:00"),
    })),
  });
}
