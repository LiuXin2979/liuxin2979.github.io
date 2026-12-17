import { getCollection, type CollectionEntry } from "astro:content";
import { catalog } from "./catalog";
export type Post = CollectionEntry<"posts">;
export type Project = CollectionEntry<"projects">;
export { topics } from "./catalog";

const rank = new Map<string, number>(catalog.map((s, i) => [s.id, i]));
const priority = (p: Post) => rank.get(p.data.series ?? "") ?? catalog.length;

export async function getPosts() {
  return (await getCollection("posts")).sort(
    (a, b) =>
      b.data.date.localeCompare(a.data.date) ||
      priority(a) - priority(b) ||
      a.data.order - b.data.order ||
      a.id.localeCompare(b.id),
  );
}
export async function getProjects() {
  return (await getCollection("projects")).sort((a, b) => a.data.order - b.data.order);
}
export function chapters(posts: Post[], id: string) {
  return posts.filter((p) => p.data.series === id).sort((a, b) => a.data.part! - b.data.part!);
}
export function seriesIndex(posts: Post[]) {
  return catalog.map((s) => ({ ...s, posts: chapters(posts, s.id) })).filter((s) => s.posts.length > 0);
}
export const pad = (n: number) => String(n).padStart(2, "0");
