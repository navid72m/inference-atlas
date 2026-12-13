import { test } from "node:test";
import assert from "node:assert/strict";
import { course } from "../src/lessons.ts";
import { components, lessons } from "../src/course-index.ts";
import { pages } from "../src/pages.ts";
import {
  frames,
  head,
  ids,
  words,
  pieces,
  stages,
} from "../src/lesson-model.ts";
import { forward, range, sum } from "../src/math.ts";
test("Every lesson has an experiment destination, distinct choices and a static route", () => {
  assert.equal(course.length, 23);
  assert.equal(course.length, lessons.length);
  for (const [i, [, steps, , , , a, b, , , link]] of course.entries()) {
    assert.ok(pages[link]);
    assert.ok(steps.length > 1);
    assert.notEqual(a, b);
    assert.equal(pages["learn/" + (i + 1)].title, lessons[i][0]);
  }
  assert.equal(new Set(components.map(([n]) => n)).size, 12);
});
test("Course vocabulary round trips common pieces and UTF-8 fallback", () => {
  assert.deepEqual(ids, [0, 1, 2, 3, 4]);
  for (const s of ["The cat sat on the", "猫 🐈", "سلام", "if (x)"]) {
    const stream = pieces(s);
    assert.equal(
      new TextDecoder().decode(Uint8Array.from(stream.flatMap((t) => t.bytes))),
      s,
    );
    assert.ok(stream.every((t) => t.id >= 0 && t.id < 268));
  }
});
test("Guided attention matches independent second-row calculation", () => {
  const h = head();
  assert.deepEqual(h.dots, [
    [1, 0, 1],
    [0, -1, -1],
    [1, -1, 0],
  ]);
  const first = 1 / (1 + Math.exp(-1 / Math.sqrt(2)));
  assert.ok(Math.abs(h.out[1][0] - 2 * first) < 1e-12);
  assert.ok(Math.abs(h.out[1][1] - 1 + first) < 1e-12);
  assert.equal(h.p[1][2], 0);
  assert.ok(head(0, false).p[1][2] > 0);
  assert.notDeepEqual(head(1).out, h.out);
});
test("Assembly uses both unnormalized bypasses for all positions", () => {
  for (const i of ids) {
    const rows = stages(i);
    assert.ok(rows.every((r) => r.length === 8));
    for (const a of [3, 6])
      assert.deepEqual(
        rows[a],
        rows[a - 3].map((v, j) => v + rows[a - 1][j]),
      );
  }
});
test("Designed continuation, full prefix and cached updates agree", () => {
  assert.equal(frames.map((f) => words[f.id]).join(""), " mat today.");
  for (const [i, f] of frames.entries()) {
    assert.deepEqual(f.prefix, range(5 + i));
    assert.deepEqual(f.last, forward(f.prefix).last);
    assert.equal(sum(f.distribution), 1);
    assert.ok(
      f.cache.every((c) => c.k.length === 5 + i && c.v.length === 5 + i),
    );
  }
});
