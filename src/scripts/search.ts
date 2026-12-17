type Hit = {
  url: string;
  meta: { title?: string; kind?: string; description?: string };
  content: string;
  filters?: { tag?: string[] };
};
type Index = {
  init(): Promise<void>;
  search(input: string): Promise<{ results: { data(): Promise<Hit> }[] }>;
};
let index: Promise<Index> | undefined;
const bundle = "/pagefind/pagefind.js";
function engine() {
  return (index ??= import(/* @vite-ignore */ bundle)
    .then(async (mod) => {
      const finder = mod as Index;
      await finder.init();
      return finder;
    })
    .catch((err) => {
      index = undefined;
      throw err;
    }));
}

// Pagefind may fall back to a single code identifier when a long term is
// absent. Confirm each typed term against the text actually shown to readers.
const fold = (s: string) => s.normalize("NFKC").toLowerCase();
function rank(hit: Hit, terms: string[], query: string) {
  const title = fold(hit.meta.title ?? "");
  const tags = (hit.filters?.tag ?? []).map(fold);
  const haystack = fold([hit.content, title, ...tags].join(" "));
  if (!terms.every((t) => haystack.includes(t))) return -1;
  return (
    (title.includes(query) ? 20 : 0) +
    (tags.includes(query) ? 15 : 0) +
    terms.filter((t) => title.includes(t)).length * 4
  );
}
function mark(node: Element, source: string, terms: string[]) {
  // Only add text nodes and literal highlights, even for matches inside code.
  const text = source.normalize("NFKC"),
    normalized = text.toLowerCase();
  let offset = 0;
  while (offset < text.length) {
    let next = text.length,
      length = 0;
    for (const term of terms) {
      const i = normalized.indexOf(term, offset);
      if (i !== -1 && (i < next || (i === next && term.length > length))) {
        next = i;
        length = term.length;
      }
    }
    node.append(text.slice(offset, next));
    if (length === 0) break;
    const m = document.createElement("mark");
    m.textContent = text.slice(next, next + length);
    node.append(m);
    offset = next + length;
  }
}
function excerpt(node: Element, hit: Hit, terms: string[]) {
  const description = hit.meta.description || "";
  if (terms.some((t) => fold(hit.meta.title ?? "").includes(t)) && description) {
    mark(node, description, terms);
    return;
  }
  const text = hit.content.normalize("NFKC").replace(/\s+/g, " ");
  const positions = terms.map((t) => text.toLowerCase().indexOf(t)).filter((i) => i >= 0);
  const begin = positions.length ? Math.max(0, Math.min(...positions) - 35) : 0;
  const end = begin + 105;
  mark(node, (begin ? "…" : "") + text.slice(begin, end) + (text.length > end ? "…" : ""), terms);
}

let unmount: (() => void) | undefined;
let mounted: HTMLDialogElement | undefined;
function bind() {
  if (mounted?.isConnected) return;
  unmount?.();
  const dialog = document.querySelector<HTMLDialogElement>("#search")!;
  mounted = dialog;
  const button = document.querySelector<HTMLButtonElement>("[data-search-open]")!;
  const input = dialog.querySelector("input")!;
  const status = dialog.querySelector<HTMLElement>(".search-status")!;
  const results = dialog.querySelector<HTMLElement>(".results")!;
  const suggestions = dialog.querySelector<HTMLElement>(".suggestions")!;
  let generation = 0,
    timer = 0,
    closing = false;
  let source: HTMLElement | null = null;
  const events = new AbortController();
  const opt = { signal: events.signal };
  function menu() {
    results.replaceChildren();
    status.textContent = "试试这些关键词";
    suggestions.hidden = false;
  }
  function open() {
    if (dialog.open) return;
    source =
      document.activeElement instanceof HTMLElement && document.activeElement !== document.body
        ? document.activeElement
        : button;
    input.value = "";
    menu();
    dialog.showModal();
    input.focus();
    engine().catch(() => {
      /* retry on input */
    });
  }
  async function close() {
    if (!dialog.open || closing) return;
    closing = true;
    generation++;
    dialog.classList.add("leaving");
    await Promise.allSettled(dialog.getAnimations().map((a) => a.finished));
    dialog.close();
    dialog.classList.remove("leaving");
    closing = false;
    source?.focus({ preventScroll: true });
  }
  function item(data: Hit, terms: string[]) {
    const a = document.createElement("a");
    const u = new URL(data.url, location.origin);
    if (u.origin !== location.origin) return document.createTextNode("");
    a.href = u.pathname + u.hash;
    const title = document.createElement("strong");
    mark(title, data.meta.title ?? u.pathname, terms);
    const type = document.createElement("span");
    type.textContent = data.meta.kind || (u.pathname.startsWith("/projects/") ? "项目" : "文章");
    const sub = document.createElement("p");
    excerpt(sub, data, terms);
    a.append(type, title, sub);
    return a;
  }
  async function run(q: string, version: number) {
    try {
      const { results: matches } = await (await engine()).search(q);
      if (version !== generation) return;
      const query = fold(q).trim();
      const terms = query.split(/\s+/).filter(Boolean);
      const hits = await Promise.all(matches.map((m) => m.data()));
      const tiles = hits
        .map((hit) => ({ hit, score: rank(hit, terms, query) }))
        .filter((h) => h.score >= 0)
        .sort((a, b) => b.score - a.score)
        .map((h) => h.hit);
      if (version !== generation) return;
      results.replaceChildren(...tiles.map((t) => item(t, terms)));
      status.textContent = tiles.length
        ? "找到 " + tiles.length + " 条结果"
        : "没有匹配的内容，试试缩短关键词";
    } catch {
      if (version === generation) status.textContent = "暂时无法加载搜索索引，请稍后再试或浏览文章归档";
    }
  }
  function update() {
    const q = input.value.trim(),
      version = ++generation;
    clearTimeout(timer);
    if (!q) {
      menu();
      return;
    }
    suggestions.hidden = true;
    results.replaceChildren();
    status.textContent = "正在查找…";
    timer = window.setTimeout(() => run(q, version), 110);
  }
  input.addEventListener(
    "input",
    (e) => {
      if (!(e as InputEvent).isComposing) update();
    },
    opt,
  );
  input.addEventListener("compositionend", update, opt);
  button.addEventListener("click", open, opt);
  dialog.querySelector("[data-dismiss]")!.addEventListener("click", close, opt);
  dialog.addEventListener(
    "cancel",
    (e) => {
      e.preventDefault();
      close();
    },
    opt,
  );
  dialog.addEventListener(
    "click",
    (e) => {
      const t = e.target;
      if (t === dialog) close();
      if (t instanceof Element && t.matches(".suggestions button")) {
        input.value = t.textContent ?? "";
        input.focus();
        update();
      }
    },
    opt,
  );
  document.addEventListener(
    "keydown",
    (e) => {
      if (e.isComposing) return;
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        dialog.open ? close() : open();
        return;
      }
      if (!dialog.open) return;
      if (e.key === "Escape") {
        e.preventDefault();
        close();
        return;
      }
      const links = [...results.querySelectorAll("a")];
      if (!links.length) return;
      const pos = links.indexOf(document.activeElement as HTMLAnchorElement);
      if (e.key === "Enter" && e.target === input) {
        e.preventDefault();
        links[0].click();
      }
      if (e.key === "ArrowDown" || e.key === "ArrowUp") {
        e.preventDefault();
        const i = pos + (e.key === "ArrowDown" ? 1 : -1);
        if (i < 0 || i >= links.length) input.focus();
        else links[i].focus();
      }
    },
    opt,
  );
  unmount = () => {
    generation++;
    clearTimeout(timer);
    events.abort();
    if (dialog.open) dialog.close();
  };
}
document.addEventListener("astro:page-load", bind);
document.addEventListener("astro:before-swap", (event) => {
  if (event.newDocument !== document) unmount?.();
});
