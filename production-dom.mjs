import { JSDOM } from "jsdom";
import { readFileSync, existsSync } from "node:fs";
import assert from "node:assert/strict";
import { pathToFileURL } from "node:url";
const route = process.argv[2],
  url = "https://navid72m.github.io/inference-atlas/";
const { window: w } = new JSDOM(
  readFileSync("dist/" + route + "/index.html", "utf8"),
  { url: url + route + "/", pretendToBeVisual: true },
);
w.scrollTo = () => {};
w.matchMedia = () => ({ matches: false });
w.HTMLElement.prototype.scrollIntoView = function () {};
w.HTMLDialogElement.prototype.close = function () {};
for (const key of [
  "window",
  "self",
  "document",
  "location",
  "history",
  "MutationObserver",
  "HTMLElement",
  "localStorage",
  "innerWidth",
  "innerHeight",
  "matchMedia",
  "Event",
  "MouseEvent",
  "requestAnimationFrame",
  "addEventListener",
  "removeEventListener",
]) {
  const item = w[key];
  globalThis[key] =
    typeof item === "function" && /^[a-z]/.test(key) ? item.bind(w) : item;
}
const d = w.document;
globalThis.fetch = async (address) => {
  assert.ok(address.startsWith(url));
  return new Response(readFileSync("dist/" + address.slice(url.length)));
};
const pending = [];
new w.MutationObserver((changes) =>
  changes.forEach((x) =>
    x.addedNodes.forEach((link) => {
      if (link.tagName === "LINK") {
        assert.ok(link.href.startsWith(url));
        const filename = "dist/" + link.href.slice(url.length);
        assert.ok(existsSync(filename), filename);
        pending.push(filename);
        if (link.rel === "stylesheet") {
          const style = d.createElement("style");
          style.textContent = readFileSync(filename, "utf8");
          d.head.appendChild(style);
          link.dispatchEvent(new w.Event("load"));
        }
      }
    }),
  ),
).observe(d.head, { childList: true });
await import(
  pathToFileURL(
    "dist/" + d.querySelector("script[type=module]").src.slice(url.length),
  )
);
await new Promise((r) => setTimeout(r, 1300));
assert.equal(w.location.hash, "#" + route);
assert.ok(
  d.querySelector(
    route.startsWith("learn/")
      ? ".assembly"
      : route === "lab/0"
        ? ".modelSvg"
        : route === "textbook" || route.startsWith("textbook/")
          ? ".chapterArticle, .bookMast"
          : "#stage5 .matrix",
  ),
);
if (route === "textbook/01-language-model") {
  d.querySelector(".chapterLevels button:nth-of-type(2)").click();
  await new Promise((r) => setTimeout(r, 30));
  assert.ok(d.querySelector("#technical"), "technical explanation level opens detail");
  d.querySelector(".bookExercise > button:not(.secondary)").click();
  await new Promise((r) => setTimeout(r, 30));
  assert.ok(d.querySelector('.bookExercise [role="status"]'), "exercise gives feedback");
  d.querySelector('button[aria-label="Bookmark chapter"]')?.click();
  d.querySelector("#summary button").click();
  assert.equal(w.localStorage.getItem("inference-atlas:textbook:done/01-language-model"), "1");
}
if (route === "textbook") {
  const input = d.querySelector('input[aria-label="Search textbook chapter titles and topics"]');
  const setValue = Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set;
  setValue.call(input, "geometric uncertainty");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await new Promise((r) => setTimeout(r, 200));
  assert.ok([...d.querySelectorAll(".chapterCard h4")].some((node) => node.textContent.includes("What is a language model?")), "text search finds chapter prose");
  setValue.call(input, "");
  input.dispatchEvent(new w.Event("input", { bubbles: true }));
  await new Promise((r) => setTimeout(r, 30));
  d.querySelector('a[href="#textbook/glossary"]')?.click();
  await new Promise((r) => setTimeout(r, 80));
  assert.ok(d.querySelector(".termGrid"), "technical glossary route opens");
  const termSearch = d.querySelector('input[aria-label="Search technical glossary"]');
  setValue.call(termSearch, "page faults");
  termSearch.dispatchEvent(new w.Event("input", { bubbles: true }));
  assert.ok(d.querySelector(".termGrid h2"), "glossary search filters terms");
}
console.log(
  route,
  "verified in jsdom, native ESM + shimmed CSS loads",
  pending,
);
w.close();
