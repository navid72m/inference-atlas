import { test } from "node:test";
import assert from "node:assert/strict";
import {
  range,
  mul,
  attention,
  softmax,
  forward,
  kv,
  memory,
  roof,
  amdahl,
  rng,
  replay,
  tokenize,
  sum,
  sample,
} from "../src/math.ts";
import { cacheTrace, schedule, quant, speculate } from "../src/sim.ts";
function near(x: number, y: number) {
  assert.ok(Math.abs(x - y) < 1e-10, x + " ≠ " + y);
}
test("rectangular GEMM and incompatible dimensions", () => {
  assert.deepEqual(
    mul(
      [
        [1, 2, 3],
        [4, 5, 6],
      ],
      [
        [1, 2],
        [3, 4],
        [5, 6],
      ],
    ),
    [
      [22, 28],
      [49, 64],
    ],
  );
  assert.throws(() => mul([[1]], [[1], [2]]));
});
test("stable softmax including masked entries", () =>
  assert.deepEqual(softmax([10000, 10000, -Infinity]), [0.5, 0.5, 0]));
test("causal attention, analytical scalar example", () => {
  const a = attention([[1], [1]], [[0], [Math.log(3)]], [[2], [6]], true, 0, 1);
  assert.deepEqual(a.p[0], [1, 0]);
  near(a.out[1][0], 5);
  near(a.tiled[1][0], 5);
});
test("online softmax, several tile widths and windows", () => {
  const q = range(8).map((i) => [i, 1 - i]);
  for (const t of [1, 2, 3, 8])
    for (const w of [0, 1, 4]) {
      const a = attention(q, q, q, true, w, t);
      a.out.flat().forEach((x, i) => near(x, a.tiled.flat()[i]));
    }
});
test("UTF-8 tokenizer boundaries", () => {
  assert.deepEqual(
    tokenize("The sky is").map((t) => t.id),
    [0, 1, 2],
  );
  assert.equal(tokenize("🌊").length, 4);
  assert.equal(tokenize("آ").length, 2);
});
test("cached generation equals full causal passes at every position", () => {
  const a = replay([0, 1, 2]);
  assert.deepEqual(
    a.slice(0, 3).map((x) => x.id),
    [3, 4, 5],
  );
  for (const f of a) {
    const full = forward(f.ids);
    assert.equal(full.trace.length, 2);
    assert.equal(full.trace[1].hidden[0].length, 16);
    assert.equal(f.cache[1].k[0].length, 4);
    assert.deepEqual(f.cache, full.cache);
    assert.deepEqual(f.last, full.last);
  }
});
test("quantize signed int4 with known scale and dequantize", () => {
  const q = quant([-7, 0, 0.4, 7], 4, 4, false);
  assert.deepEqual(q.values, [-7, 0, 0, 7]);
  near(q.mse, 0.04);
  assert.equal(q.storage, 6);
  assert.deepEqual(quant([-3, 12], 4, 2, true).values, [-3, 12]);
});
test("float rounding and zero blocks", () => {
  assert.equal(quant([1 + 1 / 2048], 1, 1, false).values[0], 1);
  assert.equal(quant([1 + 1 / 256], 2, 1, false).values[0], 1);
  assert.deepEqual(quant([0, 0], 5, 2, false).values, [0, 0]);
});
test("KV dimensions and decimal memory", () => {
  assert.equal(kv(32, 8, 128, 4096, 2, 1), 536870912);
  assert.equal(memory(1e9, 4.5, 100, 25), 562500125);
});
test("cache replacement, recency vs frequency", () => {
  assert.deepEqual(
    [0, 1, 2].map((p) => cacheTrace([1, 2, 1, 3], 2, p)[3].evict),
    [2, 1, 2],
  );
  assert.equal(cacheTrace([1, 1, 1, 2, 3], 2, 2)[4].evict, 2);
});
test("roofline knees and arithmetic intensity", () => {
  assert.deepEqual(roof(100, 50, 1000, 10), {
    seconds: 5,
    intensity: 2,
    rate: 20,
  });
  assert.equal(roof(100, 1, 50, 10).rate, 50);
});
test("Amdahl limits", () => {
  near(amdahl(0.5, 2), 4 / 3);
  near(amdahl(1, 8), 8);
  near(amdahl(0, 100), 1);
});
test("seed and normalized sampling", () => {
  near(rng(0)(), 1013904223 / 4294967296);
  const h = forward([0, 1, 2]).last;
  for (const k of [1, 2, 12]) {
    const a = sample(h, 1, k, 0.9, 42);
    near(sum(a.distribution), 1);
    assert.ok(a.distribution.filter(Boolean).length <= k);
    assert.ok(a.distribution[a.id] > 0);
    assert.deepEqual(a, sample(h, 1, k, 0.9, 42));
  }
});
test("scheduler respects slots, arrival and output invariants", () => {
  for (const policy of [0, 1, 2])
    for (const shared of [true, false])
      for (const seed of range(20)) {
        const r = schedule(policy, seed, 10, 2, 8, 6, 4, 16, 3, shared);
        for (const j of r.jobs) {
          assert.equal(j.emissions.length, j.output);
          assert.ok(j.emissions[0] >= j.arrival);
          assert.equal(j.done, j.prompt);
        }
        for (const tick of r.ticks) {
          assert.ok(tick.used <= 16 && tick.used >= 0);
          assert.ok(
            tick.lanes.filter((x) => x === "P" || x === "D").length <=
              (policy ? 4 : 1),
          );
        }
      }
});
test("speculation endpoints", () => {
  assert.equal(sum(speculate(4, 1, 3)), 48);
  assert.equal(sum(speculate(4, 0, 3)), 0);
});
