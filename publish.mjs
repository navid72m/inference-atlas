import { course } from "./src/lessons.ts";
import { mkdirSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { pages, base, metadata } from "./src/pages.ts";
import { chapters } from "./src/content.ts";
import assert from "node:assert/strict";
const shell = readFileSync("dist/index.html", "utf8");
const esc = (s) =>
  s.replaceAll("&", "&amp;").replaceAll('"', "&quot;").replaceAll("<", "&lt;");
const ids = Object.keys(pages);
const links = ids
  .map(
    (id) =>
      '<li><a href="' +
      metadata(id).url +
      '">' +
      esc(pages[id].title) +
      "</a></li>",
  )
  .join("");
for (const id of ids) {
  const { title, description, url } = metadata(id);
  const lesson = id.startsWith("learn/")
    ? course[Number(id.split("/")[1]) - 1]
    : null;
  const child = lesson
    ? ["", "", lesson[0], ...lesson[1]]
    : id.startsWith("journey/")
      ? chapters[Number(id.split("/")[1]) - 1]
      : null;
  const social = { title, description, image: base + "social.png", url };
  const tags = Object.entries(social)
    .map(
      ([name, value]) =>
        '<meta property="og:' +
        name +
        '" content="' +
        esc(value) +
        '"><meta name="twitter:' +
        name +
        '" content="' +
        esc(value) +
        '">',
    )
    .join("\n");
  const head = `<title>${esc(title)}</title>
 <meta name="description" content="${esc(description)}">
 <link rel="canonical" href="${url}">
 <link rel="icon" href="/inference-atlas/favicon.svg" type="image/svg+xml">
 <meta property="og:site_name" content="Inference Atlas">
 <meta property="og:type" content="${child ? "article" : "website"}">
 <meta property="og:image:width" content="1200">
 <meta property="og:image:height" content="630">
 <meta property="og:image:alt" content="Inference Atlas · Tensor tiles above a processor and memory">
 <meta name="twitter:card" content="summary_large_image">
 ${tags}
 <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@type": child ? "LearningResource" : "WebPage", name: title, description, url, inLanguage: "en", image: social.image })}</script>`;
  const body = `<main><h1>${esc(title)}</h1><p>${esc(description)}</p>${
    child
      ? child
          .slice(2, 6)
          .map((x) => "<p>" + esc(x) + "</p>")
          .join("")
      : ""
  }<nav aria-label="Contents"><ul>${links}</ul></nav></main>`;
  const html = shell
    .replace(/<title>.*?<\/title>/, head)
    .replace(/<link rel="icon".*?>/, "")
    .replace('<html lang="en"', '<html lang="en" data-route="' + id + '"')
    .replace('<div id="root"></div>', '<div id="root">' + body + "</div>");
  const dir = "dist/" + url.slice(base.length);
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + "index.html", html);
  assert.ok(
    html.includes('data-route="' + id + '"') &&
      html.includes("<main>") &&
      html.includes('rel="canonical" href="' + url + '"'),
  );
  for (const [, path] of html.matchAll(/(?:src|href)="(\/[^"]+)"/g)) {
    assert.ok(
      path.startsWith("/inference-atlas/") &&
        existsSync("dist/" + path.slice(17)),
      path,
    );
  }
}
writeFileSync(
  "dist/sitemap.xml",
  '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
    ids.map((id) => "<url><loc>" + metadata(id).url + "</loc></url>").join("") +
    "</urlset>",
);
console.log("Checked " + ids.length + " static Pages entries");
