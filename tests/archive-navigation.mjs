import assert from "node:assert/strict";
import { chromium } from "playwright";

const site = new URL(process.env.BLOG_URL ?? "http://127.0.0.1:4321/");
const browser = await chromium.launch({ channel: process.env.BROWSER_CHANNEL });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    reducedMotion: "reduce",
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto(new URL("/posts/", site).href);
  await page.locator("article-library[data-ready]").waitFor();

  // Hold any redundant archive request until after the reader starts a search.
  let requests = 0;
  let release;
  const held = new Promise((resolve) => {
    release = resolve;
  });
  await page.route("**/posts/**", async (route) => {
    const request = route.request();
    if (request.resourceType() === "fetch" && new URL(request.url()).pathname === "/posts/") {
      requests++;
      await held;
    }
    await route.continue();
  });

  const current = page.locator(".pagination [aria-current=page]");
  await page.getByRole("button", { name: "下一页", exact: true }).click();
  await page.waitForURL("**/posts/?page=2");
  await current.filter({ hasText: /^2$/ }).waitFor();
  await page.goBack();
  await current.filter({ hasText: /^1$/ }).waitFor();
  await page.goForward();
  await current.filter({ hasText: /^2$/ }).waitFor();
  await page.locator("[data-search-open]").click();
  await page.locator("#query").fill("S7.Net");
  release();
  assert.equal(requests, 0, "History changes inside the archive must not fetch another document");
  await page.locator(".results a").first().waitFor();
  assert.ok(await page.locator("#search").isVisible());
  assert.equal(await page.locator("#query").inputValue(), "S7.Net");
  assert.equal(await current.innerText(), "2");
  await page.keyboard.press("Escape");
  await page.locator("#search").waitFor({ state: "hidden" });
  assert.ok(await page.locator("[data-search-open]").evaluate((el) => el === document.activeElement));
  assert.deepEqual(errors, []);
  console.log("Archive back/forward, search and focus restoration passed");
} finally {
  await browser.close();
}
