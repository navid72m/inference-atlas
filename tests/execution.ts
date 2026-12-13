import { test } from "node:test";
import assert from "node:assert/strict";
import {
  range,
  blocks,
  rotate,
  dot,
  replay,
  mul,
  attention,
  online,
  embedding,
  sum,
} from "../src/math.ts";
import {
  estimate,
  events,
  tiny,
  mistral,
  cacheProgress,
  moe,
} from "../src/execution.ts";
import { pageHistory } from "../src/sim.ts";
const near = (x: number, y: number) => assert.ok(Math.abs(x - y) < 1e-10);
test("RoPE preserves norm and relative position in distinct planes", () => {
  const x = [1, 0, 1, 0],
    y = rotate(x, Math.PI / 2);
  near(y[1], 1);
  near(y[3], Math.sin(Math.PI / 200));
  near(dot(y, y), 2);
  near(dot(rotate(x, 4), rotate(x, 9)), dot(x, rotate(x, 5)));
});
test("published architecture dimensions and group invariants", () => {
  assert.equal(estimate(tiny).total, 1100048384);
  assert.equal(estimate(mistral).total, 7241732096);
  assert.equal(estimate(mistral).cache, 536870912);
  assert.equal(estimate({ ...tiny, k: 32 }).cache, 8 * estimate(tiny).cache);
  assert.throws(() => estimate({ ...tiny, k: 7 }));
  const a = estimate({ ...tiny, e: 8, a: 2 });
  assert.equal(a.total - a.active, 6 * tiny.l * 3 * tiny.f * tiny.d);
});
test("every projection matches its operands for both passes and all layers", () => {
  for (const depth of [1, 2, 12])
    for (const frame of replay([0, 1, 2], 0, 12, 1, 42, depth).slice(0, 2)) {
      const list = events(frame);
      assert.equal(list.length, 5 + 23 * depth);
      for (const op of list)
        if (op.kind === "gemm")
          assert.deepEqual(mul(op.input, op.operand!), op.output);
      assert.equal(list.at(-1)!.output[0][0], frame.id);
    }
});
test("cache occupancy is causal and rewinds across layer boundaries", () => {
  for (const frame of replay([0, 1, 2]).slice(0, 3)) {
    const n = frame.ids.length,
      prior = n - frame.trace[0].input.length,
      ops = events(frame);
    assert.deepEqual(cacheProgress(frame, ops, 5), [prior, prior]);
    assert.deepEqual(cacheProgress(frame, ops, 6), [n, prior]);
    assert.deepEqual(cacheProgress(frame, ops, 29), [n, n]);
  }
});
test("weight edits alter later state without mutating reference", () => {
  const model = structuredClone(blocks);
  model[0].q[0][0] += 1;
  const a = replay([0, 1, 2])[0],
    b = replay([0, 1, 2], 0, 12, 1, 42, 2, model)[0];
  assert.notDeepEqual(a.logits, b.logits);
  assert.deepEqual(a, replay([0, 1, 2])[0]);
});
test("online statistics converge for masked tiles, stable high scores", () => {
  const q = range(7).map((i) => [i * 50, 10]),
    a = attention(q, q, q, true, 2, 2);
  for (const [i, row] of a.scores.entries()) {
    const steps: number[] = [];
    const y = online(row, q, 2, (x) => steps.push(x.m));
    assert.equal(steps.length, 4);
    y.forEach((v, j) => near(v, a.out[i][j]));
  }
});
test("page reuse frees complete requests and never aliases live slots", () => {
  for (const block of [2, 4]) {
    const trace = pageHistory(block);
    for (const t of trace) {
      const used = t.rows.flatMap((r) => r.slots);
      assert.equal(new Set(used).size, used.length);
      for (const r of t.rows)
        for (const i of r.slots) assert.equal(t.pool[i], r.label);
    }
    assert.equal(trace[9].pool[0], null);
    assert.equal(trace[10].pool[0], "C");
  }
});
test("routed weights renormalize and capacity is respected", () => {
  const run = moe(embedding.slice(0, 12), 6, 2, 3, 2);
  assert.ok(run.load.every((x) => x <= 2));
  for (const r of run.rows) {
    near(sum(r.parts.map((x) => x.share)), r.parts.length ? 1 : 0);
    assert.ok(r.out.every(Number.isFinite));
  }
});
test("gated network reproduces exact first block residual to rounding tolerance", async () => {
  const { feedForward } = await import("../src/execution.ts");
  const t = replay([0, 1, 2])[0].trace[0];
  t.f.forEach((x, i) =>
    feedForward(t.res[i], x, 0).output.forEach((v, k) =>
      near(v, t.output[i][k]),
    ),
  );
});
