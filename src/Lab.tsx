import { Packed, Lanes, Pages, Tiles } from "./Systems";
import { Channels } from "./Compare";
import { Device } from "./Diagrams";
import { lazy, useState } from "react";
import { RotateCcw, Download } from "lucide-react";
import { range, kv, memory, roof, sum, attention, mul } from "./math";
import { cacheTrace, schedule, quant, formats, speculate } from "./sim";
import {
  Grid,
  Stats,
  Tabs,
  Player,
  Sources,
  fmt,
  bytes,
  useControls,
} from "./ui";
import { Silicon } from "./art";
function Timeline() {
  const { v, t, s, set } = useControls({
    mode: 0,
    policy: 0,
    capacity: 4,
    block: 4,
    pattern: 0,
    speed: 3,
    step: 7,
    size: 12,
  });
  const page = range(48).map((i) =>
    v.pattern === 0
      ? i % v.size
      : v.pattern === 1
        ? i % 4 === 3
          ? i % v.size
          : i % 3
        : (i * 7 + Math.floor(i / 3)) % v.size,
  );
  const trace = cacheTrace(
    page.map((p) => Math.floor((p * 4) / v.block)),
    v.mode === 2 ? v.size : v.capacity,
    v.policy,
  );
  const history = trace.slice(0, v.step + 1),
    miss = history.filter((a) => !a.hit).length,
    current = trace[v.step],
    io = v.mode === 2 ? 0 : miss * v.block * 1024;
  return (
    <>
      <h2>The cache timeline</h2>
      <p>
        One page reference per tick. Compare paths on the same stream of 4 KiB
        pages. Each miss fills one aligned block. Select resident for a warm,
        preloaded upper bound.
      </p>
      {t("mode", ["mmap", "pread", "Resident", "Block cache"])}
      {t("pattern", ["Sequential", "Hot set", "Strided"])}
      {v.mode !== 2 && t("policy", ["LRU", "FIFO", "LFU"])}
      <div className="controls">
        {s("size", "File pages", 32, 4)}
        {v.mode !== 2 && s("capacity", "Cache blocks", 16)}
        {s("block", "Block KiB", 32, 4, 4)}
        {s("speed", "Storage GB/s", 12, 0.5, 0.5)}
      </div>
      <div className="timeline">
        {trace.map((a, i) => (
          <button
            key={i}
            aria-pressed={i === v.step}
            onClick={() => set("step", i)}
            data-hit={a.hit || v.mode === 2}
          >
            {page[i]}
            <br />
            {v.mode === 2 || a.hit ? "H" : "M"}
          </button>
        ))}
      </div>
      <Player n={48} i={v.step} set={(x) => set("step", x)} />
      <Stats
        data={{
          Block: current.id,
          "Hit rate":
            fmt(100 * (1 - (v.mode === 2 ? 0 : miss / history.length)), 1) +
            "%",
          Evicted: current.evict ?? "—",
          "Read volume": bytes(io),
          "I/O floor µs": io / (1000 * v.speed),
          Faults: v.mode === 0 ? miss : 0,
        }}
      />
      <code>
        In memory · {v.mode === 2 ? "all blocks" : current.slots.join(" | ")}
      </code>
      <p>
        {
          [
            "Assume one fault per missing block and no warm backing cache. Real page faults can be satisfied without storage.",
            "One explicit read per miss into a managed pool. The OS page cache can add another layer.",
            "Startup I/O excluded. Assumes enough RAM for the whole file.",
            "The engine controls block residency and reuses hits. LFU breaks ties by recency.",
          ][v.mode]
        }{" "}
        H means hit, M means miss. Ignore prefetch, alignment costs and latency.
        With one block less than a sequential working set, LRU can miss on every
        pass. Replay two passes to see why file capacity alone says little about
        throughput.
      </p>
    </>
  );
}
export function Memory({ initial = 0 }: { initial?: number }) {
  const [mode, change] = useState(initial);
  const { v, s, t } = useControls({
    params: 13,
    bits: 4,
    over: 0.5,
    l: 32,
    h: 8,
    d: 128,
    n: 4097,
    b: 1,
    p: 2,
    work: 1,
    ram: 16,
    res: 3,
    layout: 1,
    window: 2048,
    prefix: 128,
  });
  const positions = v.layout === 2 ? Math.min(v.n, v.window) : v.n,
    logical =
      positions * v.b -
      (v.layout === 3 ? (v.b - 1) * Math.min(v.n, v.prefix) : 0),
    slots = v.layout === 1 ? Math.ceil(v.n / 16) * 16 * v.b : logical;
  const cache = kv(v.l, v.h, v.d, slots, v.p, 1),
    weight = memory(v.params * 1e9, v.bits + v.over, 0, 0),
    total = weight + cache + v.work * 1e9,
    available = (v.ram - v.res) * 1e9;
  const parts = [weight, cache, v.work * 1e9, v.res * 1e9],
    labels = ["Weights", "KV", "Workspace", "Reserved"];
  return (
    <>
      <Tabs
        items={["Memory city", "Cache timeline", "Hierarchy", "KV pages"]}
        i={mode}
        set={change}
      />
      {mode === 3 ? (
        <Pages />
      ) : mode === 1 ? (
        <Timeline />
      ) : mode === 2 ? (
        <Hardware />
      ) : (
        <div className="experiment">
          <div>
            {s("params", "Parameters · billions", 80)}
            {s("bits", "Weight bits", 32, 2)}
            {s("over", "Metadata bits / weight", 2, 0, 0.125)}
            {s("n", "Context positions", 65536)}
            {s("b", "Batch", 32)}
            {s("ram", "Capacity GB", 128)}
            {s("res", "System reserve GB", 16, 0)}
            {s("work", "Workspace GB", 12, 0, 0.25)}
          </div>
          <div className="instrument">
            <div className="mono">Memory city · analytical budget</div>
            <svg
              viewBox="0 0 480 214"
              role="img"
              aria-label="Building heights proportional to bytes, scaled to largest category"
            >
              {parts.map((x, i) => {
                const h = (x / Math.max(...parts)) * 145,
                  c = ["#b49aff", "#ffc175", "#62ebd4", "#96acbf"][i];
                return (
                  <g
                    key={i}
                    transform={`translate(${i * 118 + 58},167)`}
                    fill={c}
                  >
                    <path
                      d={`M-44 0v-${h}l44 -17 44 17v${h}l-44 17Z`}
                      fillOpacity=".25"
                      stroke={c}
                    />
                    <path d={`M-44 -${h}l44 17 44 -17 -44 -17Z`} />
                    <path stroke={c} d={`M0 17v-${h}`} />
                    <text y="39" textAnchor="middle" fontSize="13">
                      {labels[i]}
                    </text>
                  </g>
                );
              })}
            </svg>
            <Stats
              data={{
                Weights: bytes(weight),
                KV: bytes(cache),
                Total: bytes(total),
                "After reserve": bytes(available),
                Free: bytes(available - total),
                "Unused slots": slots - logical,
              }}
            />
            {total > available && (
              <p role="alert">
                Over budget by {bytes(total - available)}. Reduce context or
                weights, or investigate repeated I/O in Cache timeline.
              </p>
            )}
            {t("layout", [
              "Contiguous",
              "Paged · 16",
              "Sliding",
              "Shared prefix",
            ])}
            <div className="controls">
              {s("l", "Layers", 96)}
              {s("h", "KV heads · 32 queries¹", 32)}
              {s("d", "Head width", 256, 32, 32)}
              {s("p", "Bytes per KV element", 4)}
              {v.layout === 2 && s("window", "Retain last", 8192)}
              {v.layout === 3 && s("prefix", "Shared positions", 2048)}
            </div>
            <code>
              2 × {v.l} × {v.h} × {v.d} × {slots} × {v.p} = {fmt(cache)} B
            </code>
            <p>
              Slots include all sequences. Shared prefixes count once. Sliding
              changes visible history. ¹ Use 1 for MQA, 8 for GQA or 32 for MHA.{" "}
              {32 % v.h !== 0 &&
                "This KV count would require uneven groups with 32 queries."}{" "}
              Workspace is a user estimate including activations. Excludes
              allocator overhead and cache scales.
            </p>
          </div>
        </div>
      )}
      <Sources names={["PagedAttention", "GQA", "mmap", "GGUF"]} />
    </>
  );
}
const initial = range(32).map(
  (i) => Math.round(175 * Math.sin(i * 4.37)) / (i % 5 ? 250 : 60),
);
const rows = (a: number[], n = 8) =>
  range(a.length / n).map((i) => a.slice(i * n, i * n + n));
export function Quant() {
  const [a, edit] = useState(initial),
    { v, t } = useControls({ format: 4, block: 1, scheme: 0 });
  const block = [4, 8, 16, 32][v.block],
    q = quant(a, v.format, block, !!v.scheme),
    x = range(8).map((i) => [i / 8]),
    pack = q.codes
      .map((n) => (n & ((1 << q.bits) - 1)).toString(2).padStart(q.bits, "0"))
      .join("")
      .match(/.{8}/g);
  return (
    <>
      <p>
        Edit a weight, then inspect its neighbors. An outlier can change the
        rounding step of an entire block. All three views use the same 32
        numbers.
      </p>
      {t("format", formats)}
      {v.format >= 3 && (
        <>
          <div className="mono">Block length</div>
          {t("block", ["4", "8", "16", "32"])}
          {v.format !== 5 && t("scheme", ["Symmetric", "Affine"])}
        </>
      )}
      <div className="trio">
        <Grid
          title="Original"
          a={rows(a)}
          edit={(i, j, x) => edit(a.map((y, k) => (k === 8 * i + j ? x : y)))}
        />
        <Grid title={v.format < 3 ? "Rounded" : "Codes"} a={rows(q.codes)} />
        <Grid title="Reconstructed" a={rows(q.values)} />
      </div>
      <Stats
        data={{
          MSE: q.mse.toExponential(4),
          "Max |error|": q.max.toExponential(4),
          Storage: bytes(q.storage),
          "vs FP32": fmt(100 * (1 - q.storage / 128)) + "% saved",
        }}
      />
      <div className="pair">
        <Grid a={rows(q.errors)} title="Error · reconstructed − original" />
        <Grid
          title="W x · original vs reconstructed"
          a={mul(rows(a), x).map((r, i) => [
            ...r,
            ...mul(rows(q.values), x)[i],
          ])}
        />
      </div>
      <p>
        xᵢ = i / 8, i = 0…7. Products accumulate in JS double precision. Each
        grid uses its own maximum absolute value.
      </p>
      <div className="mono">
        Weight histogram · bins of width 1 from −4 to 4
      </div>
      <div className="hist">
        {range(8).map((i) => {
          const n = a.filter(
            (x) => Math.min(7, Math.floor(x + 4)) === i,
          ).length;
          return (
            <span key={i} style={{ height: 25 + n * 4 }}>
              {n}
            </span>
          );
        })}
      </div>
      {v.format >= 3 ? (
        <>
          <h2 className="subheading">
            Packed payload · first code in high bits
          </h2>
          <code>{pack?.join(" ")}</code>
          <Grid a={[q.scales, q.zeros]} title="Scale / zero point by block" />
          <p>
            q = clamp(round(w / scale) + zero), ŵ = (q − zero) × scale.
            Symmetric uses ±(2ᵇ⁻¹ − 1), including ternary in two bits. Affine
            fits the range including zero. Budget one FP32 scale and, for
            affine, one byte of zero point per block. Signed codes use two’s
            complement.
          </p>
        </>
      ) : (
        <p>
          Finite, bounded inputs rounded to nearest with ties to even. BF16
          keeps fewer fraction bits than FP16 but covers a wider exponent range.
        </p>
      )}
      <Packed x={a} q={q} block={block} />
      <h2 className="subheading">Compare GGUF block storage</h2>
      <p>
        In ggml b5046, Q4_0 packs 32 weights into 16 bytes plus a two-byte scale
        (4.5 bits each). Q8_0 uses 32 + 2 bytes (8.5 bits each). The generic
        experiment above uses its own layout. Lower traffic can be offset by
        unpacking, scaling and less efficient kernels.
      </p>
      <Sources names={["Block layouts · b5046", "GPTQ"]} />
    </>
  );
}
function Attention() {
  const { v, s, t, set } = useControls({
    n: 6,
    d: 4,
    h: 2,
    type: 1,
    mask: 0,
    tile: 2,
    w: 3,
    head: 1,
    row: 2,
  });
  const [edits, change] = useState<Record<string, number>>({});
  const h = 2 ** v.h,
    k = [h, h / 2, 1][v.type],
    idx = Math.min(h - 1, v.head),
    group = Math.floor((idx * k) / h),
    row = Math.min(v.row, v.n - 1);
  const keys = ["Q" + idx, "K" + group, "V" + group];
  const [Q, K, V] = keys.map((key, j) =>
    range(v.n).map((i) =>
      range(v.d).map(
        (d) =>
          edits[[key, i, d].join()] ??
          Math.sin((i + 1) * (d + 1) + j * 4 + Number(key.slice(1))),
      ),
    ),
  );
  const a = attention(Q, K, V, v.mask !== 1, v.mask === 2 ? v.w : 0, v.tile),
    pairs = a.scores.flat().filter(Number.isFinite).length;
  return (
    <>
      <p>
        These editable tensors start from sine waves. Query head {idx} reads KV
        group {group}. Switch heads to see which edits are shared.
      </p>
      {t("type", ["MHA", "GQA", "MQA"])}
      {t("mask", ["Causal", "Full", "Sliding causal"])}
      <div className="controls">
        {s("n", "Sequence", 16, 2)}
        {s("d", "Head dimension", 16, 2)}
        {s("h", "Query heads = 2 to power", 4, 1)}
        {s("tile", "Keys per tile", 16)}
        {v.mask === 2 && s("w", "Window", 16)}
      </div>
      <Channels heads={h} k={k} active={idx} set={(i) => set("head", i)} />
      <Tabs
        items={range(h).map((j) => "Q" + j)}
        i={idx}
        set={(i) => set("head", i)}
      />
      <div className="trio">
        {[Q, K, V].map((m, j) => (
          <Grid
            key={keys[j]}
            title={keys[j]}
            a={m}
            edit={(y, x, val) =>
              change({ ...edits, [[keys[j], y, x].join()]: val })
            }
          />
        ))}
      </div>
      <div className="pair">
        <Grid
          a={a.p}
          title="Select probability row"
          row={row}
          select={(i) => set("row", i)}
        />
        <div>
          <Grid
            title="Scores / masked / probability"
            a={[a.raw[row], a.scores[row], a.p[row]]}
          />
          <Grid title="Dense / tiled output" a={[a.out[row], a.tiled[row]]} />
          <p>
            Selected row max difference ·{" "}
            {Math.max(
              ...a.out[row].map((x, j) => Math.abs(x - a.tiled[row][j])),
            ).toExponential(2)}
          </p>
        </div>
      </div>
      <Stats
        data={{
          "KV heads": k,
          "FP32 KV": bytes(kv(1, k, v.d, v.n, 4, 1)),
          "Dense scores": bytes(4 * h * v.n ** 2),
          "One row tile": bytes(4 * Math.min(v.n, v.tile)),
          "Useful FLOPs": 4 * v.d * pairs * h,
        }}
      />
      <p>
        Count two operations per multiply-add for QKᵀ and AV, skipping masked
        pairs. A dense implementation may still evaluate them. A tiled kernel
        streams key blocks and keeps a running maximum m, denominator and
        weighted sum. When m rises, multiply both accumulators by exp(old m −
        new m) before adding the new tile. This avoids writing the full score
        matrix to device memory. Here both paths retain scores for inspection.
      </p>
      <Tiles a={a} v={V} row={row} tile={v.tile} />
      <p>
        These weights describe value mixing in one head. They cannot by
        themselves explain why the model produced a token.
      </p>
      <Sources names={["FlashAttention", "FlashAttention kernels", "GQA"]} />
    </>
  );
}
function Hardware() {
  const { v, t, s } = useControls({
    system: 2,
    part: 0,
    gb: 100,
    mb: 32,
    lat: 90,
  });
  const paths = [
    "ARM CPU · NEON applies an instruction to several packed values. Registers feed vector arithmetic, with caches serving nearby addresses.",
    "x86 CPU · vector instructions such as AVX2 can update multiple lanes. Cache-friendly packing helps reuse loaded values.",
    "Apple M2 · CPU and GPU share physical memory. Metal can run selected kernels on the GPU. Both compete for bandwidth. Pressure can trigger paging, and synchronization or format changes can still require waits or copies.",
    "Discrete NVIDIA GPU · CUDA groups threads into warps. Adjacent addresses can coalesce into fewer transactions. Resident weights avoid repeated host transfers. Matrix instructions depend on device and type.",
    "Hybrid · keep some layers in host RAM and others in device memory. Transfer activations at boundaries. Launch and synchronization time can dominate small batches.",
  ];
  return (
    <>
      {t("system", ["ARM", "x86", "Apple M2", "NVIDIA GPU", "Hybrid"])}
      <div className="pair">
        <Silicon mode={v.part + 1} />
        <div>
          <p>{paths[v.system]}</p>
          {t("part", ["Tensor", "Compute", "Memory"])}
          <p>
            {
              [
                "Divide output into tiles to reuse input rows and columns.",
                "Stage input tiles in local storage, multiply in parallel and keep partial sums in registers.",
                "Storage → RAM → controller and caches → local tile → registers. A discrete GPU can add a host interconnect and separate VRAM.",
              ][v.part]
            }
          </p>
          {s("gb", "Link GB/s", 2000)}
          {s("lat", "Startup latency ns", 1000)}
          {s("mb", "Transfer MB", 1024)}
          <Stats
            data={{ "One transfer µs": v.lat / 1000 + (v.mb * 1000) / v.gb }}
          />
        </div>
      </div>
      <p>
        Conceptual map. One serial transfer = startup + bytes / bandwidth. Only
        the initial 100 GB/s corresponds to the published M2 memory bandwidth.
        Other values are editable examples. Registers are tiny and close to
        execution, caches trade capacity for reuse, and storage holds far more
        data at much higher access cost.
      </p>
      <Device mode={v.system === 2 ? 2 : v.system >= 3 ? 1 : 0} />
      <Sources names={["Apple M2", "MLX", "CUDA"]} />
    </>
  );
}
export function Performance() {
  const { v, s, t } = useControls({
    p: 7,
    active: 25,
    moe: 0,
    bits: 4.5,
    l: 32,
    h: 8,
    d: 128,
    k: 2,
    prompt: 512,
    out: 64,
    b: 1,
    req: 1,
    ram: 16,
    bw: 100,
    storage: 3,
    tf: 12,
    bu: 70,
    cu: 55,
    hit: 0,
    off: 0,
  });
  const b = Math.min(v.b, v.req),
    P = v.p * 1e9 * (v.moe ? v.active / 100 : 1),
    weights = (P * v.bits) / 8,
    total = (v.p * 1e9 * v.bits) / 8,
    C = (v.tf * 1e12 * v.cu) / 100,
    B = (v.bw * 1e9 * v.bu) / 100,
    per = kv(v.l, v.h, v.d, 1, v.k, b),
    cache = per * (v.prompt + v.out - 1);
  const missing = Math.max(0, total + cache - v.ram * 1e9),
    disk = Math.min(weights, missing) * (1 - v.hit / 100),
    ridge = C / B;
  const phases = [v.prompt, 1].map((n, i) => {
    const context = i ? v.prompt + (v.out - 2) / 2 : 0,
      ops = 2 * P * b * n,
      traffic = weights + per * (n + context),
      r = roof(ops, traffic, C, B);
    return {
      ...r,
      ops,
      traffic,
      n,
      time: Math.max(r.seconds, v.off ? disk / (v.storage * 1e9) : 0),
    };
  });
  const left = Math.min(
      -2,
      ...phases.map((x) => Math.log10(x.intensity)),
      Math.log10(ridge) - 1,
    ),
    right = Math.max(
      5,
      ...phases.map((x) => Math.log10(x.intensity)),
      Math.log10(ridge) + 1,
    ),
    X = (x: number) => 40 + (410 * (Math.log10(x) - left)) / (right - left),
    Y = (y: number) => 200 - (164 * y) / C;
  const valid = !missing || (v.off && cache <= v.ram * 1e9);
  return (
    <>
      <p>
        Performance landscape · idealized projection workload. Controls describe
        a hypothetical system. Raise the batch limit and request count together
        to reuse weights.
      </p>
      <div className="experiment">
        <div>
          {t("moe", ["Dense", "MoE"])}
          {s("p", "Billion parameters", 100)}
          {v.moe === 1 && s("active", "Active %", 100)}
          {s("bits", "Effective weight bits", 16, 2, 0.5)}
          {s("prompt", "Prompt positions", 32768)}
          {s("out", "Output tokens", 2048, 2)}
          {s("b", "Batch limit", 64)}
          {s("req", "Concurrent requests", 64)}
          <details>
            <summary>KV configuration</summary>
            {s("l", "Layers", 128)}
            {s("h", "KV heads", 64)}
            {s("d", "Head dimension", 256, 32, 32)}
            {s("k", "Bytes per element", 4)}
          </details>
        </div>
        <div className="instrument">
          <div className="mono">Effective roof · {fmt(C / 1e12)} TFLOP/s</div>
          <svg
            viewBox="0 0 480 245"
            role="img"
            aria-label="Throughput rises linearly in intensity up to the compute ceiling. Intensity axis logarithmic."
          >
            <path d="M40 20V200H460" stroke="#526575" fill="none" />
            <g fill="#adbfcc" fontSize="11">
              <text x="34" y="41" textAnchor="end">
                100%
              </text>
              <text x="34" y="202" textAnchor="end">
                0
              </text>
              {range(Math.ceil(right) - Math.ceil(left))
                .map((i) => i + Math.ceil(left))
                .filter((i) => i % 2 === 0)
                .map((i) => (
                  <text key={i} x={X(10 ** i)} y="215" textAnchor="middle">
                    1e{i}
                  </text>
                ))}
            </g>
            <polyline
              points={range(201)
                .map((i) => {
                  const x = 10 ** (left + ((right - left) * i) / 200);
                  return X(x) + "," + Y(Math.min(C, B * x));
                })
                .join(" ")}
              fill="none"
              stroke="#8ca4b4"
              strokeWidth="2"
            />
            {phases.map((a, i) => (
              <g key={i} fill={i ? "#ffc175" : "#65ebd4"}>
                <circle cx={X(a.intensity)} cy={Y(a.rate)} r="6" />
                <text
                  x={X(a.intensity) + (i ? -6 : 6)}
                  y={Y(a.rate) - 13}
                  textAnchor="middle"
                  fontSize="13"
                >
                  {i ? "D" : "P"}
                </text>
              </g>
            ))}
            <text
              x="240"
              y="241"
              textAnchor="middle"
              fontSize="13"
              fill="#aec3ce"
            >
              log FLOP/B · ridge {fmt(ridge)}
            </text>
          </svg>
          <Stats
            data={{
              Batch: b,
              Weights: bytes(total),
              "Peak KV": bytes(cache),
              "Working set": bytes(total + cache),
            }}
          />
          <div className="controls">
            {s("ram", "Capacity GB", 256)}
            {s("bw", "Bandwidth GB/s", 3000)}
            {s("tf", "Compute TFLOP/s", 400)}
            {s("bu", "Bandwidth use %", 100)}
            {s("cu", "Compute use %", 100)}
          </div>
          {t("off", ["Resident", "Stream excess"])}
          {v.off === 1 && (
            <>
              {s("storage", "Storage GB/s", 16, 0.5, 0.5)}
              {s("hit", "External cache hit %", 100, 0)}
            </>
          )}
          {!valid && (
            <p role="alert">
              Insufficient capacity. Keep KV resident and stream excess weights
              or raise capacity.
            </p>
          )}
          {phases.map((a, i) => (
            <div key={i}>
              <h2 className="subheading">
                {i ? "D · mean decode step" : "P · prefill"} /{" "}
                {a.time > a.seconds
                  ? "storage"
                  : a.intensity < ridge
                    ? "bandwidth"
                    : "compute"}
              </h2>
              <Stats
                data={{
                  GFLOP: a.ops / 1e9,
                  Traffic: bytes(a.traffic),
                  "FLOP/B": a.intensity,
                  "Compute ms": fmt((a.ops / C) * 1000, 5),
                  "Memory ms": fmt((a.traffic / B) * 1000, 5),
                  "Storage ms": fmt(v.off ? disk / (v.storage * 1e6) : 0, 5),
                  "Floor ms": valid ? fmt(a.time * 1e3) : "—",
                  "Output tok/s ceiling": valid && i ? fmt(b / a.time) : "—",
                }}
              />
            </div>
          ))}
        </div>
      </div>
      <details open>
        <summary>Inspect the model</summary>
        <p>
          Batch = min(concurrency, limit). Count 2 × active parameters × batch ×
          new positions for projections. Assume identical routing, one active
          weight read per batch, KV writes and one history read per decode step.
          Active weights = {bytes(weights)}. Effective memory = {fmt(B / 1e9)}{" "}
          GB/s. KV bytes per batch position = {fmt(per)}. Storage bytes per pass
          = {bytes(v.off ? disk : 0)}. Mean past length = prompt + (output −
          2)/2. The first output comes from prefill. Excludes attention
          arithmetic, other activations, runtime buffers and queueing.
        </p>
        <code>
          I = FLOP / bytes · roof = min(C, B × I) · time ≥ max(FLOP/C, bytes/B,
          storage bytes / storage rate)
        </code>
        <p>
          Streaming assumes excess weights miss at the selected rate with
          perfect overlap. Single-sequence weight-only ceiling = effective
          bandwidth / active weight bytes = {fmt(B / weights)} tok/s. These
          bounds describe the chosen model of traffic, not measured latency.
        </p>
      </details>
      <Sources names={["Roofline"]} />
    </>
  );
}
const Architecture = lazy(() => import("./Explorer"));
function Kernel() {
  const { v, t, set } = useControls({
    mode: 0,
    step: 0,
    vec: 0,
    quant: 0,
    tile: 1,
  });
  const a = rows(initial, 4).slice(0, 4),
    b = a.map((r) => r.slice(0, v.vec ? 1 : 4)),
    w = v.quant ? rows(quant(a.flat(), 4, 4, false).values, 4) : a;
  const order = w.flatMap((r, i) =>
    b[0].flatMap((_, j) => r.map((_, k) => [i, j, k])),
  );
  const tile = 2 ** v.tile;
  const rank = ([i, j, k]: number[]) =>
    v.mode === 0
      ? i * 16 + j * 4 + k
      : v.mode === 1
        ? i * 16 + k * 4 + j
        : Math.floor(i / tile) * 10000 +
          Math.floor(j / tile) * 1000 +
          Math.floor(k / tile) * 100 +
          (i % tile) * 16 +
          (j % tile) * 4 +
          (k % tile);
  order.sort((a, b) => rank(a) - rank(b));
  const out = w.map(() => b[0].map(() => 0)),
    step = Math.min(order.length - 1, v.step);
  order
    .slice(0, step + 1)
    .forEach(([i, j, k]) => (out[i][j] += w[i][k] * b[k][j]));
  const [i, j, k] = order[step];
  return (
    <>
      {t("mode", ["i → j → k", "i → k → j", "Blocked"])}
      {t("tile", ["Tile 1", "Tile 2", "Tile 4"])}
      {t("vec", ["Matrix", "Vector"])}
      {t("quant", ["Original", "INT4 rows"])}
      <div className="trio">
        <Grid a={w} title="A" row={i} />
        <Grid a={b} title="B" row={k} />
        <Grid a={out} title="Accumulated" row={i} />
      </div>
      <code>
        C[{i},{j}] += A[{i},{k}] × B[{k},{j}] = update by{" "}
        {fmt(w[i][k] * b[k][j], 6)}
      </code>
      <Lanes i={i} j={j} k={k} n={b[0].length} tile={tile} />
      <Player n={order.length} i={step} set={(x) => set("step", x)} />
      <p>
        Watch B. Advancing j visits adjacent columns in row-major storage. SIMD
        lanes can update several columns together. A GPU block can share a tile
        and accumulate several outputs per worker. More registers per worker can
        reduce occupancy, the fraction of possible active warps that are
        resident.
      </p>
      <p>
        INT4 mode reconstructs rows before multiplying in JS. A native kernel
        might unpack and scale inside the loop or use integer dot products with
        quantized activations and rescale partial sums.
      </p>
      <Sources names={["CUDA", "Block layouts · b5046"]} />
    </>
  );
}
function Scheduling() {
  const { v, t, s, set } = useControls({
    strategy: 2,
    seed: 23,
    count: 6,
    arrival: 2,
    p: 8,
    o: 8,
    b: 3,
    cap: 32,
    chunk: 3,
    share: 0,
    step: 4,
  });
  const config = (
    <>
      {t("strategy", ["Sequential", "Static batch", "Continuous"])}
      {t("share", ["Private", "Share first token"])}
      <div className="controls">
        {s("seed", "Seed", 9999)}
        {s("count", "Requests", 12, 2)}
        {s("arrival", "Arrival gap", 8, 0)}
        {s("p", "Max prompt", 24)}
        {s("o", "Max output", 24)}
        {s("b", "Batch limit", 8)}
        {s("cap", "Cache slots", 128)}
        {s("chunk", "Prefill chunk", 24)}
      </div>
    </>
  );
  const runs = [0, 1, 2].map((i) => {
    try {
      return schedule(
        i,
        v.seed,
        v.count,
        v.arrival,
        v.p,
        v.o,
        v.b,
        v.cap,
        v.chunk,
        !!v.share,
      );
    } catch {
      return null;
    }
  });
  const run = runs[v.strategy];
  if (!run)
    return (
      <>
        {config}
        <p role="alert">
          A request exceeds available slots. Increase capacity.
        </p>
      </>
    );
  const step = Math.min(v.step, run.time - 1),
    tick = run.ticks[step];
  return (
    <>
      {config}
      <p>
        Q queued · P prefill · D decode · dot inactive. Each column is one
        abstract iteration. Select any column to inspect the batch.
      </p>
      <div className="timeline">
        {run.ticks.map((x, i) => (
          <button
            key={i}
            aria-pressed={step === i}
            onClick={() => set("step", i)}
          >
            {x.lanes.join("\n")}
          </button>
        ))}
      </div>
      <Player i={step} set={(x) => set("step", x)} n={run.time} />
      <Stats
        data={{
          Iteration: step,
          "KV slots used": tick.used,
          "New positions": tick.work,
          Queued: tick.lanes.filter((x) => x === "Q").length,
        }}
      />
      {runs.map(
        (a, i) =>
          a && (
            <p key={i}>
              {["Sequential", "Static", "Continuous"][i]} · {a.time} ticks ·{" "}
              {fmt(sum(a.jobs.map((j) => j.output)) / a.time)} output
              tokens/tick · mean first token{" "}
              {fmt(
                sum(a.jobs.map((j) => j.emissions[0] + 1 - j.arrival)) /
                  v.count,
              )}{" "}
              ticks
            </p>
          ),
      )}
      <p>
        Jobs reserve their maximum cache at admission, in arrival order. Static
        waits for the cohort to finish. Continuous refills free lanes. Each
        active lane processes a prompt chunk or one decode position per tick.
        First output arrives at the end of prefill. Subsequent gaps are one tick
        by construction. Shared mode assumes an identical first position and
        reuses it while another sequence is active. Variable work per tick
        prevents translating these rates to seconds.
      </p>
      <Sources
        names={["vLLM · v0.6.3", "DeepSpeed-FastGen", "PagedAttention"]}
      />
    </>
  );
}
function Spec() {
  const { v, s } = useControls({
    length: 4,
    a: 75,
    d: 1,
    target: 8,
    verify: 10,
    seed: 42,
  });
  const accepted = speculate(v.length, v.a / 100, v.seed),
    n = sum(accepted) + accepted.length;
  return (
    <>
      <p>
        Cost simulation · each round drafts the full width then verifies once. A
        check survives until the first rejection. One correction or bonus token
        completes the round.
      </p>
      <div className="controls">
        {s("length", "Draft length", 12)}
        {s("a", "Acceptance %", 100, 0)}
        {s("d", "Draft cost per token", 20, 0)}
        {s("target", "Target cost per token", 50)}
        {s("verify", "Verify cost per round", 80)}
        {s("seed", "Seed", 9999)}
      </div>
      {accepted.map((x, i) => (
        <div key={i}>
          <code>
            {String(i + 1).padStart(2, "0")} <em>{"✓ ".repeat(x)}</em>
            {x === v.length
              ? "+ bonus"
              : "× " + "· ".repeat(v.length - x - 1) + "→ correction"}
          </code>
        </div>
      ))}
      <Stats
        data={{
          Outputs: n,
          "Baseline cost": n * v.target,
          "Draft + verify": 12 * (v.length * v.d + v.verify),
          Speedup: (n * v.target) / (12 * (v.length * v.d + v.verify)),
        }}
      />
      <p>
        Independent acceptance trials model cost only. Exact speculative
        sampling accepts a draft x from q with probability min(1, p(x)/q(x))
        under target p. On rejection, sample from normalized positive
        differences max(p − q, 0) and discard later guesses. When all pass,
        sample an extra target token. Slow drafts or frequent rejections can
        erase the gain.
      </p>
      <Sources names={["Speculative sampling"]} />
    </>
  );
}
export default function Lab({ id }: { id: number }) {
  const [version, reset] = useState(0),
    View = [
      Architecture,
      Memory,
      Quant,
      Attention,
      Hardware,
      Performance,
      Kernel,
      Scheduling,
      Spec,
    ][id];
  function download() {
    const a = document.createElement("a");
    a.download = "experiment.txt";
    a.href = URL.createObjectURL(
      new Blob([document.querySelector("main")!.innerText], {
        type: "text/plain",
      }),
    );
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 500);
  }
  return (
    <>
      <div className="tabs">
        {id !== 0 && (
          <button onClick={() => reset(version + 1)}>
            <RotateCcw /> Reset
          </button>
        )}
        <button onClick={download}>
          <Download /> Export reading
        </button>
      </div>
      <View key={version} />
    </>
  );
}
