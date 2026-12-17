let clean: AbortController | undefined;
function initReading() {
  clean?.abort();
  const entry = document.querySelector<HTMLElement>(".entry");
  if (!entry) return;
  clean = new AbortController();
  const { signal } = clean;
  const body = entry.querySelector<HTMLElement>(".prose")!;
  const progress = document.getElementById("progress")!;
  const toc = entry.querySelector<HTMLElement>(".toc");
  const toggle = toc?.querySelector("button");
  const anchors = Array.from(entry.querySelectorAll<HTMLAnchorElement>("#on-page a"));
  const sections = anchors.map((a) => document.getElementById(decodeURIComponent(a.hash.slice(1)))!);
  function collapse() {
    toggle?.setAttribute("aria-expanded", "false");
  }
  toggle?.addEventListener(
    "click",
    () => {
      toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true"));
    },
    { signal },
  );
  anchors.forEach((a, i) => {
    a.addEventListener(
      "click",
      async (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        const target = sections[i];
        if (!target) return;
        if (toggle?.getAttribute("aria-expanded") === "true") {
          // Finish folding the mobile table of contents before measuring the heading.
          event.preventDefault();
          collapse();
          await Promise.allSettled(toc!.getAnimations({ subtree: true }).map((a) => a.finished));
          if (signal.aborted) return;
          if (location.hash !== a.hash) location.hash = a.hash;
          else target.scrollIntoView({ block: "start" });
        }
        target.focus({ preventScroll: true });
      },
      { signal },
    );
  });
  const icon = document.querySelector<HTMLTemplateElement>("#link-tool")!;
  for (const section of sections) {
    if (!section || section.querySelector(".heading-link")) continue;
    const a = document.createElement("a");
    a.className = "heading-link";
    a.href = "#" + section.id;
    a.setAttribute("aria-label", "定位到" + section.textContent);
    a.append(icon.content.cloneNode(true));
    section.tabIndex = -1;
    section.append(a);
  }
  let frame = 0,
    selected = -1;
  const update = () => {
    frame = 0;
    const y = document.querySelector(".site-header")!.getBoundingClientRect().bottom + 28;
    const bounds = body.getBoundingClientRect();
    const ratio = (y - bounds.top) / Math.max(1, bounds.height - innerHeight + y);
    const end = Math.ceil(scrollY + innerHeight) >= document.documentElement.scrollHeight - 1;
    progress.style.transform = "scaleX(" + (end ? 1 : Math.max(0, Math.min(1, ratio))) + ")";
    let i = 0;
    sections.forEach((section, k) => {
      if (section && section.getBoundingClientRect().top <= y) i = k;
    });
    if (end) i = sections.length - 1;
    if (i !== selected) {
      anchors[selected]?.removeAttribute("aria-current");
      anchors[i]?.setAttribute("aria-current", "location");
      selected = i;
    }
  };
  const queue = () => {
    if (!frame) frame = requestAnimationFrame(update);
  };
  window.addEventListener("scroll", queue, { passive: true, signal });
  window.addEventListener("resize", queue, { signal });
  signal.addEventListener("abort", () => cancelAnimationFrame(frame));
  const hint = entry.querySelector<HTMLButtonElement>(".share-link")!;
  const copy = async (btn: HTMLButtonElement, value: string) => {
    const label = btn.querySelector("span")!;
    const fallback = btn === hint ? "复制链接" : "复制代码";
    btn.disabled = true;
    try {
      await navigator.clipboard.writeText(value);
      btn.classList.add("copied");
      label.textContent = "已复制";
    } catch {
      label.textContent = "复制失败，请手动选择";
    }
    setTimeout(() => {
      btn.disabled = false;
      btn.classList.remove("copied");
      label.textContent = fallback;
    }, 1550);
  };
  hint.addEventListener("click", () => copy(hint, location.origin + location.pathname + location.hash), {
    signal,
  });
  const template = document.querySelector<HTMLTemplateElement>("#copy-tool")!;
  for (const pre of body.querySelectorAll("pre")) {
    if (pre.parentElement?.classList.contains("codebox")) continue;
    const box = document.createElement("div");
    box.className = "codebox";
    pre.before(box);
    box.append(template.content.cloneNode(true), pre);
    const code = pre.querySelector("code")!;
    const lang = pre.dataset.language || code.dataset.language || "text";
    box.querySelector(".lang")!.textContent = lang === "csharp" ? "C#" : lang.toUpperCase();
    const button = box.querySelector("button")!;
    button.addEventListener("click", () => copy(button, code.textContent ?? ""), { signal });
    button.querySelector("span")!.setAttribute("aria-live", "polite");
    pre.tabIndex = 0;
  }
  hint.querySelector("span")!.setAttribute("aria-live", "polite");
  for (const [i, table] of body.querySelectorAll("table").entries()) {
    if (table.parentElement?.classList.contains("table-scroll")) continue;
    const box = document.createElement("div");
    box.className = "table-scroll";
    box.tabIndex = 0;
    box.setAttribute("role", "region");
    box.setAttribute(
      "aria-label",
      "表 " + (i + 1) + " · " + (table.querySelector("th")?.textContent || "数据") + "，可水平滚动",
    );
    table.before(box);
    box.append(table);
  }
  // Code headers and table wrappers change the height above deep links.
  const anchor = anchors.find((a) => a.hash === location.hash);
  if (anchor) {
    const heading = sections[anchors.indexOf(anchor)];
    if (heading)
      requestAnimationFrame(() => {
        if (!signal.aborted) heading.scrollIntoView({ block: "start", behavior: "instant" });
      });
  }
  queue();
}
document.addEventListener("astro:page-load", initReading);
document.addEventListener("astro:before-swap", () => clean?.abort());
