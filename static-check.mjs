import { JSDOM } from "jsdom";
import { readFileSync, existsSync, readdirSync } from "node:fs";
import assert from "node:assert/strict";
import { base, metadata, pages } from "./src/pages.ts";
import { chapterCatalog } from "./src/textbook/catalog.ts";
for (const chapter of chapterCatalog)
  pages["textbook/" + chapter.id] = {
    title: chapter.title,
    description: chapter.objectives.join(" "),
  };
const read = (path) => readFileSync(path, "utf8");
const sitemap = read("dist/sitemap.xml");
const resources = new Set();
for (const id of Object.keys(pages)) {
  const { title, description, url } = metadata(id);
  const { window } = new JSDOM(
    read("dist/" + url.slice(base.length) + "index.html"),
    { url },
  );
  const d = window.document;
  assert.equal(d.title, title);
  assert.equal(
    d.querySelector('meta[name="description"]').content,
    description,
  );
  assert.equal(d.querySelector('link[rel="canonical"]').href, url);
  assert.equal(
    JSON.parse(
      d.querySelector('script[type="application/ld+json"]').textContent,
    ).url,
    url,
  );
  assert.equal(d.querySelector('meta[property="og:url"]').content, url);
  assert.ok(sitemap.includes("<loc>" + url + "</loc>"));
  assert.equal(d.documentElement.dataset.route, id);
  for (const el of d.querySelectorAll(
    '[src], [href], meta[property="og:image"]',
  )) {
    const address = el.src || el.href || el.content;
    assert.ok(address.startsWith(base), address);
    const file = "dist/" + address.slice(base.length);
    assert.ok(
      existsSync(file + (address.endsWith("/") ? "index.html" : "")),
      address,
    );
    resources.add(file);
  }
  window.close();
}
for (const name of readdirSync("dist/assets")) {
  if (name.endsWith(".css"))
    for (const [, url] of read("dist/assets/" + name).matchAll(
      /url\(["']?([^"')]+)/g,
    )) {
      assert.ok(
        url.startsWith("/inference-atlas/") &&
          existsSync("dist/" + url.slice(17)),
        url,
      );
    }
  if (name.endsWith(".js"))
    for (const [, url] of read("dist/assets/" + name).matchAll(
      /(?:import\(|from\s*)["']\.\/([^"']+\.js)["']/g,
    )) {
      assert.ok(existsSync("dist/assets/" + url), url);
    }
}
console.log(
  "Page metadata, static links, sitemap, CSS URLs and JS chunk references verified",
  resources.size,
  "distinct page resources",
);

// Compare against the release baseline without depending on hashed filenames.
const { gzipSync } = await import("node:zlib");
for (const [pattern, limit] of [
  [/^index-.*\.js$/, 90000],
  [/^index-.*\.css$/, 5000],
  [/^Explorer-.*\.js$/, 16000],
]) {
  const asset = readdirSync("dist/assets").find((file) => pattern.test(file));
  assert.ok(asset, "Missing entry or explorer chunk");
  const size = gzipSync(readFileSync("dist/assets/" + asset)).length;
  assert.ok(size <= limit, asset + " over gzip budget " + limit);
  console.log(asset, size, "bytes gzip /", limit);
}
