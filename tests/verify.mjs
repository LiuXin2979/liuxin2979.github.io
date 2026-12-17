// Run against the real build, including Pagefind. Do not depend on any fixed
// article count or on the identity of the most recent article.
import assert from "node:assert/strict";
import { readFileSync, readdirSync, existsSync } from "node:fs";
import { resolve, relative, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { parse } from "parse5";

const root = fileURLToPath(new URL("../", import.meta.url));
const dist = resolve(root, "dist");
const base = "https://liuxin2979.github.io";
const read = (file) => readFileSync(file, "utf8").replace(/\r\n/g, "\n");
const htmlFiles = readdirSync(dist, { recursive: true }).filter((x) => x.endsWith(".html"));
const byPath = new Map(),
  references = [],
  titles = new Set();
const articles = new Map(),
  projects = new Set(),
  ordered = new Map();
const archive = new Map();
const names = (kind) =>
  readdirSync(resolve(root, "src/content", kind))
    .filter((f) => f.endsWith(".md"))
    .map((f) => "/" + kind + "/" + f.slice(0, -3) + "/")
    .sort();
const inner = (n) => (n.nodeName === "#text" ? n.value : (n.childNodes ?? []).map(inner).join(""));
const nodes = function* (n) {
  if (n.tagName)
    yield { name: n.tagName, attr: Object.fromEntries(n.attrs.map((a) => [a.name, a.value])), node: n };
  for (const c of n.childNodes ?? []) yield* nodes(c);
};
for (const file of htmlFiles) {
  const path =
    "/" +
    file
      .split(sep)
      .join("/")
      .replace(/index\.html$/, "");
  const html = read(resolve(dist, file));
  const tags = [...nodes(parse(html))];
  const all = (name) => tags.filter((t) => t.name === name);
  const cls = (name) => tags.filter((t) => t.attr.class?.split(" ").includes(name));
  const ids = tags.map((t) => t.attr.id).filter(Boolean);
  assert.equal(new Set(ids).size, ids.length, "Duplicate id " + path);
  byPath.set(path, new Set(ids));
  assert.equal(all("h1").length, 1, "Heading " + path);
  assert.equal(all("html")[0].attr.lang, "zh-CN");
  if (path !== "/404.html")
    assert.equal(all("link").find((t) => t.attr.rel === "canonical")?.attr.href, base + path);
  assert.ok(
    tags.some((t) => t.attr.name === "description" && t.attr.content),
    path,
  );
  for (const { attr } of tags) {
    for (const link of [attr.href, attr.src].filter(Boolean)) {
      const dest = new URL(link, base + path);
      assert.ok(dest.protocol === "https:", path + " insecure link");
      if (dest.origin === base) references.push([path, dest]);
    }
  }
  if (path === "/posts/") {
    for (const row of cls("post-row")) archive.set(row.attr.href, row.attr["data-series"]);
  }
  if (/^\/series\/[^/]+\/$/.test(path)) {
    const key = path.split("/")[2];
    const rows = cls("post-row").map((r) => r.attr.href);
    assert.ok(rows.length && rows.length === new Set(rows).size, "Bad series " + key);
    cls("chapter-number").forEach((t, i) => assert.equal(+inner(t.node), i + 1, "Chapter number " + key));
    ordered.set(key, rows);
  }
  if (!/^\/(posts|projects)\/[^/]+\/$/.test(path)) continue;
  assert.equal(tags.filter((t) => "data-pagefind-body" in t.attr).length, 1, path);
  assert.ok(
    cls("prose").some((t) => inner(t.node).trim().length > 80),
    "Empty " + path,
  );
  if (path.startsWith("/projects/")) {
    projects.add(path);
    continue;
  }
  const title = inner(all("h1")[0].node);
  assert.ok(!titles.has(title), "Duplicate title " + title);
  titles.add(title);
  const entry = JSON.parse(inner(all("script").find((t) => t.attr.type === "application/ld+json").node));
  assert.equal(entry.headline, title);
  assert.equal(entry.mainEntityOfPage, base + path);
  assert.equal(entry.author.name, "LiuXin2979");
  const raw = read(resolve(root, "src/content", path.slice(1, -1) + ".md"));
  const example = raw.match(/^example: (\w+)$/m)?.[1];
  const series = raw.match(/^series: (\S+)$/m)?.[1];
  articles.set(path, { date: entry.datePublished, series, example });
  if (example) {
    assert.ok(all("h2").length >= 3, "Too few sections " + path);
    assert.equal(cls("run-guide").length, 1, "Missing run guide " + path);
    assert.ok(
      all("pre").some(
        (t) => t.attr["data-language"] === ({ framework: "csharp", dotnet: "csharp" }[example] ?? example),
      ),
      "Code language " + path,
    );
    assert.ok(raw.includes("](https://"), "References " + path);
    assert.ok(!/[\u00a7\u00a4\uFFFD]/u.test(raw), "Unexpected marker " + path);
  }
}
for (const [path, url] of references) {
  const dest = decodeURIComponent(url.pathname);
  if (!byPath.has(dest)) {
    const file = resolve(dist, "." + dest);
    assert.ok(
      file.startsWith(dist + sep) && existsSync(file) && !dest.endsWith("/"),
      "Missing " + relative(dist, file) + " from " + path,
    );
  }
  if (url.hash)
    assert.ok(byPath.get(dest)?.has(decodeURIComponent(url.hash.slice(1))), path + " -> " + url.href);
}
assert.deepEqual([...articles.keys()].sort(), names("posts"));
assert.deepEqual([...projects].sort(), names("projects"));
assert.deepEqual([...archive.keys()].sort(), names("posts"));
assert.ok(byPath.get("/").has("recent"));
let date = "9999-12-31";
for (const [href, series] of archive) {
  const p = articles.get(href);
  assert.ok(p.date <= date, "Unsorted " + href);
  date = p.date;
  assert.equal(p.series, series);
  if (series) assert.ok(ordered.get(series)?.includes(href), "Article missing from " + series);
}
for (const [key, list] of ordered) for (const href of list) assert.equal(articles.get(href)?.series, key);
const index = JSON.parse(read(resolve(dist, "pagefind/pagefind-entry.json")));
assert.equal(index.languages["zh-cn"].page_count, articles.size + projects.size, "Search page count");
assert.ok(["#", "."].every((x) => index.include_characters.includes(x)));
const rss = read(resolve(dist, "rss.xml"));
const guids = [...rss.matchAll(/<guid[^>]*>([^<]+)<\/guid>/g)].map((m) => m[1]);
assert.deepEqual(
  guids,
  [...archive.keys()].map((p) => base + p),
  "RSS order",
);
const map = read(resolve(dist, "sitemap-0.xml"));
for (const p of byPath.keys())
  if (p !== "/404.html") assert.ok(map.includes("<loc>" + base + p + "</loc>"), "Missing in sitemap " + p);
console.log(
  JSON.stringify({
    html: htmlFiles.length,
    localLinks: references.length,
    posts: articles.size,
    examples: [...articles.values()].filter((p) => p.example).length,
    projects: projects.size,
    series: ordered.size,
    indexed: index.languages["zh-cn"].page_count,
    rss: guids.length,
  }),
);
