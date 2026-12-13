import { chromium, webkit, firefox } from "playwright";
import { pathToFileURL } from "node:url";
import { mkdirSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import axe from "axe-core";
mkdirSync("shots", { recursive: true });
const report = [];
for (const engine of [chromium, firefox, webkit]) {
  const name = engine.name();
  let browser;
  const errors = [];
  try {
    browser = await engine.launch(
      name === "chromium" && process.env.CHROME ? { channel: "chrome" } : {},
    );
    const page = await browser.newPage({ reducedMotion: "no-preference" });
    page.setDefaultTimeout(6000);
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    const base = process.env.URL || pathToFileURL("Inference-Atlas.html").href;
    page.on("response", (res) => {
      if (res.status() >= 400) errors.push([res.status(), res.url()]);
    });
    page.on("requestfailed", (req) =>
      errors.push([req.url(), req.failure()?.errorText]),
    );
    await page.goto(base);
    await page.waitForSelector(".hero");
    if (process.env.URL) {
      assert.equal(
        await page.locator('link[rel="canonical"]').getAttribute("href"),
        base,
      );
      assert.equal(
        await page.locator('meta[property="og:image"]').getAttribute("content"),
        base + "social.png",
      );
      await page.goto(base + "journey/6/");
      await page.waitForSelector("#stage5 .matrix");
      await page.reload();
      await page.waitForSelector("#stage5 .matrix");
      await page.waitForFunction(
        () => localStorage.getItem("inference-atlas:progress") === "6",
      );
      await page.locator('[aria-label="Bookmark chapter"]').click();
      await page.reload();
      await page.waitForSelector(
        '[aria-label="Bookmark chapter"][aria-pressed="true"]',
      );
      await page.goto(base);
      await page.waitForSelector(".hero");
      await page.evaluate(() => document.fonts.ready);
    }
    // Pages may redirect to the account domain. Preserve the document for hash navigation.
    const app = page.url().split("#")[0];
    console.log(name, "resolved site", app);
    if (process.env.URL) {
      await page.goto(base + "learn/1/");
      await page.waitForSelector(".lessonStage");
      await page.locator(".demo .tabs button").first().click();
      await page.locator(".lessonBars").waitFor();
      await page.reload();
      await page.waitForSelector('[aria-label="Step 2"][aria-current]');
      await page.goto(app);
      await page.waitForSelector(".hero");
    }
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.locator('header nav a[href="#journey/1"]').click();
    await page.locator(".strip").waitFor();
    await page.goto(app + "#journey/6");
    await page.waitForSelector("#stage5 .matrix");
    await page.waitForFunction(
      () =>
        Math.abs(
          document.querySelector("#stage5").getBoundingClientRect().top -
            document.querySelector(".strip").getBoundingClientRect().bottom,
        ) < 2,
    );
    assert.equal((await page.locator("header").boundingBox()).y, 0);
    await page.locator('header nav a[href="#labs"]').click();
    await page.locator(".directory").waitFor();
    assert.equal(await page.locator("dialog[open]").count(), 0);
    await page.locator('header nav a[href="#journey/1"]').click();
    await page.locator(".strip").waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole("button", { name: "Menu", exact: true }).click();
    assert.equal(await page.locator("dialog[open] .results a").count(), 7);
    await page.locator('dialog[open] a[href="#labs"]').click();
    await page.locator(".directory").waitFor();
    for (const width of [390, 768, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      if (width <= 1100)
        await page.getByRole("button", { name: "Menu", exact: true }).click();
      const menu = width <= 1100 ? "dialog[open]" : ".siteHeader nav";
      await page.locator(menu + ' a[href="#textbook"]').click();
      await page.locator(".bookMast").waitFor();
      await page.evaluate(() => document.fonts.ready);
      assert.equal(await page.locator("dialog[open]").count(), 0);
      const layout = await page.locator(".bookMast").evaluate((mast) => ({
        position: getComputedStyle(mast).position,
        bottom: Math.max(...Array.from(mast.children, el => el.getBoundingClientRect().bottom)),
        actions: document.querySelector(".bookActions").getBoundingClientRect().top,
      }));
      assert.equal(layout.position, "static");
      assert.ok(layout.bottom <= layout.actions, "Textbook introduction overlaps controls at " + width);
      await page.locator(".siteHeader .brand").click();
      await page.locator(".hero").waitFor();
    }
    for (const width of [1440, 390, 768, 1024, 1280, 1920]) {
      await page.setViewportSize({ width, height: width === 390 ? 844 : 960 });
      for (const path of [
        "home",
        ...Array.from({ length: 23 }, (_, i) => "learn/" + (i + 1)),
        "labs",
        ...Array.from({ length: 11 }, (_, i) => "journey/" + (i + 1)),
        ...Array.from({ length: 9 }, (_, i) => "lab/" + i),
        "cases",
        "engine",
        "glossary",
      ]) {
        await page.goto(app + "#" + path);
        await page.waitForSelector(
          path.startsWith("learn/")
            ? ".lessonStage"
            : path.startsWith("journey")
              ? "#stage" + (Number(path.split("/")[1]) - 1)
              : path.startsWith("lab/")
                ? ".page .tabs"
                : path === "home"
                  ? ".hero"
                  : path === "labs"
                    ? ".directory"
                    : ".page h1",
        );
        await page.waitForTimeout(220);
        const overflow = await page.evaluate(
          () => document.documentElement.scrollWidth - innerWidth,
        );
        if (overflow > 1) errors.push([path, width, "overflow", overflow]);
        if ([1440, 390, 768].includes(width))
          await page.screenshot({
            path:
              "shots/" +
              name +
              "-" +
              path.replace("/", "-") +
              "-" +
              width +
              ".png",
            animations: "disabled",
          });
        if (
          width === 1440 &&
          (!path.startsWith("journey") || path === "journey/1")
        ) {
          if (!(await page.evaluate(() => typeof window.axe?.run === "function")))
            await page.addScriptTag({ content: axe.source });
          const violations = await page.evaluate(async () =>
            (await window.axe.run()).violations.map((x) => [
              x.id,
              x.nodes[0].target,
            ]),
          );
          if (violations.length) errors.push([path, violations]);
        }
      }
    }
    await page.goto(app + "#home");
    await page.getByRole("button", { name: "Search ⌘ K", exact: true }).click();
    await page.keyboard.press("Escape");
    await page.locator(".rail a").first().click();
    await page.locator("#stage0").waitFor();
    await page.evaluate(() => document.activeElement.blur());
    await page.keyboard.press("ArrowRight");
    await page.waitForURL("**#journey/2");
    await page.locator("#stage1 input.prompt").fill("The sky is");
    await page
      .locator("#stage1")
      .getByText("🌊", { exact: true })
      .first()
      .click();
    assert.equal(await page.locator("#stage0 input.prompt").inputValue(), "🌊");
    await page.locator('#stage10 [aria-label="Next step"]').click();
    await page.goto(app + "#home");
    await page.locator(".hero").waitFor();
    if (process.env.URL) {
      await page.emulateMedia({ reducedMotion: "reduce" });
      await page.reload();
      await page.waitForSelector("body.paused .hero");
      await page.emulateMedia({ reducedMotion: "no-preference" });
      await page.reload();
      await page.waitForSelector(".hero");
    }
    await page.goto(app + "#lab/0");
    await page.waitForSelector(".modelSvg");
    await page
      .getByRole("button", { name: "Open Block 02", exact: true })
      .click();
    await page.getByRole("button", { name: "Query step 2" }).click();
    assert.equal(
      await page
        .locator('.timelineDesk select[aria-label="Select operation"]')
        .inputValue(),
      "25",
    );
    await page
      .locator(".breadcrumbs")
      .getByText("Tensor", { exact: true })
      .click();
    await page.locator(".inside").getByText("Weights", { exact: true }).click();
    await page
      .locator(".breadcrumbs")
      .getByText("Memory", { exact: true })
      .click();
    await page.locator(".bits").waitFor();
    await page
      .locator(".breadcrumbs")
      .getByText("Hardware", { exact: true })
      .click();
    await page
      .locator(".inside")
      .getByText("Apple Silicon", { exact: true })
      .click();
    await page
      .locator(".inside button")
      .filter({ hasText: "Unified RAM" })
      .waitFor();
    await page.goto(app + "#home");
    await page.locator(".hero").waitFor();
    const intervals = await page.evaluate(async () => {
      const t = [];
      for (let i = 0; i < 121; i++)
        t.push(await new Promise(requestAnimationFrame));
      return t
        .slice(1)
        .map((x, i) => x - t[i])
        .sort((a, b) => a - b);
    });
    report.push({
      name,
      version: browser.version(),
      medianFrameMs: intervals[60],
      p95FrameMs: intervals[114],
      errors,
    });
  } catch (e) {
    errors.push(e.message.slice(0, 180));
    report.push({ name, errors });
  } finally {
    await browser?.close();
  }
  if (errors.length) process.exitCode = 1;
}
writeFileSync("browser-results.json", JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
