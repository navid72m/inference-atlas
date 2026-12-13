import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { chapterCatalog, pathways, projects } from "../src/textbook/catalog.ts";
import { chapterReferences, references, sourceStatus } from "../src/textbook/bibliography.ts";
import { glossary } from "../src/textbook/glossary.ts";

const completedModules = [
  () => import("../src/textbook/chapters/01-language-model.ts"),
  () => import("../src/textbook/chapters/02-tokenization.ts"),
  () => import("../src/textbook/chapters/03-mathematical-foundations.ts"),
  () => import("../src/textbook/chapters/04-neural-networks.ts"),
];

test("curriculum IDs, prerequisites, pathways, and projects form a valid knowledge graph", () => {
  assert.equal(chapterCatalog.length, 70);
  assert.equal(new Set(chapterCatalog.map((chapter) => chapter.id)).size, 70);
  const ids = new Set(chapterCatalog.map((chapter) => chapter.id));
  for (const chapter of chapterCatalog)
    for (const prerequisite of chapter.prerequisites)
      assert.ok(ids.has(prerequisite), `${chapter.id} references ${prerequisite}`);
  for (const chapter of chapterCatalog)
    for (const reference of chapter.references)
      assert.ok(references[reference], `${chapter.id} cites ${reference}`);
  assert.equal(new Set(glossary.map((item) => item.term)).size, glossary.length);
  for (const item of glossary)
    assert.ok(chapterCatalog[item.chapter - 1], `${item.term} links to a chapter`);
  for (const path of pathways)
    for (const number of [...path.chapters, ...path.optional])
      assert.ok(chapterCatalog[number - 1], `${path.id} references chapter ${number}`);
  for (const project of projects)
    for (const dependency of project.dependsOn)
      assert.ok(ids.has(dependency), `${project.title} references ${dependency}`);

  const visiting = new Set<string>();
  const visited = new Set<string>();
  function visit(id: string) {
    if (visiting.has(id)) throw new Error(`Prerequisite cycle includes ${id}`);
    if (visited.has(id)) return;
    visiting.add(id);
    for (const prerequisite of chapterCatalog.find((chapter) => chapter.id === id)!.prerequisites)
      visit(prerequisite);
    visiting.delete(id);
    visited.add(id);
  }
  chapterCatalog.forEach((chapter) => visit(chapter.id));
});

test("only chapters with complete researched bodies are marked complete", async () => {
  const modules = await Promise.all(completedModules.map((load) => load()));
  const bodies = new Map(modules.map(({ chapter }) => [chapter.id, chapter.body]));
  const complete = chapterCatalog.filter((chapter) => chapter.status === "complete");
  assert.deepEqual(complete.map((chapter) => chapter.id), [...bodies.keys()].sort());
  for (const chapter of complete) {
    const body = bodies.get(chapter.id)!;
    for (const [name, section] of Object.entries(body)) {
      if (name === "exercise") {
        assert.ok(section.question.length > 30, `${chapter.id} exercise has a prompt`);
        assert.ok(section.explanation.length > 30, `${chapter.id} exercise explains its answer`);
        assert.ok(section.answer >= 0 && section.answer < section.options.length);
      } else if (name !== "summary") {
        assert.ok(section.text.length >= 1, `${chapter.id} ${name} has substantive text`);
        assert.ok(section.text.some((paragraph) => paragraph.length > 40), `${chapter.id} ${name} has substantive explanation`);
        for (const ref of section.refs ?? [])
          assert.ok(references[ref], `${chapter.id} ${name} references ${ref}`);
      }
    }
    for (const ref of chapterReferences[chapter.id] ?? [])
      assert.ok(references[ref], `${chapter.id} metadata references ${ref}`);
    assert.equal(body.summary.length >= 3, true);
  }
});

test("worked foundational calculations and cross references are internally consistent", async () => {
  const modules = await Promise.all(completedModules.map((load) => load()));
  const byId = new Map(modules.map(({ chapter }) => [chapter.id, chapter]));
  assert.match(byId.get("01-language-model")!.body.worked.equation!, /0\.340/);
  assert.match(byId.get("01-language-model")!.body.worked.equation!, /1\.405/);
  assert.match(byId.get("03-mathematical-foundations")!.body.worked.equation!, /58.*64.*139.*154/s);
  for (const chapter of chapterCatalog.slice(0, 4))
    assert.ok(byId.has(chapter.id), `${chapter.id} has a built chapter module`);
});

test("displayed source-status groups match the research manifest", () => {
  const manifest = JSON.parse(readFileSync("research/manifest.json", "utf8"));
  for (const [status, ids] of Object.entries(sourceStatus)) {
    const recorded = manifest.sources.filter((source: { status: string }) => source.status === status).map((source: { id: string }) => source.id).sort();
    assert.deepEqual([...ids].sort(), recorded, `${status} source list`);
  }
});
