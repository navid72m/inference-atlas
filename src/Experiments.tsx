import { useState } from "react";
import {
  forward,
  embedding,
  range,
  rotate,
  softmax,
  norm,
  transpose,
  mul,
  type Matrix,
} from "./math";
import { moe, feedForward } from "./execution";
import {
  Grid,
  Sources,
  Tabs,
  Slider,
  Player,
  fmt,
  Stats,
  useControls,
} from "./ui";
export function Rotary({ x }: { x: number[] }) {
  const { v, s, set, t } = useControls({ pos: 1, base: 10000, pair: 0 });
  const out = rotate(x, v.pos, v.base);
  return (
    <>
      <div className="pair">
        {[0, 2].map((j, i) => {
          const k = 72 / Math.max(0.001, Math.hypot(x[j], x[j + 1])),
            angle = v.pos / (i ? Math.sqrt(v.base) : 1);
          return (
            <div key={i}>
              <svg
                viewBox="0 0 212 202"
                aria-label={"Pair " + i + " rotated by " + angle + " radians"}
                role="img"
              >
                <circle cx="106" cy="92" r="72" fill="none" stroke="#425361" />
                <path
                  d="M18 92H194M106 5V178"
                  stroke="#405260"
                  strokeDasharray="3 4"
                />
                <path
                  d={`M106 92l${k * x[j]} ${-k * x[j + 1]}`}
                  stroke="#c1a3ff"
                  strokeWidth="2"
                  strokeDasharray="4 3"
                />
                <g
                  style={{
                    transformOrigin: "106px 92px",
                    transform: "rotate(" + -angle + "rad)",
                    transition: "transform .25s",
                  }}
                >
                  <path
                    d={`M106 92l${k * x[j]} ${-k * x[j + 1]}`}
                    stroke="#65ebd4"
                    strokeWidth="2"
                  />
                  <circle
                    cx={106 + k * x[j]}
                    cy={92 - k * x[j + 1]}
                    r="5"
                    fill="#65ebd4"
                  />
                </g>
                <text
                  x="106"
                  y="197"
                  textAnchor="middle"
                  fontSize="13"
                  fill="#dce7ee"
                >
                  Pair {i} · {fmt(angle)} rad
                </text>
              </svg>
            </div>
          );
        })}
      </div>
      <Player n={65} i={v.pos} set={(x) => set("pos", x)} />
      {s("pos", "Position", 64, 0)}
      {s("base", "Frequency base", 30000, 100, 100)}
      {t("pair", ["Pair 0", "Pair 1"])}
      <code>
        θ = {v.pos} / {v.base}^({v.pair * 2}/4) · (x cos θ − y sin θ, x sin θ +
        y cos θ)
      </code>
      <p>
        Dashed input → solid rotation. Each circle uses its own radius scale.
        Pair {v.pair} becomes ({fmt(out[v.pair * 2], 5)},{" "}
        {fmt(out[v.pair * 2 + 1], 5)}). Position enters the query and key paths
        before matching.
      </p>
      <Sources names={["RoFormer"]} />
    </>
  );
}
function Routing() {
  const { v, s, set, t } = useControls({
    n: 6,
    k: 2,
    b: 8,
    cap: 4,
    bias: 1,
    placement: 1,
    row: 0,
  });
  const top = Math.min(v.k, v.n),
    row = Math.min(v.row, v.b - 1),
    inputs = range(v.b).map((i) => norm(embedding[i])),
    run = moe(inputs, v.n, top, v.bias, v.cap),
    current = run.rows[row];
  return (
    <>
      <p>
        Each router logit takes one normalized coordinate, with a configurable
        bias for expert 0. Keep the largest k, admit in token order until
        capacity and renormalize accepted routes. An empty route contributes
        zero. This is a teaching policy.
      </p>
      <div className="controls">
        {s("n", "Experts", 8, 2)}
        <Slider label="Top k" value={top} max={v.n} set={(x) => set("k", x)} />
        {s("bias", "Expert 0 bias", 6, -3, 0.25)}
        {s("b", "Batch size", 24)}
        {s("cap", "Capacity per expert", 24)}
      </div>
      {t("placement", ["One device", "Split across two"])}
      <Player n={v.b} i={row} set={(x) => set("row", x)} />
      <div className="routing">
        <svg
          viewBox="0 0 720 310"
          role="img"
          aria-label={
            "Token " +
            row +
            " admitted by experts " +
            current.parts.map((p) => p.expert).join(", ")
          }
        >
          {run.routes[row].map((p, i) => {
            const y = 23 + (260 * i) / (v.n - 1),
              part = current.parts.find((a) => a.expert === i),
              color = part
                ? "#65ebd4"
                : current.choices.includes(i)
                  ? "#ffc175"
                  : "#415462";
            return (
              <g key={i}>
                <path
                  className={part ? "traceLine" : ""}
                  d={`M120 155 C180 155 180 ${y} 260 ${y}`}
                  stroke={color}
                  strokeWidth={1 + p * 6}
                  strokeDasharray={part ? "5 5" : "none"}
                  fill="none"
                />
                <rect
                  x="260"
                  y={y - 16}
                  height="32"
                  width="197"
                  rx="5"
                  fill="#10202a"
                  stroke={color}
                />
                <text x="273" y={y + 5} fontSize="14" fill="#efffff">
                  E{i} · D{v.placement ? i % 2 : 0} · {fmt(p * 100, 1)}% ·{" "}
                  {part
                    ? "used"
                    : current.choices.includes(i)
                      ? "full"
                      : "idle"}
                </text>
                {part && (
                  <path
                    d={`M457 ${y} C520 ${y} 510 155 605 155`}
                    stroke={color}
                    strokeWidth={part.share * 5}
                    fill="none"
                  />
                )}
              </g>
            );
          })}
          <text x="20" y="160" fill="#adc7d9">
            Token {row}
          </text>
          <text x="612" y="160" fill="#65ebd4">
            Σ wᵢ yᵢ
          </text>
        </svg>
      </div>
      <Grid a={[inputs[row]]} title="Normalized input" />
      {current.parts.map((item) => (
        <Grid
          key={item.expert}
          a={[item.y]}
          title={"E" + item.expert + " × " + fmt(item.share, 4)}
        />
      ))}
      <Grid a={[current.out]} title="Weighted update" />
      <Stats
        data={{
          "Expert weights": 384 * v.n,
          "Resident FP16 bytes": 768 * v.n,
          "Selected weights": 384 * current.parts.length,
          "Token projection FLOPs": 768 * current.parts.length,
          "Nonlocal routes": v.placement
            ? current.parts.filter((a) => a.expert % 2).length
            : 0,
        }}
      />
      <p>
        Batch load / {v.cap} per expert ·{" "}
        {run.load.map((n, i) => "E" + i + " " + n).join(" · ")}. Each 8 → 16 → 8
        SwiGLU expert uses three matrices. Routing fewer tokens saves work while
        all experts may still need resident buffers. Inputs originate on device
        0. The model excludes transport and router costs.
      </p>
      <Sources names={["Sparse experts", "GLU variants"]} />
    </>
  );
}
export default function Experiments({
  expert,
  network,
}: {
  expert: boolean;
  network: boolean;
}) {
  const [i, select] = useState(0),
    [a, edit] = useState(embedding.slice(0, 3).map((r) => r.slice(0, 4))),
    [b, modify] = useState(embedding.slice(4, 8).map((r) => r.slice(0, 4))),
    [step, set] = useState(0);
  if (network) return <Network />;
  if (expert) return <Routing />;
  const options = [
    "RoPE",
    "Matmul",
    "Matvec",
    "Dot",
    "Multiply",
    "Broadcast",
    "Transpose",
    "Reshape",
    "Slice",
    "Concat",
    "RMSNorm",
    "Softmax",
    "Residual",
    "SwiGLU",
  ];
  const y = [
    null,
    b,
    b.map((r) => [r[0]]),
    b[0].map((x) => [x]),
    b.slice(0, 3),
    [b[0]],
    null,
    null,
    null,
    b.slice(0, 3),
    null,
    null,
    b.slice(0, 3),
    b.slice(0, 3),
  ][i];
  const left = i === 3 ? [a[0]] : a;
  const out =
    i === 0
      ? a.map((r, j) => rotate(r, j))
      : i <= 3
        ? mul(left, y!)
        : i === 6
          ? transpose(a)
          : i === 7
            ? [a.flat().slice(0, 6), a.flat().slice(6)]
            : i === 8
              ? a.slice(1).map((r) => r.slice(1))
              : i === 9
                ? a.map((r, j) => r.concat(y![j]))
                : i === 10
                  ? a.map(norm)
                  : i === 11
                    ? a.map(softmax)
                    : a.map((r, j) =>
                        r.map((x, k) =>
                          i === 4
                            ? x * y![j][k]
                            : i === 5
                              ? x + y![0][k]
                              : i === 12
                                ? x + y![j][k]
                                : (x / (1 + Math.exp(-x))) * y![j][k],
                        ),
                      );
  const row = Math.floor(step / out[0].length),
    col = step % out[0].length;
  const replace = (m: Matrix, r: number, c: number, x: number) =>
    m.map((a, j) => (j === r ? a.map((z, k) => (k === c ? x : z)) : a));
  return (
    <>
      <Tabs
        items={options}
        i={i}
        set={(j) => {
          select(j);
          set(0);
        }}
      />
      <div className="pair">
        <Grid
          a={left}
          title="A"
          edit={(r, c, x) => edit(replace(a, r, c, x))}
        />
        {y && (
          <Grid
            a={y}
            title="B"
            edit={(r, c, x) =>
              modify(replace(b, i === 3 ? 0 : r, i === 3 ? r : c, x))
            }
          />
        )}
      </div>
      {i === 0 ? (
        <Rotary x={a[0]} />
      ) : (
        <>
          <code>
            {
              [
                "",
                "A B",
                "A b",
                "a · b",
                "A ⊙ B",
                "A + B[0, :]",
                "Aᵀ",
                "reshape(A, 2, 6)",
                "A[1:, 1:]",
                "[ A ∣ B ]",
                "x / √(mean(x²) + ε)",
                "exp(x − m) / Σ exp(x − m)",
                "A + B",
                "SiLU(A) ⊙ B",
              ][i]
            }
          </code>
          <Grid a={out} row={row} title="Result" />
          <Player n={out.flat().length} i={step} set={set} />
          <p>
            Row-major inspection · Y[{row}, {col}] = {fmt(out[row][col], 7)}.
          </p>
          {i <= 3 && (
            <code>
              {left[row]
                .map((x, j) => "(" + fmt(x) + " × " + fmt(y![j][col]) + ")")
                .join(" + ")}
            </code>
          )}
        </>
      )}
    </>
  );
}
export function Network() {
  const [variant, change] = useState(0),
    [stage, set] = useState(2),
    [row, choose] = useState(2);
  const trace = forward([0, 1, 2]).trace[0],
    x = trace.f[row],
    a = feedForward(trace.res[row], x, variant);
  const names = [
    "Normalized input",
    "Expansion",
    variant === 0 ? "SiLU(G) × U" : variant === 1 ? "ReLU(U)" : "GELU(U)",
    "Down",
    "Add residual",
  ];
  const matrices = [
    [x],
    variant === 0 ? [a.gate, a.up] : [a.up],
    [a.hidden],
    [a.down],
    [a.output],
  ];
  return (
    <>
      <Tabs items={["SwiGLU", "ReLU", "GELU"]} i={variant} set={change} />
      <Tabs items={["The", "sky", "is"]} i={row} set={choose} />
      <p>
        Block 1 after attention. Keep the same up and down weights to isolate
        the activation rule. Only SwiGLU is part of the Atlas Mini trace. GELU
        uses the tanh approximation.
      </p>
      <div className="netStages">
        {matrices.map((m, i) => (
          <button key={i} aria-pressed={i === stage} onClick={() => set(i)}>
            {names[i]}
            <div>
              {m.map((r, k) => (
                <div key={k}>
                  {r.map((v, j) => (
                    <span
                      key={j}
                      style={{
                        opacity: 0.18 + 0.82 * Math.min(1, Math.abs(v)),
                        background: v < 0 ? "#bca0fc" : "#65ebd4",
                      }}
                    />
                  ))}
                </div>
              ))}
            </div>
            {m.length} × {m[0].length}
          </button>
        ))}
      </div>
      <Player n={5} i={stage} set={set} />
      <Grid
        title={stage === 1 && !variant ? "Gate / up" : names[stage]}
        a={matrices[stage]}
      />
      <Stats
        data={{
          "FFN weights": variant ? 256 : 384,
          "Attention weights": 192,
          "FFN bytes · FP32": variant ? 1024 : 1536,
          "Projection FLOPs / token": variant ? 512 : 768,
        }}
      />
      <p>
        Each 8 × 16 or 16 × 8 projection holds 128 weights. A separate gate adds
        another 128. The shortcut carries the unnormalized attention residual
        directly to the final addition.
      </p>
      <Sources names={["GLU variants", "Transformers · v4.49.0"]} />
    </>
  );
}
