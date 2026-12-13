import {
  blocks,
  classifier,
  embedding,
  kv,
  mul,
  range,
  softmax,
  transpose,
  type Matrix,
  type replay,
} from "./math.ts";
export type Frame = ReturnType<typeof replay>[number];
export type Weight = keyof (typeof blocks)[number];
export type EventNode = {
  name: string;
  formula: string;
  detail: string;
  layer: number;
  input: Matrix;
  output: Matrix;
  operand?: Matrix;
  weight?: Weight;
  flops: number;
  reads: number;
  writes: number;
  kind: string;
};
export const size = (a: Matrix) => a.length * a[0].length;
export const shape = (a: Matrix) => a.length + " × " + a[0].length;
export function events(frame: Frame, model = blocks) {
  const nodes: EventNode[] = [];
  let layer = -1;
  function node(
    name: string,
    formula: string,
    detail: string,
    input: Matrix,
    output: Matrix,
    kind: string,
    flops = 0,
    operand?: Matrix,
    weight?: Weight,
  ) {
    const reads = size(input) + (operand ? size(operand) : 0);
    nodes.push({
      name,
      formula,
      detail,
      layer,
      input,
      output,
      kind,
      flops,
      operand,
      weight,
      reads: reads * 4,
      writes: size(output) * 4,
    });
  }
  const { trace, last, logits, distribution, id } = frame;
  const x = trace[0].input;
  node(
    "Embedding",
    "E[ids, :]",
    "Gather the rows addressed by the input IDs. Each row becomes an eight-coordinate token.",
    frame.ids.slice(-x.length).map((i) => [i]),
    x,
    "gather",
    0,
    x,
  );
  trace.forEach((t, l) => {
    layer = l;
    const project = (
      name: string,
      key: Weight,
      input: Matrix,
      out: Matrix,
      detail: string,
    ) =>
      node(
        name,
        "Y = X · W" + key,
        detail,
        input,
        out,
        "gemm",
        2 * size(out) * input[0].length,
        model[l][key],
        key,
      );
    const normalize = (input: Matrix, out: Matrix) =>
      node(
        "RMSNorm",
        "x / √(mean(x²) + 10⁻⁵)",
        "Scale each row independently. The teaching model uses unit gain.",
        input,
        out,
        "norm",
        3 * size(input),
      );
    const residual = (a: Matrix, b: Matrix, out: Matrix) =>
      node(
        "Residual add",
        "Y = X + Δ",
        "The shortcut carries the old state around a transformation. Add its update element by element.",
        a,
        out,
        "add",
        size(out),
        b,
      );
    normalize(t.input, t.n);
    project(
      "Query",
      "q",
      t.n,
      t.Q,
      "Each row asks two different questions. Columns 0–3 feed head A and 4–7 feed head B.",
    );
    project(
      "Key",
      "k",
      t.n,
      t.K,
      "A shared address for both query heads. Matching happens after rotation.",
    );
    project(
      "Value",
      "v",
      t.n,
      t.values.slice(-x.length),
      "The payload each head will mix. Values do not rotate.",
    );
    node(
      "RoPE · Q",
      "R(position) Q",
      "Rotate adjacent coordinate pairs within each query head.",
      t.Q,
      t.queries,
      "rope",
      3 * size(t.Q),
    );
    node(
      "RoPE · K",
      "R(position) K",
      "Apply the same positional rule to keys. Store each rotated key with its value.",
      t.K,
      t.keys.slice(-x.length),
      "rope",
      3 * size(t.K),
    );
    for (const h of [0, 1]) {
      const part = t.heads[h],
        qs = t.queries.map((r) => r.slice(4 * h, 4 * h + 4)),
        suffix = h ? " B" : " A";
      node(
        "Scores" + suffix,
        "Q · Kᵀ / √4",
        "Match this query head against all cached keys. The factor of two scales the dot products.",
        qs,
        part.raw,
        "scores",
        9 * size(part.raw),
        transpose(t.keys),
      );
      node(
        "Mask" + suffix,
        "j > position → −∞",
        "Exclude future positions. Decode already has access only to the current and earlier positions.",
        part.raw,
        part.scores,
        "mask",
      );
      node(
        "Softmax" + suffix,
        "exp(s − max s) / Σ exp(s − max s)",
        "Normalize across visible positions. Attention weights describe mixing, not a complete explanation of reasoning.",
        part.scores,
        part.p,
        "softmax",
        4 * size(part.p),
      );
      node(
        "Mix" + suffix,
        "A · V",
        "Combine value rows with attention probabilities.",
        part.p,
        part.out,
        "gemm",
        2 * size(part.out) * t.values.length,
        t.values,
      );
    }
    node(
      "Join heads",
      "[A ∣ B]",
      "Place the two head outputs side by side along the feature axis.",
      t.heads[0].out,
      t.context,
      "concat",
      0,
      t.heads[1].out,
    );
    project(
      "Attention output",
      "o",
      t.context,
      t.projected,
      "Combine information from both heads with a learned linear projection.",
    );
    residual(t.input, t.projected, t.res);
    normalize(t.res, t.f);
    project(
      "Gate",
      "gate",
      t.f,
      t.g,
      "Expand eight features to sixteen. The gate will regulate the up branch.",
    );
    project(
      "Up",
      "up",
      t.f,
      t.u,
      "Produce a second sixteen-dimensional vector from the same normalized row.",
    );
    node(
      "SwiGLU",
      "SiLU(G) ⊙ U",
      "SiLU multiplies each gate coordinate by its sigmoid. Then multiply by the corresponding up coordinate.",
      t.g,
      t.hidden,
      "gate",
      5 * size(t.g),
      t.u,
    );
    project(
      "Down",
      "down",
      t.hidden,
      t.ff,
      "Compress sixteen gated features back to eight so the shortcut can be added.",
    );
    residual(t.res, t.ff, t.output);
  });
  layer = trace.length;
  node(
    "Final norm",
    "RMSNorm(X[last])",
    "Only the last position needs a prediction.",
    [trace.at(-1)!.output.at(-1)!],
    [last],
    "norm",
    24,
  );
  node(
    "LM head",
    "h · Wᵀ",
    "Compare the final state against twelve fixed output prototypes. These are raw logits.",
    [last],
    [logits],
    "gemm",
    2 * last.length * logits.length,
    transpose(classifier),
  );
  node(
    "Distribution",
    "filter → normalize",
    "Greedy mode puts all mass on the largest score. Sampling uses the selected temperature and filters.",
    [logits],
    [distribution],
    "filter",
  );
  node(
    "Sample",
    "draw(p)",
    "Append the chosen token. Its KV entries are computed on the next pass.",
    [distribution],
    [[id]],
    "sample",
  );
  return nodes;
}
export function cacheProgress(frame: Frame, nodes: EventNode[], index: number) {
  const prior = frame.ids.length - frame.trace[0].input.length;
  return frame.trace.map((_, l) =>
    nodes.findIndex((e) => e.layer === l && e.name === "RoPE · K") <= index
      ? frame.ids.length
      : prior,
  );
}
export const tiny = {
  l: 22,
  d: 2048,
  h: 32,
  k: 4,
  f: 5632,
  vocab: 32000,
  n: 2048,
  e: 1,
  a: 1,
  window: 0,
  bits: 16,
};
export const mistral = {
  ...tiny,
  l: 32,
  d: 4096,
  f: 14336,
  k: 8,
  n: 8192,
  window: 4096,
};
export type Config = typeof tiny;
export function estimate(c: Config) {
  const { d, h, k, n, f, e, a, l, bits, window } = c;
  if (
    h < 1 ||
    k < 1 ||
    d % h ||
    h % k ||
    a > e ||
    a < 1 ||
    l < 1 ||
    (d / h) % 2
  )
    throw Error("Choose an even head width and evenly divisible head groups.");
  const hd = d / h,
    attn = 2 * d * (d + k * hd),
    ff = 3 * d * f,
    router = e > 1 ? d * e : 0,
    shared = 2 * d * c.vocab + d + l * (attn + 2 * d + router),
    total = shared + l * ff * e;
  const kept = Math.min(n, window || n);
  return {
    total,
    active: shared + l * ff * a,
    weight: (total * bits) / 8,
    cache: kv(l, k, hd, kept, 2, 1),
    hd,
    attn,
    ff,
    ops: 2 * (l * (attn + ff * a + router + 2 * d * kept) + c.vocab * d),
  };
}
export function moe(
  inputs: Matrix,
  experts: number,
  top: number,
  bias: number,
  cap: number,
) {
  const routes = inputs.map((x) =>
    softmax(range(experts).map((i) => x[i % x.length] + (i === 0 ? bias : 0))),
  );
  const load = range(experts).map(() => 0);
  const rows = routes.map((p, i) => {
    const choices = range(experts)
      .sort((a, b) => p[b] - p[a])
      .slice(0, top);
    const accepted = choices.filter((j) => {
      if (load[j] >= cap) return false;
      load[j]++;
      return true;
    });
    const mass = accepted.reduce((a, j) => a + p[j], 0);
    const parts = accepted.map((j) => {
      const w = blocks[j],
        input = [inputs[i]],
        g = mul(input, w.gate)[0],
        u = mul(input, w.up)[0];
      const y = mul(
        [g.map((z, k) => (z / (1 + Math.exp(-z))) * u[k])],
        w.down,
      )[0];
      return { expert: j, y, share: p[j] / mass };
    });
    return {
      choices,
      parts,
      out: inputs[i].map((_, k) =>
        parts.reduce((a, b) => a + b.share * b.y[k], 0),
      ),
    };
  });
  return { load, rows, routes };
}
export { embedding };
export function feedForward(
  residual: number[],
  normalized: number[],
  variant: number,
) {
  const w = blocks[0],
    gate = mul([normalized], w.gate)[0],
    up = mul([normalized], w.up)[0];
  const hidden = up.map((x, i) =>
    variant === 0
      ? (x * gate[i]) / (1 + Math.exp(-gate[i]))
      : variant === 1
        ? Math.max(0, x)
        : 0.5 *
          x *
          (1 + Math.tanh(Math.sqrt(2 / Math.PI) * (x + 0.044715 * x ** 3))),
  );
  const down = mul([hidden], w.down)[0];
  return {
    gate,
    up,
    hidden,
    down,
    output: down.map((x, i) => x + residual[i]),
  };
}
