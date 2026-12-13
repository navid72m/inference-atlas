import { JSDOM, VirtualConsole } from "jsdom";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const html = readFileSync("Inference-Atlas.html", "utf8");
let saved = {},
  errors = [];
const vc = new VirtualConsole()
  .on("jsdomError", (err) => errors.push(err.message))
  .on("error", (err) => errors.push(err));
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
async function start(path) {
  const { window: w } = new JSDOM(html, {
    url: "https://atlas.local/#learn/" + path,
    pretendToBeVisual: true,
    runScripts: "dangerously",
    virtualConsole: vc,
    beforeParse(w) {
      w.matchMedia = () => ({ matches: true });
      w.innerWidth = 390;
      w.HTMLDialogElement.prototype.close = () => {};
      w.HTMLElement.prototype.scrollIntoView = () => {};
      w.TextEncoder = TextEncoder;
      w.scrollTo = () => {};
      Object.assign(w.localStorage, saved);
    },
  });
  await wait(900);
  return w;
}
const w = await start(10);
const q = (s) => w.document.querySelector(s);
assert.ok(q("body.paused .lessonStage"));
assert.ok(!q("aside"));
q(".courseTop button").click();
await wait(80);
assert.ok(q("aside"));
q(".lessonControls select").value = "2";
q(".lessonControls select").dispatchEvent(
  new w.Event("change", { bubbles: true }),
);
await wait(80);
q('[aria-label="Auto play"]').click();
await wait(3100);
q('[aria-label="Pause"]').click();
await wait(80);
assert.ok(q('[aria-label="Step 2"][aria-current]'));
q('[aria-label="Bookmark lesson"]').click();
await wait(80);
saved = Object.fromEntries(
  Object.keys(w.localStorage).map((k) => [k, w.localStorage.getItem(k)]),
);
w.close();
const next = await start(10);
assert.ok(next.document.querySelector('[aria-label="Step 2"][aria-current]'));
assert.ok(
  next.document.querySelector(
    '[aria-label="Bookmark lesson"][aria-pressed=true]',
  ),
);
next.location.hash = "learn/18";
await wait(700);
assert.ok(next.document.querySelector(".modelSvg"));
assert.equal(next.document.querySelectorAll("canvas").length, 0);
next.location.hash = "home";
await wait(500);
assert.ok(!next.document.querySelector(".modelSvg"));
assert.deepEqual(errors, []);
next.close();
console.log(
  "reduced motion preference, collapsed outline at 390, 2x timed playback, cross-document storage restore and SVG unmount passed",
);
