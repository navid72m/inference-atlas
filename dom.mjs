import { JSDOM, VirtualConsole } from "jsdom";
import { readFileSync, writeFileSync } from "node:fs";
import assert from "node:assert/strict";
import axe from "axe-core";
const errors = [];
const vc = new VirtualConsole();
vc.on("jsdomError", (e) => errors.push(e.message)).on("error", (e) =>
  errors.push(String(e)),
);
const { window: w } = new JSDOM(readFileSync("Inference-Atlas.html", "utf8"), {
  url: "https://atlas.local/",
  pretendToBeVisual: true,
  runScripts: "dangerously",
  virtualConsole: vc,
  beforeParse(w) {
    w.innerWidth = 1440;
    w.IntersectionObserver = class {
      observe() {}
      disconnect() {}
    };
    w.matchMedia = () => ({ matches: false });
    w.scrollTo = () => {};
    w.HTMLElement.prototype.scrollIntoView = () => {};
    w.HTMLDialogElement.prototype.showModal = function () {
      this.open = true;
    };
    w.HTMLDialogElement.prototype.close = function () {
      this.open = false;
    };
    w.TextEncoder = TextEncoder;
  },
});
const d = w.document,
  wait = (t = 45) => new Promise((r) => setTimeout(r, t)),
  q = (x) => d.querySelector(x);
const click = async (x) => {
  assert.ok(x);
  if (x.click) x.click();
  else x.dispatchEvent(new w.MouseEvent("click", { bubbles: true }));
  await wait();
};
const go = async (hash) => {
  w.location.hash = hash;
  await wait(520);
  assert.ok(
    q("main") && !q("main").textContent.includes("couldn’t load"),
    errors.join(" "),
  );
  console.log(hash, q("main h1,main h2")?.textContent);
};
await wait(350);
assert.ok(q(".hero"), errors.join(" "));
w.eval(axe.source);
async function scan() {
  const results = await w.axe.run(d, {
    runOnly: {
      type: "rule",
      values: [
        "button-name",
        "link-name",
        "label",
        "select-name",
        "image-alt",
        "html-has-lang",
        "document-title",
        "aria-valid-attr-value",
        "aria-roles",
        "duplicate-id-aria",
        "nested-interactive",
      ],
    },
  });
  for (const v of results.violations)
    errors.push(v.id + " " + v.nodes[0].html.slice(0, 100));
}
if (process.env.PRINT)
  writeFileSync(
    "dist/atlas-home.html",
    d.documentElement.outerHTML.replace(/<script>[\s\S]*?<\/script>/g, ""),
  );
await scan();
await click(q('[aria-label="Next chapters"]'));
assert.equal(q(".rail h3").textContent, "Tokenization");
await click(q('[aria-label="Search ⌘ K"]'));
assert.equal(d.activeElement.type, "search");
await click(q('[aria-label="Close"]'));
const header = q("header");
const linkNames = () =>
  [...d.querySelectorAll("header nav a")].map((x) => x.textContent);
const names = linkNames();
await click(q('header nav a[href="#labs"]'));
assert.equal(w.location.hash, "#labs");
assert.ok(q(".directory"));
assert.ok(!q("dialog[open]"));
await click(q('[aria-label="Choose a laboratory"]'));
assert.equal(d.querySelectorAll("dialog[open] .results a").length, 9);
await click(q('[aria-label="Close"]'));
await click(q('[aria-label="Menu"]'));
assert.deepEqual(
  [...d.querySelectorAll("dialog[open] .results a")].map((x) => x.textContent),
  names,
);
await click(q('dialog[open] .results a[href="#journey/1"]'));
await wait(520);
assert.equal(w.location.hash, "#journey/1");
assert.equal(header, q("header"));
assert.deepEqual(linkNames(), names);
assert.equal(q("header nav a[aria-current]").textContent, "Journey");
assert.ok(!q("dialog[open]"));
assert.equal(d.querySelectorAll(".scene").length, 11);
await scan();
await click(q('[aria-label="Bookmark chapter"]'));
assert.equal(w.localStorage["inference-atlas:saved"], "journey/1");
d.body.dispatchEvent(
  new w.KeyboardEvent("keydown", { bubbles: true, key: "ArrowRight" }),
);
await wait();
assert.equal(w.location.hash, "#journey/2");
await click(
  [...d.querySelectorAll("#stage1 button")].find((x) => x.textContent === "🌊"),
);
assert.equal(q(".prompt").value, "🌊");
await click(q('#stage10 [aria-label="Next step"]'));
for (let i = 1; i <= 11; i++) {
  w.location.hash = "journey/" + i;
  await wait(130);
  assert.equal(w.location.hash, "#journey/" + i);
  assert.equal(w.localStorage["inference-atlas:progress"], String(i));
  assert.ok(d.title.startsWith(q("#stage" + (i - 1) + " h1").textContent));
}

for (let i = 0; i < 9; i++) {
  await go("lab/" + i);
  await scan();
  const slider = q('.page input[type="range"]');
  assert.ok(slider);
  const before = q(".page").textContent;
  const setValue = Object.getOwnPropertyDescriptor(
    w.HTMLInputElement.prototype,
    "value",
  ).set;
  setValue.call(slider, slider.min === slider.value ? slider.max : slider.min);
  slider.dispatchEvent(new w.Event("input", { bubbles: true }));
  await wait(150);
  assert.notEqual(q(".page").textContent, before);

  await click(
    [...d.querySelectorAll(".page button")].find(
      (b) => b.textContent.trim() === "Reset",
    ),
  );
}
for (const hash of ["engine", "cases", "glossary", "labs"]) {
  await go(hash);
  await scan();
}
const button = (selector, value) =>
  [...d.querySelectorAll(selector + " button")].find(
    (b) => b.textContent.trim() === value,
  );
await go("lab/0");
const fire = async (label) =>
  click(q('.explorer [aria-label="' + label + '"]'));
await fire("Rotate right");
assert.match(q(".camtools").textContent, /47°/);
await fire("Zoom in");
assert.match(q(".camtools").textContent, /120%/);
await click(button(".camtools", "Reset view"));
await fire("Simplify geometry");
await fire("Presentation mode");
assert.ok(q(".theatre"));
await fire("Presentation mode");
await fire("Open Block 02");
assert.ok(q(".blockMap"));
await fire("Query step 2");
assert.match(q(".inspector").textContent, /Query/);
assert.equal(q(".timelineDesk select").value, "25");
await click(button(".breadcrumbs", "Tensor"));
await click(button(".inside", "Weights"));
const weight = q(".inside input[type=range]");
const old = q(".spark").innerHTML;
Object.getOwnPropertyDescriptor(w.HTMLInputElement.prototype, "value").set.call(
  weight,
  1.6,
);
weight.dispatchEvent(new w.Event("input", { bubbles: true }));
await wait(180);
assert.notEqual(q(".spark").innerHTML, old);
await click(button(".breadcrumbs", "Memory"));
await click(button(".inside", "Transpose"));
assert.equal(d.querySelectorAll(".bits button").length, 32);
await click(button(".breadcrumbs", "Hardware"));
await click(button(".inside", "Apple Silicon"));
assert.ok(button(".inside", "Unified RAM"));
await click(button(".breadcrumbs", "Model"));
await click(q('.timelineDesk [aria-label="Next step"]'));
assert.equal(q(".timelineDesk select").value, "26");
await click(button(".exploreBar", "Compare models"));
await wait(450);
assert.equal(d.querySelectorAll(".configSheet").length, 2);
await click(button(".configSheet", "MQA"));
await click(button(".exploreBar", "Tensor lab"));
await wait(450);
assert.match(q(".explorer").textContent, /Pair 0/);
await click(button(".explorer", "Matmul"));
await click(button(".exploreBar", "Expert routing"));
await wait(200);
assert.ok(q(".routing"));
await go("journey/6");
await click(q(".traceOpen"));
await wait(450);
assert.ok(q(".liveTrace .modelSvg"));
assert.match(q(".liveTrace .inspector").textContent, /Softmax/);
await click(q(".closeTrace"));

await go("home");
await click(q(".actions .primary"));
await wait(490);
assert.equal(w.location.hash, "#learn/1");
const fireLesson = async (label) =>
  click(q('.learn [aria-label="' + label + '"]'));
await click(button(".demo", "mat"));
assert.match(q(".sentence").textContent, /mat/);
await fireLesson("Bookmark lesson");
await fireLesson("Full screen");
assert.ok(q(".immersive"));
d.body.dispatchEvent(
  new w.KeyboardEvent("keydown", { bubbles: true, key: "Escape" }),
);
await wait();
assert.ok(!q(".immersive"));
await fireLesson("Replay");
await fireLesson("Pause");
d.body.dispatchEvent(
  new w.KeyboardEvent("keydown", { bubbles: true, key: "ArrowRight" }),
);
await wait();
assert.ok(q('[aria-label="Step 2"][aria-current]'));
await click(button(".lessonTools", "Mathematics"));
await click(q("#check .tabs button:last-child"));
assert.match(q("#check p").textContent, /Try again/);
await click(q("#check .tabs button:first-child"));
assert.match(q("#check p").textContent, /Exactly/);
await go("learn/2");
await click(button("#check", "Complete lesson"));
assert.ok(q('.learnMap a[href="#learn/2"]'));
await go("home");
assert.equal(q(".actions .primary").hash, "#learn/2");
await go("learn/1");
assert.ok(q('[aria-label="Step 2"][aria-current]'));
assert.equal(
  q('[aria-label="Bookmark lesson"]').getAttribute("aria-pressed"),
  "true",
);
assert.ok(q(".extraNote"));
await click(button(".lessonTools", "Intuition"));
for (let n = 1; n <= 23; n++) {
  if (n > 1) await go("learn/" + n);
  if (n === 17) {
    await click(button(".choosePart", "Normalize"));
    assert.match(q(".demo").textContent, /Try again/);
    for (const name of [
      "Input",
      "Normalize",
      "Self-attention",
      "Add back",
      "Normalize",
      "Feed-forward",
      "Add back",
    ])
      await click(button(".choosePart", name));
    await click(button(".demo", "Run block"));
    for (let j = 1; j < 7; j++) await click(button(".demo", "Next operation"));
    assert.match(q(".demo code").textContent, /Bypass/);
  } else {
    const total = d.querySelectorAll(".stepLine button").length;
    for (let k = 1; k <= total; k++) {
      await fireLesson("Step " + k);
      assert.ok(q(".demo")?.textContent.length, errors.join(" "));
    }
  }
  if (n === 10) assert.match(q(".demo").textContent, /softmax/);
  if (n === 18) assert.ok(q(".modelSvg"));
  if (n === 22) {
    await click(button(".demo", "Recompute"));
    assert.match(q(".demo").textContent, /7 new rows/);
  }
  if (n !== 2) await click(button("#check", "Complete lesson"));
  await scan();
}
assert.equal(d.querySelectorAll(".learnMap .built").length, 12);
await click(button(".learn aside", "Reset learning progress"));
await click(
  button(".learn aside", "Erase course progress and lesson bookmarks"),
);
await wait(450);
assert.equal(w.location.hash, "#learn/1");
assert.equal(d.querySelectorAll(".learnMap .built").length, 0);
assert.ok(!w.localStorage["inference-atlas:saved"].includes("learn/"));
await go("home");
await go("home");
await click(q('header nav a[href="#textbook"]'));
assert.equal(w.location.hash, "#textbook");
for (let i = 0; i < 20 && !q(".bookMast"); i++) await wait(50);
assert.ok(q(".bookMast"));
assert.equal(q('header nav a[aria-current="location"]').textContent, "Textbook");
assert.deepEqual(
  [...d.querySelectorAll(".volumeTabs a")].map((a) => a.getAttribute("href")),
  [
    "#textbook/01-language-model",
    "#textbook/19-inference-engine",
    "#textbook/48-llama-architecture",
  ],
);
await scan();
await click(q('.volumeTabs a[href="#textbook/19-inference-engine"]'));
assert.equal(w.location.hash, "#textbook/19-inference-engine");
for (let i = 0; i < 20 && !q(".plannedChapter"); i++) await wait(50);
assert.ok(q(".plannedChapter"));
await click(q('header nav a[href="#textbook"]'));
for (let i = 0; i < 20 && !q(".bookMast"); i++) await wait(50);
await click(q('.chapterCard[href="#textbook/01-language-model"]'));
assert.equal(w.location.hash, "#textbook/01-language-model");
assert.ok(q(".chapterArticle"));
assert.equal(d.title, "What is a language model? · Inference Atlas");
await click(q('.chapterLevels button:nth-of-type(2)'));
assert.ok(q("#technical"));
await click(q(".bookExercise > button:not(.secondary)"));
assert.ok(q('.bookExercise [role="status"]'));
await click(q("#summary button"));
assert.equal(w.localStorage["inference-atlas:textbook:done/01-language-model"], "1");
await scan();
await go("textbook/glossary");
assert.ok(q(".termGrid"));
assert.equal(q(".termGrid").children.length, 42);
await scan();
await go("home");
console.log("DOM errors", errors.slice(0, 8));
assert.equal(errors.length, 0);
w.close();
