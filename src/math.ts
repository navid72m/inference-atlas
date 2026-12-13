export type Matrix = number[][];
export const range = (n: number) => Array.from({ length: n }, (_, i) => i);
export function rng(seed: number) {
  return () =>
    (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296;
}
export const sum = (x: number[]) => x.reduce((a, b) => a + b, 0);
export function dot(a: number[], b: number[]) {
  if (a.length !== b.length) throw Error("Shape mismatch");
  return sum(a.map((x, i) => x * b[i]));
}
export function transpose(a: Matrix) {
  if (!a.length || !a[0].length || a.some((r) => r.length !== a[0].length))
    throw Error("Invalid matrix");
  return a[0].map((_, j) => a.map((r) => r[j]));
}
export function mul(a: Matrix, b: Matrix) {
  const t = transpose(b);
  return a.map((r) => t.map((c) => dot(r, c)));
}
export function softmax(x: number[]) {
  const m = Math.max(...x),
    e = x.map((v) => Math.exp(v - m)),
    s = sum(e);
  if (!s) throw Error("Need one finite score");
  return e.map((v) => v / s);
}
export function attention(
  q: Matrix,
  k: Matrix,
  v: Matrix,
  causal = true,
  window = 0,
  tile = 2,
) {
  if (tile < 1 || k.length !== v.length) throw Error("Invalid attention");
  const raw = mul(q, transpose(k)).map((r) =>
    r.map((x) => x / Math.sqrt(q[0].length)),
  );
  const scores = raw.map((r, i) =>
    r.map((x, j) =>
      (causal && j > i) || (window && Math.abs(i - j) >= window)
        ? -Infinity
        : x,
    ),
  );
  const p = scores.map(softmax);
  const tiled = scores.map((row) => online(row, v, tile));
  return { raw, scores, p, out: mul(p, v), tiled };
}
export const vocab = [
  "The",
  " sky",
  " is",
  " blue",
  " today",
  ".",
  " dark",
  " clear",
  " bright",
  " and",
  " cold",
  "!",
];
export function tokenize(text: string, dictionary = vocab) {
  const tokens: { id: number; piece: string; bytes: number[] }[] = [];
  for (let i = 0; i < text.length;) {
    const id = dictionary.findIndex((x) => text.startsWith(x, i)),
      piece =
        id < 0 ? String.fromCodePoint(text.codePointAt(i)!) : dictionary[id],
      bytes = [...new TextEncoder().encode(piece)];
    if (id < 0)
      bytes.forEach((b, j) =>
        tokens.push({
          id: b + dictionary.length,
          piece: j ? "↳" : piece,
          bytes: [b],
        }),
      );
    else tokens.push({ id, piece, bytes });
    i += piece.length;
  }
  return tokens;
}
export const norm = (a: number[]) =>
  a.map((x) => x / Math.sqrt(dot(a, a) / a.length + 1e-5));
const random = rng(82);
const weights = (r: number, c: number) =>
  range(r).map(() => range(c).map(() => (random() - 0.5) * 0.88));
export const embedding = weights(268, 8);
export const blocks = range(12).map(() => ({
  q: weights(8, 8),
  k: weights(8, 4),
  v: weights(8, 4),
  o: weights(8, 8),
  gate: weights(8, 16),
  up: weights(8, 16),
  down: weights(16, 8),
}));
export function rotate(row: number[], pos: number, base = 10000) {
  return row.map((x, i) => {
    const t = pos / (i % 4 < 2 ? 1 : Math.sqrt(base));
    return x * Math.cos(t) + (i % 2 ? 1 : -1) * row[i ^ 1] * Math.sin(t);
  });
}
const add = (a: number[], b: number[]) => a.map((x, i) => x + b[i]);
export type Cache = { k: Matrix; v: Matrix }[];
export function forward(
  ids: number[],
  past: Cache = [],
  depth = 2,
  model = blocks,
) {
  if (
    !Number.isInteger(depth) ||
    depth < 1 ||
    depth > model.length ||
    (past.length && past.length !== depth)
  )
    throw Error("Invalid depth");
  let x = ids.map((i) => embedding[i]);
  const trace = model
    .slice(0, depth)
    .map(({ q, k, v, o, gate, up, down }, l) => {
      const input = x,
        n = x.map(norm),
        offset = past[l]?.k.length ?? 0;
      const rope = (r: number[], i: number) => rotate(r, i + offset);
      const Q = mul(n, q),
        K = mul(n, k),
        queries = Q.map(rope),
        keys = [...(past[l]?.k ?? []), ...K.map(rope)],
        values = [...(past[l]?.v ?? []), ...mul(n, v)];
      const heads = [0, 4].map((j) =>
        attention(
          queries.map((r) => r.slice(j, j + 4)),
          keys,
          values,
          !offset,
        ),
      );
      if (offset && ids.length !== 1)
        throw Error("Decode one position at a time");
      const context = x.map((_, i) => heads.flatMap((h) => h.out[i])),
        projected = mul(context, o),
        res = x.map((r, i) => add(r, projected[i])),
        f = res.map(norm),
        u = mul(f, up),
        g = mul(f, gate),
        hidden = g.map((r, i) =>
          r.map((a, j) => (a / (1 + Math.exp(-a))) * u[i][j]),
        ),
        ff = mul(hidden, down);
      x = res.map((r, i) => add(r, ff[i]));
      return {
        input,
        n,
        Q,
        K,
        queries,
        keys,
        values,
        heads,
        context,
        projected,
        res,
        f,
        g,
        u,
        hidden,
        ff,
        output: x,
      };
    });
  return {
    trace,
    last: norm(x.at(-1)!),
    cache: trace.map((t) => ({ k: t.keys, v: t.values })),
  };
}
// A fixed prototype classifier, one direction per output piece.
export const classifier = vocab.map((_, i) =>
  forward(i >= 3 && i <= 5 ? range(i) : [(i + 7) % 12]).last.map(
    (x) => x * 0.95,
  ),
);
export function sample(
  x: number[],
  temp: number,
  k: number,
  p: number,
  seed: number,
  head = classifier,
) {
  const logits = head.map((r) => dot(r, x)),
    order = range(logits.length).sort((a, b) => logits[b] - logits[a]);
  const top = order.slice(0, temp ? k : 1),
    probs = softmax(top.map((i) => logits[i] / (temp || 1)));
  let mass = 0;
  const kept = top.filter((_, j) => {
    const keep = mass < p;
    mass += probs[j];
    return keep;
  });
  const distribution = softmax(
    logits.map((x, i) => (kept.includes(i) ? x / (temp || 1) : -Infinity)),
  );
  let u = rng(seed)();
  return {
    order,
    distribution,
    logits,
    id: distribution.findIndex((x) => (u -= x) < 0),
  };
}
export function replay(
  ids: number[],
  temp = 0,
  k = 12,
  p = 1,
  seed = 42,
  depth = 2,
  model = blocks,
) {
  let cache: Cache = [];
  return range(7).map((i) => {
    const state = forward(i ? [ids.at(-1)!] : ids, cache, depth, model);
    cache = state.cache;
    const draw = sample(
      state.last,
      temp,
      k,
      p,
      seed + Math.imul(i, 2654435761),
    );
    const frame = { ...state, ...draw, ids };
    ids = [...ids, draw.id];
    return frame;
  });
}
export const kv = (
  layers: number,
  heads: number,
  width: number,
  tokens: number,
  bytes: number,
  batch: number,
) => 2 * layers * heads * width * tokens * bytes * batch;
export const memory = (
  params: number,
  bits: number,
  cache: number,
  workspace: number,
) => (params * bits) / 8 + cache + workspace;
export const amdahl = (p: number, s: number) => 1 / (1 - p + p / s);
export function roof(
  ops: number,
  bytes: number,
  compute: number,
  bandwidth: number,
) {
  const intensity = ops / bytes,
    seconds = Math.max(ops / compute, bytes / bandwidth);
  return { intensity, seconds, rate: Math.min(compute, intensity * bandwidth) };
}

export type TileState = { m: number; z: number; acc: number[] };
export function online(
  row: number[],
  v: Matrix,
  tile: number,
  capture?: (x: TileState) => void,
) {
  if (!Number.isInteger(tile) || tile < 1 || v.length !== row.length)
    throw Error("Tile shape");
  let m = -Infinity,
    z = 0,
    o = v[0].map(() => 0);
  for (let j = 0; j < row.length; j += tile) {
    const block = row.slice(j, j + tile),
      next = Math.max(m, ...block);
    if (next === -Infinity) {
      capture?.({ m, z, acc: o });
      continue;
    }
    const factor = Math.exp(m - next),
      w = block.map((x) => Math.exp(x - next));
    z = z * factor + sum(w);
    o = o.map(
      (x, d) =>
        x * factor +
        dot(
          w,
          w.map((_, i) => v[i + j][d]),
        ),
    );
    m = next;
    capture?.({ m, z, acc: o });
  }
  if (!z) throw Error("Empty attention");
  return o.map((x) => x / z);
}
