// Adapted from AstroPaper's Markdown content collections.
import { defineCollection } from "astro:content";
import { glob } from "astro/loaders";
import { z } from "astro/zod";
import { topics, seriesById } from "./lib/catalog";

const date = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/)
  .refine((v) => {
    const d = new Date(v);
    return Number.isFinite(d.getTime()) && d.toISOString().slice(0, 10) === v;
  }, "请输入有效的日期");
const common = {
  title: z.string().min(1),
  description: z.string().min(1),
  tags: z.array(z.string().min(1)).min(1),
  order: z.number().int(),
  topic: z.enum(Object.keys(topics) as [keyof typeof topics, ...(keyof typeof topics)[]]),
};

const posts = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/posts" }),
  schema: z
    .object({
      ...common,
      date,
      updated: date.optional(),
      example: z.enum(["dotnet", "framework", "python", "sql", "java"]).optional(),
      minutes: z.number().int().positive(),
      series: z
        .string()
        .refine((id) => seriesById.has(id), "未知系列")
        .optional(),
      part: z.number().int().positive().optional(),
    })
    .refine((p) => !!p.series === !!p.part, "series 和 part 需同时填写")
    .refine((p) => !p.updated || p.updated >= p.date, "更新日期早于发布日期"),
});

const projects = defineCollection({
  loader: glob({ pattern: "*.md", base: "./src/content/projects" }),
  schema: z.object({ ...common, status: z.string() }),
});
export const collections = { posts, projects };
