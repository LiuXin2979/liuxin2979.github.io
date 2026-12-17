import { archiveSize } from "../lib/catalog";
class ArticleLibrary extends HTMLElement {
  cleanup?: AbortController;
  connectedCallback() {
    const form = this.querySelector("form")!;
    const labels = [...form.querySelectorAll("select")];
    const rows = [...this.querySelectorAll<HTMLElement>(".post-row")].map((el) => ({
      el,
      topic: el.dataset.topic,
      series: el.dataset.series,
      tags: JSON.parse(el.dataset.tags!) as string[],
    }));
    const nav = this.querySelector<HTMLElement>(".pagination")!;
    const summary = this.querySelector<HTMLElement>(".filter-summary")!;
    this.cleanup?.abort();
    this.cleanup = new AbortController();
    const { signal } = this.cleanup;
    form.hidden = false;
    function draw(animate = false) {
      const query = new URLSearchParams(location.search);
      const count = new Map<string, string>();
      for (const field of labels) {
        const raw = query.get(field.name) ?? "";
        field.value = [...field.options].some((o) => o.value === raw) ? raw : "";
        count.set(field.name, field.value);
      }
      const series = count.get("series"),
        category = count.get("topic"),
        tag = count.get("tag");
      const matches = rows.filter(
        (r) =>
          (!series || r.series === series) &&
          (!category || r.topic === category) &&
          (!tag || r.tags.includes(tag)),
      );
      const pages = Math.ceil(matches.length / archiveSize);
      const page = Math.min(Math.max(1, parseInt(query.get("page") ?? "", 10) || 1), pages || 1);
      const start = (page - 1) * archiveSize;
      const display = new Set(matches.slice(start, start + archiveSize));
      const refresh = () => {
        for (const r of rows) r.el.hidden = !display.has(r);
        summary.textContent = matches.length
          ? "共 " + matches.length + " 篇　·　第 " + page + " / " + pages + " 页"
          : "没有同时符合这些条件的文章，请调整筛选或重置";
        nav.replaceChildren();
        nav.hidden = pages <= 1;
        function add(n: number, text: string, aria: string) {
          const b = document.createElement("button");
          b.type = "button";
          b.textContent = text;
          b.setAttribute("aria-label", aria);
          if (n === page) b.setAttribute("aria-current", "page");
          b.disabled = n < 1 || n > pages;
          b.addEventListener("click", () => {
            if (n !== page) selectPage(n, true);
          });
          nav.append(b);
        }
        add(page - 1, "上一页", "上一页");
        for (let n = 1; n <= pages; n++) add(n, String(n), "第 " + n + " 页");
        add(page + 1, "下一页", "下一页");
      };
      if (
        animate &&
        document.startViewTransition &&
        !matchMedia("(prefers-reduced-motion: reduce)").matches
      ) {
        document.startViewTransition(refresh);
      } else refresh();
    }
    function selectPage(page: number, scroll = false) {
      const url = new URL(location.pathname, location.origin);
      for (const el of labels) if (el.value) url.searchParams.set(el.name, el.value);
      if (page > 1) url.searchParams.set("page", String(page));
      if (url.href !== location.href) history.pushState({ ...history.state }, "", url);
      if (scroll) {
        summary.focus({ preventScroll: true });
        form.scrollIntoView({ block: "start", behavior: "instant" });
      }
      draw(true);
    }
    form.addEventListener("change", () => selectPage(1), { signal });
    form.addEventListener(
      "reset",
      (e) => {
        e.preventDefault();
        labels.forEach((el) => (el.value = ""));
        selectPage(1);
      },
      { signal },
    );
    form.addEventListener(
      "submit",
      (e) => {
        e.preventDefault();
        selectPage(1);
      },
      { signal },
    );
    // All pages and filters use the same static HTML. Reuse the mounted archive
    // when traversing its history so a delayed fetch can't replace an open dialog.
    document.addEventListener(
      "astro:before-preparation",
      (event) => {
        if (
          event.navigationType === "traverse" &&
          event.from.pathname === "/posts/" &&
          event.to.pathname === "/posts/"
        ) {
          event.loader = async () => {
            event.newDocument = document;
          };
        }
      },
      { signal },
    );
    document.addEventListener(
      "astro:before-swap",
      (event) => {
        if (event.newDocument === document) event.swap = () => draw();
      },
      { signal },
    );
    document.addEventListener("astro:page-load", () => draw(), { signal });
    draw();
    this.setAttribute("data-ready", "");
  }
  disconnectedCallback() {
    this.cleanup?.abort();
  }
}
customElements.define("article-library", ArticleLibrary);
