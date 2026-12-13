import { range, rng, sum } from "./math.ts";
export function cacheTrace(refs: number[], capacity: number, policy: number) {
  const slots = new Map<number, { time: number; hits: number }>();
  return refs.map((id, time) => {
    const old = slots.get(id);
    let evict: number | undefined;
    if (!old && slots.size >= capacity) {
      evict = [...slots].sort(
        ([, a], [, b]) =>
          (policy === 2 ? a.hits - b.hits : 0) || a.time - b.time,
      )[0][0];
      slots.delete(evict);
    }
    slots.set(id, {
      time: policy === 1 && old ? old.time : time,
      hits: (old?.hits ?? 0) + 1,
    });
    return { id, hit: !!old, evict, slots: [...slots.keys()] };
  });
}
export const formats = ["FP32", "FP16", "BF16", "INT8", "INT4", "Ternary"];
function rounded(x: number, b: number) {
  if (b === 32) return Math.fround(x);
  const u =
      2 **
      Math.max(
        b === 16 ? -24 : -133,
        Math.floor(Math.log2(Math.abs(x))) - (b === 16 ? 10 : 7),
      ),
    q = Math.abs(x) / u;
  return Math.sign(x) * u * (q % 2 === 0.5 ? Math.floor(q) : Math.round(q));
}
export function quant(
  a: number[],
  format: number,
  block: number,
  asymmetric: boolean,
) {
  const bits = [32, 16, 16, 8, 4, 2][format],
    affine = format === 3 || format === 4 ? asymmetric : false;
  const codes: number[] = [],
    values: number[] = [],
    scales: number[] = [],
    zeros: number[] = [];
  for (let i = 0; i < a.length; i += block) {
    const group = a.slice(i, i + block),
      min = Math.min(...group, 0),
      max = Math.max(...group, 0);
    const limit = affine ? 2 ** bits - 1 : 2 ** (bits - 1) - 1,
      scale =
        Math.fround((affine ? max - min : Math.max(-min, max)) / limit) || 1,
      zero = affine ? Math.round(-min / scale) : 0;
    if (format >= 3) {
      scales.push(scale);
      zeros.push(zero);
    }
    for (const x of group) {
      const code =
        format < 3
          ? rounded(x, format)
          : Math.max(
              affine ? 0 : -limit,
              Math.min(limit, Math.round(x / scale) + zero),
            );
      codes.push(code);
      values.push(format < 3 ? code : (code - zero) * scale);
    }
  }
  const errors = values.map((x, i) => x - a[i]);
  return {
    bits,
    codes,
    values,
    errors,
    scales,
    zeros,
    mse: sum(errors.map((x) => x * x)) / a.length,
    max: Math.max(...errors.map(Math.abs)),
    storage:
      Math.ceil((bits * a.length) / 8) + scales.length * (4 + Number(affine)),
  };
}
export function schedule(
  strategy: number,
  seed: number,
  count: number,
  arrival: number,
  prompt: number,
  output: number,
  batch: number,
  capacity: number,
  chunk: number,
  share: boolean,
) {
  const rand = rng(seed);
  const jobs = range(count).map((i) => ({
    arrival: i * arrival,
    prompt: 1 + Math.floor(rand() * prompt),
    output: 1 + Math.floor(rand() * output),
    done: 0,
    generated: 0,
    emissions: [] as number[],
  }));
  let waiting = 0,
    active: number[] = [],
    time = 0;
  const ticks = [];
  if (jobs.some((j) => j.prompt + j.output - 1 > capacity))
    throw Error("A single request exceeds cache capacity");
  while (jobs.some((j) => j.generated < j.output)) {
    if (!active.length || strategy === 2) {
      while (
        waiting < count &&
        jobs[waiting].arrival <= time &&
        active.length < (strategy ? batch : 1)
      ) {
        const next = [...active, waiting],
          needed =
            sum(next.map((i) => jobs[i].prompt + jobs[i].output - 1)) -
            (share ? next.length - 1 : 0);
        if (needed > capacity) break;
        active = next;
        waiting++;
      }
    }
    let work = 0;
    const lanes = jobs.map((j, i) => {
      if (!active.includes(i))
        return j.arrival > time || j.generated === j.output ? "·" : "Q";
      const pre = j.done < j.prompt;
      if (pre) {
        const n = Math.min(chunk, j.prompt - j.done);
        j.done += n;
        work += n - (share && j.done === n && i !== active[0] ? 1 : 0);
      } else work++;
      if (j.done === j.prompt) {
        j.emissions.push(time);
        j.generated++;
      }
      return pre ? "P" : "D";
    });
    const used =
      sum(
        active.map((i) => jobs[i].done + Math.max(0, jobs[i].generated - 1)),
      ) - (share ? Math.max(0, active.length - 1) : 0);
    ticks.push({ lanes, used, work });
    active = active.filter((i) => jobs[i].generated < jobs[i].output);
    time++;
  }
  return { jobs, ticks, time };
}
export function speculate(length: number, accept: number, seed: number) {
  const rand = rng(seed);
  return range(12).map(() => {
    const draft = range(length).map(() => rand() < accept),
      j = draft.indexOf(false);
    return j < 0 ? length : j;
  });
}

// Two interleaved sequences, completion and page reuse. Each physical slot
// represents a token page across all layers, not a native backend address.
export function pageHistory(block: number) {
  if (!Number.isInteger(block) || block < 1) throw Error("Block size");
  const table = new Map<string, number[]>(),
    pool: (string | null)[] = Array(16).fill(null);
  const stream = [
    "A",
    "A",
    "A",
    "B",
    "B",
    "A",
    "A",
    "B",
    "B",
    "-A",
    "C",
    "C",
    "C",
    "C",
    "B",
    "-B",
    "C",
  ];
  return stream.map((event) => {
    const id = event.at(-1)!,
      arr = table.get(id) ?? [];
    if (event.startsWith("-")) {
      for (const pos of arr) pool[pos] = null;
      table.delete(id);
    } else {
      const offset = arr.length % block;
      const start = offset
        ? arr.at(-1)! + 1
        : range(pool.length / block).find((i) => pool[i * block] === null)! *
          block;
      if (!Number.isFinite(start)) throw Error("Page pool full");
      pool[start] = id;
      arr.push(start);
      table.set(id, arr);
    }
    return {
      event,
      pool: pool.slice(),
      rows: [...table].map(([label, slots]) => ({
        label,
        slots: slots.slice(),
      })),
    };
  });
}
