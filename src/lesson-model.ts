import {
  type Cache,
  forward,
  range,
  attention,
  mul,
  transpose,
  sample,
  tokenize,
} from "./math.ts";
export const words = [
  "The",
  " cat",
  " sat",
  " on",
  " the",
  " mat",
  " today",
  ".",
  " floor",
  " rug",
  " and",
  "!",
];
export const prompt = words.slice(0, 5).join("");
export const pieces = (s: string) => tokenize(s, words);
export const ids = pieces(prompt).map((t) => t.id);
// Deliberately choose three directions to make the greedy path intelligible.
export const readout = words.map(
  (_, i) => forward(i >= 5 && i <= 7 ? range(i) : [(i + 3) % 12]).last,
);
export function generate() {
  let cache: Cache = [],
    prefix = ids;
  return range(3).map(() => {
    const state = forward(cache.length ? [prefix.at(-1)!] : prefix, cache);
    const draw = sample(state.last, 0, 12, 1, 42, readout);
    const frame = { ...draw, ...state, prefix };
    cache = state.cache;
    prefix = [...prefix, draw.id];
    return frame;
  });
}
export const frames = generate();
export const tiny = [
  [1, 0],
  [0, 1],
  [1, 1],
];
export function head(index = 0, causal = true, x = tiny) {
  const weights = index
    ? [
        [
          [0, 1],
          [1, 0],
        ],
        [
          [1, 0],
          [0, 2],
        ],
        [
          [1, -1],
          [1, 1],
        ],
      ]
    : [
        [
          [1, 1],
          [0, 1],
        ],
        [
          [1, 0],
          [1, -1],
        ],
        [
          [2, 0],
          [0, 1],
        ],
      ];
  const [q, k, v] = weights.map((w) => mul(x, w));
  return {
    weights,
    q,
    k,
    v,
    dots: mul(q, transpose(k)),
    ...attention(q, k, v, causal),
  };
}
export const assembly = [
  "Input",
  "Normalize",
  "Self-attention",
  "Add back",
  "Normalize",
  "Feed-forward",
  "Add back",
];
export function stages(i: number) {
  const t = frames[0].trace[0];
  return [t.input, t.n, t.projected, t.res, t.f, t.ff, t.output].map(
    (a) => a[i],
  );
}
