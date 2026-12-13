import { useState } from "react";
import {
  range,
  online,
  type Matrix,
  type TileState,
  type attention,
} from "./math";
import { pageHistory, type quant } from "./sim";
import { Tabs, Grid, Player, Stats, Slider, fmt, bytes, Sources } from "./ui";
import { Floats } from "./Diagrams";
import "./explorer.css";
export function Tiles({
  a,
  v,
  row,
  tile,
}: {
  a: ReturnType<typeof attention>;
  v: Matrix;
  row: number;
  tile: number;
}) {
  const [step, seek] = useState(0),
    [cap, budget] = useState(256);
  const n = v.length,
    d = v[0].length,
    parts: TileState[] = [];
  online(a.scores[row], v, tile, (t) => parts.push(t));
  const i = Math.min(step, parts.length - 1),
    t = parts[i],
    start = i * tile,
    len = Math.min(tile, n - start);
  const peak = 4 * (2 * d + 2 * Math.min(n, tile) * d + Math.min(n, tile) + 2);
  return (
    <div className="experimentPad">
      <h2>Inside online softmax</h2>
      <p>
        Query {row} · scan the keys from left to right. Each tile updates a
        running maximum m, denominator ℓ and unnormalized weighted sum. A later,
        larger score rescales all earlier contributions.
      </p>
      <div className="slotRow">
        {a.scores[row].map((score, j) => (
          <button
            key={j}
            aria-pressed={i === Math.floor(j / tile)}
            onClick={() => seek(Math.floor(j / tile))}
          >
            K{j} · {fmt(score, 2)}
          </button>
        ))}
      </div>
      <Player i={i} n={parts.length} set={seek} />
      <Stats
        data={{
          "First key": start,
          "Last key": start + len - 1,
          m: fmt(t.m, 6),
          ℓ: fmt(t.z, 6),
          Rescale:
            i && Number.isFinite(t.m) ? Math.exp(parts[i - 1].m - t.m) : 0,
        }}
      />
      <Grid
        title="Tile contributions · final probabilities × V"
        a={v
          .slice(start, start + len)
          .map((r, j) => r.map((x) => x * a.p[row][start + j]))}
      />
      {t.z > 0 && (
        <Grid
          title="Running sum / normalized so far / full result"
          a={[t.acc, t.acc.map((x) => x / t.z), a.out[row]]}
        />
      )}
      <Slider
        label="Local budget · bytes"
        value={cap}
        min={32}
        max={4096}
        step={32}
        set={budget}
      />
      <Stats
        data={{
          "Tile workspace": bytes(peak),
          "Local fit": peak <= cap ? "Yes" : "Over budget",
          "Dense score payload": bytes(4 * n * n),
          "Dense intermediate traffic": bytes(16 * n * n),
          "Tiled intermediate traffic": "0 B",
        }}
      />
      <small>
        Illustrative FP32, one head. Workspace includes Q, running output, a K/V
        tile, one score tile and two statistics. Dense traffic writes and reads
        both scores and probabilities once. Tiling keeps these intermediates
        local if the tile fits. Counts exclude Q/K/V and output transfers and
        assume no spills. Dense pair work remains quadratic. This JS comparison
        retains both paths for inspection.
      </small>
    </div>
  );
}
export function Pages() {
  const [i, seek] = useState(6),
    [mode, map] = useState(1),
    [b, choose] = useState(0),
    [sel, pick] = useState(0);
  const block = b ? 4 : 2,
    list = pageHistory(block),
    f = list[i],
    pages = new Set(
      f.rows.flatMap((x) => x.slots.map((s) => Math.floor(s / block))),
    ),
    used = f.pool.filter(Boolean).length;
  const p = Math.min(sel, f.pool.length - 1);
  return (
    <>
      <h2>Page table replay</h2>
      <p>
        Requests A and B arrive, interleave and complete. C takes the first
        available physical pages. One cell here represents the K and V payload
        of one position across all layers.
      </p>
      <Tabs items={["2 slots", "4 slots"]} i={b} set={choose} />
      <Tabs items={["Logical order", "Physical pool"]} i={mode} set={map} />
      <div className="experimentPad">
        <div className="mono">
          {f.event.startsWith("-")
            ? "Release " + f.event[1]
            : "Append to " + f.event}
        </div>
        <Player i={i} n={list.length} set={seek} />
        {mode ? (
          <div className="pagePool">
            {range(16 / block).map((j) => (
              <div key={j}>
                <small>Physical {j}</small>
                {range(block).map((o) => {
                  const k = j * block + o;
                  return (
                    <button
                      key={k}
                      aria-pressed={p === k}
                      onClick={() => pick(k)}
                    >
                      {f.pool[k] || (pages.has(j) ? "slack" : "free")}
                    </button>
                  );
                })}
              </div>
            ))}
          </div>
        ) : (
          f.rows.map((x) => (
            <div key={x.label} className="slotRow">
              {x.slots.map((pos, j) => (
                <button
                  key={j}
                  onClick={() => pick(pos)}
                  aria-pressed={pos === p}
                >
                  {x.label}
                  {j}
                </button>
              ))}
            </div>
          ))
        )}
        <p>
          Physical page {Math.floor(p / block)}, offset {p % block} ·{" "}
          {f.pool[p]
            ? f.pool[p] +
              " position " +
              f.rows.find((x) => x.label === f.pool[p])!.slots.indexOf(p)
            : "empty"}
        </p>
        {f.rows.map((x) => (
          <p key={x.label}>
            {x.label} ·{" "}
            {x.slots
              .filter((_, j) => !(j % block))
              .map(
                (x, i) =>
                  "logical " + i + " → physical " + Math.floor(x / block),
              )
              .join(" · ")}
          </p>
        ))}
        <Stats
          data={{
            Used: used,
            "Allocated slots": pages.size * block,
            Slack: pages.size * block - used,
            "Free pages": 16 / block - pages.size,
          }}
        />
      </div>
      <p>
        Live pages stay allocated until request completion. No prefix sharing or
        preemption in this example. Physical order is one possible allocator
        decision.
      </p>
      <Sources names={["PagedAttention"]} />
    </>
  );
}
export function Packed({
  x,
  q,
  block,
}: {
  x: number[];
  q: ReturnType<typeof quant>;
  block: number;
}) {
  const [i, set] = useState(0),
    [bit, inspect] = useState(0);
  const group = Math.floor(i / block),
    n = q.bits;
  const binary = (j: number) =>
    (q.codes[j] & ((1 << n) - 1)).toString(2).padStart(n, "0");
  const start = (Math.floor((i * n) / 8) * 8) / n;
  return (
    <div className="experimentPad">
      <h2 className="subheading">Follow one weight</h2>
      <Player n={x.length} i={i} set={set} />
      <code>
        W[{Math.floor(i / 8)}, {i % 8}] = {fmt(x[i], 7)} → {fmt(q.values[i], 7)}
      </code>
      <Floats value={x[i]} />
      {q.scales.length > 0 && (
        <>
          <p>
            Code {q.codes[i]} · block {group} · FP32 scale{" "}
            {fmt(q.scales[group], 7)} · zero point {q.zeros[group]}
          </p>
          <div className="bits">
            {[
              ...range(8 / n)
                .map((j) => binary(start + j))
                .join(""),
            ].map((val, j) => (
              <button
                key={j}
                aria-pressed={j === bit}
                onClick={() => inspect(j)}
                style={{
                  color:
                    Math.floor(j / n) + start === i ? "#ffc175" : "#c79af9",
                }}
              >
                {val}
              </button>
            ))}
          </div>
          <small>
            Byte {Math.floor((i * n) / 8)}, bit {7 - bit} belongs to weight{" "}
            {start + Math.floor(bit / n)}. Amber digits identify the current
            code, most significant bit first.
          </small>
          <p>
            Partial dot product for this row through column {i % 8} ·{" "}
            {fmt(
              q.values
                .slice(i - (i % 8), i + 1)
                .reduce((a, b, j) => a + (b * j) / 8, 0),
              7,
            )}
            . Conceptually unpack one code, subtract zero point, multiply by
            scale and accumulate with xⱼ = j / 8.
          </p>
        </>
      )}
      <p>Reconstruction error · {q.errors[i].toExponential(4)}</p>
    </div>
  );
}
export function Lanes({
  i,
  j,
  k,
  n,
  tile,
}: {
  i: number;
  j: number;
  k: number;
  n: number;
  tile: number;
}) {
  const [mode, view] = useState(0);
  const traffic =
    4 * (16 * Math.ceil(n / tile) + 4 * n * Math.ceil(4 / tile) + 4 * n);
  return (
    <div className="experimentPad">
      <Tabs items={["Memory", "CPU · SIMD", "GPU tile"]} i={mode} set={view} />
      <div className="laneMap">
        {[16, 4 * n, 4 * n].map((len, z) => (
          <div key={z}>
            <small>{"ABC"[z]} · FP32</small>
            <div
              style={{ gridTemplateColumns: "repeat(" + (z ? n : 4) + ",1fr)" }}
            >
              {range(len).map((p) => {
                const r = Math.floor(p / (z ? n : 4)),
                  c = p % (z ? n : 4),
                  hit = p === [4 * i + k, k * n + j, i * n + j][z];
                const selected =
                  mode === 2
                    ? Math.floor(r / tile) ===
                        Math.floor((z === 1 ? k : i) / tile) &&
                      Math.floor(c / tile) === Math.floor((z ? j : k) / tile)
                    : mode === 1 && z > 0 && r === (z === 1 ? k : i);
                return (
                  <span
                    key={p}
                    className={hit ? "now" : selected ? "reuse" : ""}
                  >
                    {4 * p}
                  </span>
                );
              })}
            </div>
          </div>
        ))}
      </div>
      <p>
        {
          [
            "Offsets in bytes from each buffer base. The active cells identify one multiply-add.",
            "A scalar from A can be broadcast across adjacent output columns. Each SIMD lane updates a distinct column.",
            "Each conceptual worker accumulates one element of the C tile, reusing staged A and B tiles. Finish the inner dimension before storing.",
          ][mode]
        }
      </p>
      <Stats
        data={{
          "Naive bytes": 4 * (2 * 16 * n + 4 * n),
          "Blocked bytes": traffic,
          "Blocked FLOP/B": (32 * n) / traffic,
        }}
      />
      <small>
        One FP32 load per input tile element per output tile, one store per
        result, no cross-tile cache hits. Naive reads both operands per product.
        INT4 mode here models already reconstructed FP32 inputs.
      </small>
    </div>
  );
}
