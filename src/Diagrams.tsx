import { useState } from "react";
import { range, type Matrix } from "./math";
import { type EventNode } from "./execution";
import { Player, Tabs, fmt, Stats } from "./ui";
const colors = ["#68ecda", "#bca0fc", "#ffca82", "#88c6ff"];
export function Block({
  index,
  on,
}: {
  index: number;
  on: (i: number) => void;
}) {
  const boxes: [number, number, number, string, number][] = [
    [0, 330, 25, "RMSNorm", 0],
    [1, 170, 83, "Query", 0],
    [2, 330, 83, "Key", 1],
    [3, 490, 83, "Value", 2],
    [4, 170, 141, "Rotate Q", 0],
    [5, 330, 141, "Rotate K", 1],
    [6, 225, 205, "Head A", 3],
    [10, 435, 205, "Head B", 3],
    [14, 330, 262, "Join heads", 3],
    [15, 330, 320, "Project", 1],
    [16, 330, 378, "Add", 0],
    [17, 330, 436, "RMSNorm", 0],
    [18, 235, 494, "Gate", 1],
    [19, 425, 494, "Up", 1],
    [20, 330, 552, "SwiGLU", 2],
    [21, 330, 610, "Down", 1],
    [22, 330, 668, "Add", 0],
  ];
  return (
    <svg
      viewBox="0 0 660 698"
      className="blockMap"
      role="group"
      aria-label="Pre-normalized decoder block with two residual shortcuts. Select a node for its calculation."
    >
      <g stroke="#537988" strokeWidth="1.6" fill="none">
        <path d="M330 44V83 M170 141V54H490V170H225V205 M330 83V170 M170 141V177H435V205 M490 170H435 M225 205V233H435V205 M330 233V465 M235 494V465H425V523H235V494 M330 523V668" />
        <path
          stroke="#65ebd4"
          strokeDasharray="6 5"
          d="M330 0H56V378H264 M330 399H56V668H264"
          className="traceLine"
        />
      </g>
      <text
        x="36"
        y="288"
        transform="rotate(-90 36 288)"
        fill="#65ebd4"
        fontFamily="monospace"
        fontSize="15"
      >
        RESIDUAL STREAM
      </text>
      <text fill="#ffca82" x="510" y="160" fontSize="14">
        → KV
      </text>
      {boxes.map(([id, x, y, label, c]) => {
        const active =
          index === id ||
          (id === 6 && index >= 6 && index < 10) ||
          (id === 10 && index >= 10 && index < 14);
        return (
          <g
            key={id}
            role="button"
            tabIndex={0}
            aria-label={label + " step " + (id + 1)}
            aria-pressed={active}
            className="plateLabel"
            onClick={() => on(id)}
            onKeyDown={(e) => {
              if (e.key === "Enter" || e.key === " ") {
                e.preventDefault();
                on(id);
              }
            }}
          >
            <rect
              x={x - 68}
              y={y - 20}
              width="136"
              height="40"
              rx="6"
              fill={active ? colors[c] : "#10212d"}
              stroke={colors[c]}
              strokeOpacity={active ? 1 : 0.62}
            />
            <text
              x={x}
              y={y + 6}
              fontSize="17"
              fill={active ? "#071217" : colors[c]}
              textAnchor="middle"
            >
              {label}
            </text>
          </g>
        );
      })}
    </svg>
  );
}
export function Heat({
  m,
  row,
  col,
  on,
  title,
}: {
  m: Matrix;
  row: number;
  col: number;
  on: (r: number, c: number) => void;
  title: string;
}) {
  const max = Math.max(...m.flat().filter(Number.isFinite).map(Math.abs), 1e-8);
  return (
    <div className="heat">
      <span>
        {title} · {m.length} × {m[0].length}
      </span>
      <div className="heatWrap">
        <div
          style={{
            display: "grid",
            gridTemplateColumns:
              "repeat(" + m[0].length + ", minmax(48px,1fr))",
            gap: 3,
          }}
        >
          {m.map((r, i) =>
            r.map((x, j) => (
              <button
                key={i + "," + j}
                aria-label={title + " [" + i + ", " + j + "] " + x}
                aria-pressed={row === i && col === j}
                onClick={() => on(i, j)}
                style={{
                  borderColor:
                    (row === -1 && col === j) || (col === -1 && row === i)
                      ? "#65ebd4"
                      : undefined,
                  background: Number.isFinite(x)
                    ? "rgba(" +
                      (x < 0 ? "168,130,255" : "71,230,204") +
                      "," +
                      (0.085 + (0.35 * Math.abs(x)) / max) +
                      ")"
                    : "#202631",
                }}
              >
                {Number.isFinite(x) ? fmt(x, 2) : "−∞"}
              </button>
            )),
          )}
        </div>
      </div>
    </div>
  );
}
export function Detail({
  node: e,
  r,
  c,
}: {
  node: EventNode;
  r: number;
  c: number;
}) {
  const [k, step] = useState(0),
    x = e.input[r],
    b = e.operand;
  if (b && (e.kind === "gemm" || e.kind === "scores")) {
    const products = x.map((a, i) => a * b[i][c]),
      i = Math.min(k, x.length - 1),
      sum = products.slice(0, i + 1).reduce((a, y) => a + y, 0);
    return (
      <>
        <div className="terms">
          {products.map((v, j) => (
            <button key={j} aria-pressed={i === j} onClick={() => step(j)}>
              <span>{fmt(x[j], 3)}</span>×<span>{fmt(b[j][c], 3)}</span>
              <strong>{fmt(v, 3)}</strong>
            </button>
          ))}
        </div>
        <Player n={products.length} i={i} set={step} />
        <p>
          Row {r} meets column {c}. Sum through term {i + 1} ={" "}
          <em>{fmt(sum, 6)}</em>
          {e.kind === "scores" ? " · divide the full sum by 2 to scale." : ""}
        </p>
      </>
    );
  }
  const a = x?.[c],
    z = b?.[r]?.[c];
  return (
    <p>
      {e.kind === "gate"
        ? fmt(a) + " × sigmoid(" + fmt(a) + ") × " + fmt(z!)
        : e.kind === "add"
          ? fmt(a) + " + " + fmt(z!)
          : e.kind === "norm"
            ? fmt(a) +
              " ÷ " +
              fmt(
                Math.sqrt(
                  x.reduce((s, v) => s + v * v, 0) / x.length + 0.00001,
                ),
                6,
              )
            : e.kind === "softmax"
              ? "Row maximum " +
                fmt(Math.max(...x)) +
                " · probability mass " +
                fmt(e.output[r].reduce((a, b) => a + b, 0))
              : e.detail}
    </p>
  );
}
export function Floats({ value }: { value: number }) {
  const buf = new DataView(new ArrayBuffer(4));
  buf.setFloat32(0, value, true);
  const bits = buf.getUint32(0, true).toString(2).padStart(32, "0");
  const [bit, set] = useState(0);
  return (
    <>
      <div className="bits">
        {[...bits].map((x, i) => (
          <button
            key={i}
            aria-label={"Bit " + (31 - i) + ", " + x}
            onClick={() => set(i)}
            aria-pressed={bit === i}
            style={{ color: colors[i === 0 ? 2 : i < 9 ? 1 : 0] }}
          >
            {x}
          </button>
        ))}
      </div>
      <small>
        Bit {31 - bit} ·{" "}
        {bit === 0 ? "sign" : bit < 9 ? "exponent" : "fraction"} · {bits[bit]}
      </small>
      <code>
        {range(4)
          .map((i) => buf.getUint8(i).toString(16).padStart(2, "0"))
          .join(" ")}
      </code>{" "}
      <small>
        FP32 bytes · low address first · rounded value{" "}
        {String(buf.getFloat32(0, true))}
      </small>
    </>
  );
}
export function Device({
  mode = 0,
  kind = "gemm",
  reads,
  writes,
}: {
  mode?: number;
  kind?: string;
  reads?: number;
  writes?: number;
}) {
  const [i, set] = useState(2),
    [data, pick] = useState(0);
  const cpu = mode === 0,
    shared = mode === 2;
  const stages = [
    "SSD",
    shared ? "Unified RAM" : "Host RAM",
    cpu ? "Memory controller" : shared ? "Shared controller" : "PCIe → VRAM",
    cpu ? "CPU caches" : "GPU L2",
    cpu ? "SIMD registers" : "Shared memory",
    cpu ? "CPU lanes" : "GPU workers",
    "Output buffer",
  ];
  const notes = [
    "Model storage. A warm inference step can reuse resident weights without accessing the SSD.",
    shared
      ? "Metal and CPU tasks can address shared physical pages. Contention, synchronization and paging still matter."
      : "The OS manages these pages. A discrete device can maintain its own copy.",
    cpu
      ? "The controller schedules DRAM requests."
      : shared
        ? "CPU and GPU share available bandwidth."
        : "Copy weights once if they fit. The link is not normally traversed for every multiply.",
    "Reusing cache lines avoids repeated main-memory reads.",
    cpu
      ? "Keep a vector of independent partial sums close to the arithmetic units."
      : "Stage tiles for cooperating threads. Per-thread registers can hold partial sums.",
    cpu
      ? "A SIMD instruction operates on multiple elements. ARM NEON is one implementation."
      : "Workers cooperate in groups. Register use can limit the number of groups resident at once.",
    "The next graph node consumes this buffer. Fusion may keep the result local.",
  ];
  return (
    <>
      <Tabs
        items={["Weights", "Activations", "KV entries", "Result"]}
        i={data}
        set={pick}
      />
      <svg viewBox="0 0 640 390" role="img" aria-label={stages.join(" to ")}>
        {stages.map((label, j) => {
          const y = 32 + j * 54,
            col = colors[[1, 0, 2, 3][data]],
            active = i === j;
          return (
            <g
              key={j}
              transform={"translate(0 " + y + ")"}
              onClick={() => set(j)}
              style={{ cursor: "pointer" }}
            >
              <path
                d="M80 0l120 -20 120 20v10l-120 20 -120 -20Z"
                fill={active ? "#23494b" : "#122332"}
                stroke={active ? col : "#537081"}
              />
              {range(j === 5 ? 12 : 6).map((k) => (
                <path
                  key={k}
                  transform={`translate(${110 + k * (j === 5 ? 9 : 18)} ${-2 - k * (j === 5 ? 1.5 : 3)})`}
                  d="M0 0l77 13"
                  stroke={active ? col : "#68949c"}
                  strokeWidth={active ? 4 : 2}
                />
              ))}
              <path d="M320 4h52" stroke="#79939f" />
              <text
                x="390"
                y="10"
                fontSize="18"
                fill={active ? col : "#cbdbe0"}
              >
                {label}
              </text>
            </g>
          );
        })}
        <path
          className="traceLine"
          d={
            data === 3
              ? "M52 302V359"
              : data === 0
                ? "M52 32V302"
                : "M52 86V302"
          }
          stroke={colors[[1, 0, 2, 3][data]]}
          strokeWidth="3"
          strokeDasharray="5 5"
        />
      </svg>
      <Tabs items={stages} i={i} set={set} />
      <p>{notes[i]}</p>
      {reads !== undefined && (
        <>
          <code>
            Graph → {kind} →{" "}
            {cpu ? "vector loop" : shared ? "Metal dispatch" : "GPU dispatch"}
          </code>
          <Stats data={{ "Read bytes": reads, "Write bytes": writes! }} />
        </>
      )}
      <small>
        Conceptual data path. Includes staging options, not a measured memory
        trace.
      </small>
    </>
  );
}
export function CacheSlices({
  rows,
  lengths,
  select,
  active,
}: {
  rows: { k: Matrix; v: Matrix }[];
  lengths: number[];
  select: (i: number) => void;
  active: number;
}) {
  const [pos, pick] = useState(0),
    [part, side] = useState(0),
    [d, coord] = useState(0);
  const layer = Math.min(active, rows.length - 1),
    p = Math.min(pos, Math.max(0, lengths[layer] - 1));
  const count = rows[0].k.length,
    width = rows[0].k[0].length,
    values = part ? rows[layer].v : rows[layer].k;
  return (
    <>
      <Tabs items={["K · rotated keys", "V · values"]} i={part} set={side} />
      <div className="cacheSlices">
        <svg
          width={Math.max(count * 46 + 144, 420)}
          height={rows.length * 58 + 52}
          role="img"
          aria-label={
            "Cache slices · " +
            rows.length +
            " layers with " +
            lengths.join(", ") +
            " populated positions and " +
            width +
            " channels each"
          }
        >
          {rows.map((row, l) => (
            <g key={l} transform={`translate(8 ${58 * l + 15})`}>
              <text
                x="0"
                y="22"
                fill={l === layer ? "#65ebd4" : "#c4cfd8"}
                fontSize="13"
              >
                Layer {l + 1}
              </text>
              {range(count).map((j) => {
                const valid = j < lengths[l],
                  chosen = layer === l && p === j;
                return (
                  <g
                    key={j}
                    transform={`translate(${95 + j * 46} 0)`}
                    onClick={() => {
                      select(l);
                      pick(j);
                    }}
                    style={{ cursor: "pointer" }}
                  >
                    {range(width)
                      .reverse()
                      .map((k) => (
                        <g
                          key={k}
                          transform={"translate(0 " + 6 * (width - 1 - k) + ")"}
                        >
                          <path
                            d="M0 9 18 0 36 9v4L18 22 0 13Z"
                            fill={valid ? "#503925" : "#13202b"}
                            stroke={chosen ? "#fff2cb" : "#536373"}
                          />
                          <path
                            d="M0 9 18 0 36 9 18 18Z"
                            fill={
                              valid ? (part ? "#ffaa64" : "#bf9bff") : "#1c2d36"
                            }
                            fillOpacity={
                              valid
                                ? Math.min(
                                    1,
                                    0.3 +
                                      Math.abs((part ? row.v : row.k)[j][k]) *
                                        0.55,
                                  )
                                : 0.2
                            }
                            stroke={
                              valid && chosen && d === k ? "white" : "none"
                            }
                          />
                        </g>
                      ))}
                    {l === rows.length - 1 && (
                      <text
                        x="18"
                        y="61"
                        textAnchor="middle"
                        fill="#99abc0"
                        fontSize="12"
                      >
                        {j}
                      </text>
                    )}
                  </g>
                );
              })}
            </g>
          ))}
        </svg>
      </div>
      <Tabs items={rows.map((_, i) => "L" + (i + 1))} i={layer} set={select} />
      {lengths[layer] ? (
        <>
          <Tabs
            items={range(lengths[layer]).map((i) => "P" + i)}
            i={p}
            set={pick}
          />
          <Tabs items={range(width).map((i) => "d" + i)} i={d} set={coord} />
          <code>
            {part ? "V" : "K"}[layer {layer + 1}, position {p}, KV head 0, d{d}]
            = {fmt(values[p][d], 8)}
          </code>
        </>
      ) : (
        <p>Empty layer. Advance to its rotated key to populate the cache.</p>
      )}
      <small>
        One slab per coordinate. Brightness encodes absolute magnitude. Empty
        cells have no committed value. Atlas Mini uses one shared KV head.
      </small>
    </>
  );
}
