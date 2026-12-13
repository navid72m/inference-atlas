import { replay, range, attention } from "./src/math.ts";
import { schedule } from "./src/sim.ts";
import { cpus } from "node:os";
console.log(process.version, cpus()[0].model, process.platform, process.arch);
const q = range(16).map((i) => range(16).map((j) => Math.sin(i + j)));
for (const [name, fn] of Object.entries({
  "24 input positions + 6 cached updates": () => replay(range(24)),
  "16x16 attention, dense and tiled": () => attention(q, q, q, true, 0, 4),
  "12 requests, continuous scheduler": () =>
    schedule(2, 23, 12, 1, 24, 24, 8, 128, 3, false),
})) {
  for (let i = 0; i < 50; i++) fn();
  const times = range(300)
    .map(() => {
      const start = performance.now();
      fn();
      return performance.now() - start;
    })
    .sort((a, b) => a - b);
  console.log(
    name,
    "median",
    times[149].toFixed(3),
    "ms, p95",
    times[284].toFixed(3),
    "ms",
  );
}
