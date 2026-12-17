const reduced = matchMedia("(prefers-reduced-motion: reduce)");
let obs: IntersectionObserver | undefined;
function mountMotion() {
  obs?.disconnect();
  if (reduced.matches || !("IntersectionObserver" in window)) return;
  obs = new IntersectionObserver(
    (records) => {
      for (const { target, isIntersecting } of records) {
        if (!isIntersecting) continue;
        target.classList.remove("waiting");
        target.classList.add("arriving");
        obs?.unobserve(target);
      }
    },
    { rootMargin: "0px 0px 50px" },
  );
  for (const el of document.querySelectorAll("[data-appear]")) {
    if (el.getBoundingClientRect().top > innerHeight && !location.hash && !el.closest("[hidden]")) {
      el.classList.add("waiting");
      obs.observe(el);
    }
  }
}
document.addEventListener("astro:page-load", mountMotion);
document.addEventListener("focusin", (event) => {
  if (event.target instanceof Element) event.target.closest(".waiting")?.classList.remove("waiting");
});
document.addEventListener("astro:before-preparation", () => {
  document.body.classList.remove("first-paint");
});
document.body.classList.add("first-paint");
