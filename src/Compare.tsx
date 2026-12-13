import { useState } from "react";
import { estimate, tiny, mistral, type Config } from "./execution";
import { bytes, Slider, Stats, Sources, Tabs } from "./ui";
import { range } from "./math";
export function Channels({
  heads,
  k,
  active,
  set,
}: {
  heads: number;
  k: number;
  active: number;
  set: (i: number) => void;
}) {
  const group = Math.floor((active * k) / heads);
  return (
    <div className="channels">
      <svg
        viewBox="0 0 500 148"
        role="img"
        aria-label={
          heads +
          " queries grouped into " +
          k +
          " KV heads. Query " +
          active +
          " uses KV " +
          group
        }
      >
        {range(heads).map((i) => {
          const x = ((i + 0.5) * 500) / heads,
            g = Math.floor((i * k) / heads),
            y = ((g + 0.5) * 500) / k;
          return (
            <g key={i} onClick={() => set(i)} style={{ cursor: "pointer" }}>
              <path
                d={`M${x} 36 C${x} 70 ${y} 74 ${y} 116`}
                stroke={g === group ? "#62ebd4" : "#3e586b"}
                strokeWidth={i === active ? 3 : 1}
                fill="none"
              />
              <rect
                x={x - 220 / heads}
                y="9"
                width={440 / heads}
                height="27"
                rx="3"
                fill={
                  i === active ? "#65ebd4" : g === group ? "#316c6d" : "#213641"
                }
              />
              {heads <= 12 && (
                <text
                  x={x}
                  y="27"
                  textAnchor="middle"
                  fontSize="12"
                  fill={i === active ? "#09252a" : "#cae9e9"}
                >
                  Q{i}
                </text>
              )}
            </g>
          );
        })}
        {range(k).map((i) => (
          <g key={i}>
            <rect
              x={((i + 0.06) * 500) / k}
              y="114"
              width={440 / k}
              height="28"
              fill={i === group ? "#f7bd75" : "#755e48"}
              rx="3"
            />
            {k <= 10 && (
              <text
                y="133"
                fontSize="13"
                textAnchor="middle"
                x={((i + 0.5) * 500) / k}
                fill={i === group ? "#101b24" : "white"}
              >
                KV{i}
              </text>
            )}
          </g>
        ))}
      </svg>
      <small>
        Q{active} → KV{group} · {heads / k} queries per group ·{" "}
        {Math.round((1 - k / heads) * 1000) / 10}% less KV than MHA
      </small>
    </div>
  );
}
function Sheet({ start, label }: { start: Config; label: string }) {
  const [c, patch] = useState(start),
    [head, select] = useState(0);
  const valid = c.h % c.k === 0 && c.d % c.h === 0 && (c.d / c.h) % 2 === 0;
  const m = valid ? estimate(c) : null;
  function field(
    key: keyof Config,
    name: string,
    max: number,
    min = 1,
    step = 1,
  ) {
    return (
      <Slider
        label={name}
        value={c[key]}
        max={max}
        min={min}
        step={step}
        set={(x) =>
          patch({
            ...c,
            [key]: x,
            ...(key === "e" ? { a: Math.min(c.a, x) } : {}),
          })
        }
      />
    );
  }
  return (
    <div className="configSheet">
      <div className="mono">
        {label} ·{" "}
        {c === tiny
          ? "TinyLlama Chat v1.0"
          : c === mistral
            ? "Mistral 7B v0.1"
            : "Custom decoder"}
      </div>
      <Tabs
        items={["TinyLlama", "Mistral", "MoE example"]}
        i={c === tiny ? 0 : c === mistral ? 1 : -1}
        set={(i) => patch([tiny, mistral, { ...tiny, e: 8, a: 2 }][i])}
      />
      <div className="layerCount" aria-label={c.l + " transformer layers"}>
        {range(c.l).map((i) => (
          <span key={i} />
        ))}
      </div>
      <Tabs
        items={["MHA", "GQA", "MQA"]}
        i={c.k === 1 ? 2 : c.k === c.h ? 0 : 1}
        set={(i) =>
          patch({ ...c, k: [c.h, Math.max(2, Math.floor(c.h / 4)), 1][i] })
        }
      />
      {m ? (
        <>
          <Channels
            heads={c.h}
            k={c.k}
            active={Math.min(head, c.h - 1)}
            set={select}
          />
          <Slider
            label="Isolate query"
            value={Math.min(head, c.h - 1)}
            min={0}
            max={c.h - 1}
            set={select}
          />
          <Stats
            data={{
              Parameters: m.total,
              "Active subset": m.active,
              "Raw weights": bytes(m.weight),
              "FP16 KV": bytes(m.cache),
              "Decode GFLOPs": m.ops / 1e9,
              "K projection": c.d + " × " + m.hd * c.k,
            }}
          />
          <code>
            {c.l} × [ Q {c.h} × {m.hd} · KV {c.k} × {m.hd} · {c.a}/{c.e} FFN{" "}
            {c.d} → {c.f} → {c.d} ]
          </code>
        </>
      ) : (
        <p role="alert">
          Use equal groups. Query heads must divide hidden width into even
          pairs, and KV heads must divide query heads.
        </p>
      )}
      <div className="controls">
        {field("l", "Layers", 80)}
        {field("n", "Context", 131072)}
        {field("h", "Query heads", 64, 4, 4)}
        {field("k", "KV heads", 64)}
        {field("bits", "Weight bits", 32, 2)}
        {field("window", "Window · 0 full", 32768, 0, 128)}
        {field("e", "Experts per layer", 64)}
        {field("a", "Active experts", Math.max(1, c.e))}
      </div>
      <details>
        <summary>Tensor dimensions</summary>
        {field("d", "Hidden width", 8192, 256, 256)}
        {field("f", "FFN width", 32768, 256, 256)}
        {field("vocab", "Vocabulary", 128000, 1000, 1000)}
      </details>
    </div>
  );
}
export default function Compare() {
  return (
    <>
      <div className="pair">
        <Sheet label="A" start={tiny} />
        <Sheet label="B" start={mistral} />
      </div>
      <p>
        Published dimensions with illustrative sequence lengths and 16-bit
        storage. Edits define hypothetical decoders. Each block has two
        normalization gains, Q/K/V and output matrices, and three projections
        per gated expert. The optional router has hidden width × expert count
        parameters. Counts include both untied vocabulary tables. Active subset
        includes all shared weights. The sliding window retains at most W
        positions including the current one.
      </p>
      <p>
        One decode step counts two FLOPs per multiply-add in active projections,
        routing, attention products over retained positions, and the language
        head. Omits normalization, nonlinearities and cache management. Storage
        excludes metadata.
      </p>
      <Sources
        names={[
          "TinyLlama 1.1B Chat v1.0",
          "Mistral 7B v0.1",
          "GQA",
          "Sparse experts",
        ]}
      />
    </>
  );
}
