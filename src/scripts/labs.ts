type State = "normal" | "lag" | "lost" | "recover";
const phases: Record<State, string[]> = {
  normal: ["序号 42 · 23.5 °C", "质量良好 · 传输 18 ms"],
  lag: ["序号 41 · 23.1 °C", "旧快照 · 延迟 2400 ms"],
  lost: ["序号 41 · 数据无效", "链路中断 · 等待新快照"],
  recover: ["序号 43 · 23.8 °C", "通信恢复 · 已复核序号"],
};
const fmt = (n: number) => String(Math.round(n * 1000) / 1000);
class ControlsLab extends HTMLElement {
  connectedCallback() {
    const tabs = this.querySelectorAll<HTMLButtonElement>(".lab-tabs button");
    const panels = this.querySelectorAll<HTMLElement>(".experiment");
    function activate(choice: number) {
      panels.forEach((p, i) => {
        p.hidden = i !== choice;
        tabs[i].setAttribute("aria-pressed", String(i === choice));
      });
    }
    tabs.forEach(
      (tab, i) =>
        (tab.onclick = (event) => {
          if (tab.getAttribute("aria-pressed") === "true") return;
          if (
            event.isTrusted &&
            document.startViewTransition &&
            !matchMedia("(prefers-reduced-motion: reduce)").matches
          ) {
            const content = this.querySelector<HTMLElement>(".lab-body")!;
            content.style.viewTransitionName = "lab-demo";
            const change = document.startViewTransition(() => activate(i));
            change.finished.finally(() => content.style.removeProperty("view-transition-name"));
          } else activate(i);
        }),
    );
    const states = this.querySelectorAll<HTMLButtonElement>("[data-state-choice]");
    const nodes = this.querySelectorAll<HTMLButtonElement>("[data-node]");
    const notes = this.querySelectorAll<HTMLElement>(".node-explain");
    states.forEach(
      (btn) =>
        (btn.onclick = () => {
          const state = btn.dataset.stateChoice as State;
          states.forEach((el) => el.setAttribute("aria-pressed", String(el === btn)));
          panels[0].dataset.state = state;
          const [reading, status] = phases[state];
          this.querySelector("#sample")!.textContent = reading;
          this.querySelector("#quality")!.textContent = status;
        }),
    );
    nodes.forEach(
      (node, idx) =>
        (node.onclick = () => {
          nodes.forEach((el, i) => {
            el.setAttribute("aria-pressed", String(i === idx));
            notes[i].hidden = i !== idx;
          });
        }),
    );
    const input = this.querySelector<HTMLInputElement>("#degree")!;
    const cursor = this.querySelector("#cursor")!;
    const [outDot, inDot, diffDot] = cursor.querySelectorAll("circle");
    const show = (key: string, value: string) => {
      this.querySelector("#" + key)!.textContent = value;
    };
    input.oninput = () => {
      const x = input.valueAsNumber;
      const r = (x - 20) / 20,
        out = 100 + 40 * r,
        back = 116 + 32 * r,
        diff = Math.abs(out - back);
      show("angle", x + "°");
      show("ratio", `比例 (${x} − 20) / 20 = ${fmt(r)}`);
      show("out", `去程 100 + 40 × ${fmt(r)} = ${fmt(out)}`);
      show("in", `回程 116 + 32 × ${fmt(r)} = ${fmt(back)}`);
      show("diff", `位置差 |${fmt(out)} − ${fmt(back)}| = ${fmt(diff)}`);
      input.setAttribute("aria-valuetext", x + " 度");
      cursor.setAttribute("transform", "translate(" + (47 + r * 432) + " 0)");
      outDot.setAttribute("cy", fmt(180 - 2.5 * (out - 100)));
      inDot.setAttribute("cy", fmt(180 - 2.5 * (back - 100)));
      diffDot.setAttribute("cy", fmt(226 - diff * 2));
    };
  }
}
customElements.define("controls-lab", ControlsLab);

// During a ClientRouter swap the element connects before the URL changes.
function syncDemo() {
  if (location.hash !== "#gear-demo") return;
  const lab = document.querySelector("controls-lab");
  lab?.querySelector<HTMLButtonElement>("[aria-controls=gear-lab]")?.click();
  lab?.scrollIntoView({ behavior: "instant", block: "start" });
}
document.addEventListener("astro:page-load", syncDemo);
window.addEventListener("hashchange", syncDemo);
