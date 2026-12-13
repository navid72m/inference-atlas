import { syncPage } from "./pages";
import { lazy, Suspense, useRef, useEffect, useState, useMemo } from "react";
import { ArrowRight, ArrowLeft, Bookmark } from "lucide-react";
import { chapters, labs } from "./content";
import { embedding, tokenize, vocab, replay, type Matrix, kv } from "./math";
import {
  Grid,
  Tabs,
  Stats,
  Player,
  Sources,
  fmt,
  bytes,
  useControls,
} from "./ui";
import { Silicon } from "./art";
const names = [
  "Input",
  "Token IDs",
  "Embedding",
  "Attention",
  "Logits",
  "Output",
];
function FlightMap({
  stage,
  frame,
  set,
}: {
  stage: number;
  frame: ReturnType<typeof replay>[number];
  set: (i: number) => void;
}) {
  const labels = ["IDs", "Vector", "Mix", "Scores", "Draw"];
  const values = [
    frame.ids,
    embedding[frame.ids[0]],
    frame.trace[0].heads[0].p.at(-1)!,
    frame.logits,
    frame.distribution,
  ];
  return (
    <div className="flightMap">
      <svg
        viewBox="0 0 520 136"
        role="img"
        aria-label="First token embedding and final query of head A in layer one, then final scores and selected output. Bar heights show relative magnitude within each group."
      >
        {values.map((row, i) => {
          const peak = Math.max(0.001, ...row.map(Math.abs)),
            n = row.length;
          return (
            <g
              key={i}
              transform={"translate(" + (i * 107 + 5) + " 5)"}
              opacity={stage === 0 || i + 1 <= stage ? 1 : 0.48}
            >
              {i < 4 && (
                <path
                  d="M82 47H107"
                  stroke="#70bcb4"
                  strokeDasharray="3 4"
                  className="connector"
                />
              )}
              <rect
                width="82"
                height="95"
                rx="6"
                fill={stage === i + 1 ? "#153634" : "#101f26"}
                stroke={stage === i + 1 ? "#65ebd4" : "#2d444c"}
              />
              {i === 0 ? (
                row.slice(0, 4).map((x, j) => (
                  <text
                    key={j}
                    x="41"
                    y={54 + (j - (Math.min(n, 4) - 1) / 2) * 19}
                    fill="#65ebd4"
                    textAnchor="middle"
                  >
                    {x}
                  </text>
                ))
              ) : i === 4 ? (
                <text textAnchor="middle" x="41" y="53" fill="#ffc175">
                  {vocab[frame.id].trim()}
                </text>
              ) : (
                row.map((x, j) => {
                  const h = (Math.abs(x) / peak) * 34;
                  return (
                    <rect
                      key={j}
                      x={7 + (j * 68) / n}
                      y={x < 0 ? 48 : 47 - h}
                      width={56 / n}
                      height={Math.max(h, 0.6)}
                      fill={x < 0 ? "#b49aff" : "#65ebd4"}
                    />
                  );
                })
              )}
              <text
                x="41"
                y="120"
                fontSize="14"
                textAnchor="middle"
                fill="#c0d3d8"
              >
                {labels[i]}
              </text>
            </g>
          );
        })}
      </svg>
      <button className="flightReset" onClick={() => set(0)}>
        Edit input
      </button>
    </div>
  );
}
const Explorer = lazy(() => import("./Explorer"));
export default function Journey({
  start,
  mark,
  save,
}: {
  start: number;
  mark: string[];
  save: (s: string) => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null),
    [live, show] = useState(false);
  const [c, go] = useState(start),
    [lens, look] = useState(0),
    [prompt, type] = useState("The sky is");
  const { v, s, set, t } = useControls({
    layer: 0,
    op: 0,
    head: 0,
    query: 2,
    load: 1,
    token: 1,
    phase: 0,
    step: 0,
    position: 0,
    temp: 0,
    k: 12,
    p: 1,
    seed: 42,
    flight: 0,
    part: 0,
  });
  const tokens = useMemo(() => tokenize(prompt), [prompt]),
    ids = useMemo(() => tokens.slice(0, 24).map((t) => t.id), [tokens]);
  const frames = useMemo(() => {
    const a = replay(ids.length ? ids : [0, 1, 2], v.temp, v.k, v.p, v.seed),
      end = a.findIndex((f) => [5, 11].includes(f.id));
    return end < 0 ? a : a.slice(0, end + 1);
  }, [ids, v.temp, v.k, v.p, v.seed]);
  const step = Math.min(v.step, frames.length - 1),
    frame = frames[step],
    first = frames[0],
    trace = first.trace[v.layer],
    head = trace.heads[v.head],
    query = Math.min(v.query, first.ids.length - 1),
    position = Math.min(v.position, frame.ids.length - 1);
  const pieces = ids.length
      ? tokens.slice(0, 24).map((t) => t.piece)
      : vocab.slice(0, 3),
    history = pieces.concat(frames.slice(0, step).map((f) => vocab[f.id]));
  const ops: [string, string, Matrix][] = [
    ["Input", "X", trace.input],
    ["RMSNorm", "N = norm(X)", trace.n],
    ["Query", "Q = N Wq", trace.Q],
    ["Key", "K = N Wk", trace.K],
    ["Value", "V = N Wv", trace.values],
    ["Rotate Q", "RoPE(Q)", trace.queries],
    ["Rotate K", "RoPE(K)", trace.keys],
    ["Attention", "concat(A₀ V, A₁ V)", trace.context],
    ["Project", "O = context Wo", trace.projected],
    ["Residual", "R = X + O", trace.res],
    ["Norm", "F = norm(R)", trace.f],
    ["Gate", "G = F Wg", trace.g],
    ["Up", "U = F Wu", trace.u],
    ["SwiGLU", "H = SiLU(G) ⊙ U", trace.hidden],
    ["Down", "D = H Wd", trace.ff],
    ["Output", "Y = R + D", trace.output],
  ];
  const journeyStates = [
    pieces.join("").replaceAll("↳", ""),
    first.ids.join(" · "),
    "E  [268 × 8]",
    "X  [" + pieces.length + " × 8]",
    "2 × RMS → GQA → FFN",
    "QKᵀ → A V",
    step ? "Decode" : "Prefill",
    frame.ids.length + " cached",
    "RAM → ALU",
    "p = " + fmt(first.distribution[first.id], 3),
    history.join("").replaceAll("↳", "") + vocab[frame.id],
  ];
  const layers = t("layer", ["Layer 1", "Layer 2"]),
    player = <Player n={frames.length} i={step} set={(x) => set("step", x)} />;
  const flight = [
    pieces.join("").replaceAll("↳", ""),
    first.ids.join(" · "),
    embedding[first.ids[0]].map((x) => fmt(x, 2)).join(" "),
    first.trace[0].heads[0].p
      .at(-1)!
      .map((x) => fmt(x, 2))
      .join(" "),
    first.logits.map((x) => fmt(x, 1)).join(" "),
    pieces.join("").replaceAll("↳", "") + vocab[first.id],
  ];
  const input = (
    <input
      aria-label="Prompt"
      className="prompt"
      dir="auto"
      maxLength={256}
      value={prompt}
      onChange={(e) => {
        type(e.target.value);
        set("step", 0);
        set("token", 0);
        set("position", 0);
      }}
    />
  );
  const warning = (!ids.length || tokens.length > 24) && (
    <p role="alert">
      {ids.length
        ? "Forward pass uses the first 24 IDs."
        : "Enter a prompt. Replay defaults to The sky is."}
    </p>
  );
  useEffect(() => {
    const jump = () => {
      if (!location.hash.startsWith("#journey/")) return;
      const x = Number(location.hash.split("/")[1]) - 1;
      go(x);
      document.getElementById("stage" + x)?.scrollIntoView();
    };
    jump();
    window.addEventListener("hashchange", jump);
    const track = () => {
      let n = 0;
      document.querySelectorAll(".scene").forEach((a, i) => {
        if (a.getBoundingClientRect().top < innerHeight * 0.4) n = i;
      });
      if (innerHeight + scrollY >= document.documentElement.scrollHeight - 3)
        n = 10;
      go(n);
      historyReplace(n);
    };
    function historyReplace(n: number) {
      if (
        location.hash.startsWith("#journey/") &&
        location.hash !== "#journey/" + (n + 1)
      )
        try {
          window.history.replaceState(null, "", "#journey/" + (n + 1));
          syncPage("journey/" + (n + 1));
        } catch {
          /* file origins can restrict history */
        }
    }
    function key(e: KeyboardEvent) {
      if (dialog.current?.open) return;
      if (
        (e.target as HTMLElement).closest(
          "button,select,input,textarea,dialog,.scroll,summary",
        )
      )
        return;
      if (e.key === "ArrowRight" || e.key === "ArrowLeft") {
        const d = e.key === "ArrowRight" ? 1 : -1;
        location.hash =
          "journey/" +
          Math.max(1, Math.min(11, Number(location.hash.split("/")[1]) + d));
      }
    }
    window.addEventListener("scroll", track);
    window.addEventListener("keydown", key);
    return () => {
      removeEventListener("scroll", track);
      removeEventListener("keydown", key);
      removeEventListener("hashchange", jump);
    };
  }, []);
  useEffect(() => {
    try {
      localStorage.setItem("inference-atlas:progress", String(c + 1));
    } catch {
      /* private storage */
    }
  }, [c]);
  function scene(i: number) {
    switch (i) {
      case 0:
        return (
          <>
            <div className="flight" key={v.flight}>
              {v.flight ? flight[v.flight] : input}
            </div>
            {warning}
            <FlightMap
              stage={v.flight}
              frame={first}
              set={(i) => set("flight", i)}
            />
            <small>
              {
                [
                  "Edit the prompt to change the entire run",
                  "Input sequence",
                  "First embedding row",
                  "Final query mix · layer 1, head A",
                  "Raw output scores",
                  "First prediction",
                ][v.flight]
              }
            </small>
            <Tabs items={names} i={v.flight} set={(x) => set("flight", x)} />
            <Player n={6} i={v.flight} set={(x) => set("flight", x)} />
          </>
        );
      case 1:
        return (
          <>
            {input}
            <div className="tabs">
              {["The sky is", "آسمان", "🌊", "x += 2", "a  b", "syzygy"].map(
                (x) => (
                  <button
                    key={x}
                    onClick={() => {
                      type(x);
                      set("step", 0);
                      set("token", 0);
                      set("position", 0);
                    }}
                  >
                    {x}
                  </button>
                ),
              )}
            </div>
            <Stats
              data={{
                "Code points": [...prompt].length,
                Words: prompt.trim() ? prompt.trim().split(/\s+/).length : 0,
                Bytes: new TextEncoder().encode(prompt).length,
                Tokens: tokens.length,
              }}
            />
            {warning}
            <div className="pieces">
              {tokens.slice(0, 64).map((a, j) => (
                <button
                  key={j}
                  onClick={() => set("token", j)}
                  aria-pressed={v.token === j}
                >
                  {a.piece.replaceAll(" ", "␣")}
                  <small>ID {a.id}</small>
                </button>
              ))}
            </div>
            <p>
              {tokens[v.token]?.piece &&
                tokens[v.token].piece !== "↳" &&
                [...tokens[v.token].piece]
                  .map(
                    (x) =>
                      "U+" +
                      x
                        .codePointAt(0)!
                        .toString(16)
                        .toUpperCase()
                        .padStart(4, "0"),
                  )
                  .join(" ")}{" "}
              · UTF-8 hex ·{" "}
              {tokens[v.token]?.bytes.map((x) => x.toString(16)).join(" ") ||
                "Select a piece"}{" "}
              {tokens.length > 64 && " · first 64 shown"}
            </p>
          </>
        );
      case 2:
        return (
          <>
            {t("load", [
              "Resident",
              "mmap",
              "Explicit read",
              "Offload",
              "Block cache",
            ])}
            <div className="stack">
              {[
                "GGUF · metadata + tensor directory",
                ...[
                  "Physical RAM · warm weights",
                  "Virtual range → page fault → page cache",
                  "OS page cache → application buffer",
                  "Host RAM → interconnect → GPU memory",
                  "SSD → bounded RAM pool → evict",
                ]
                  .at(v.load)!
                  .split(" → "),
                "Kernel input",
              ].map((x) => (
                <span key={x}>{x}</span>
              ))}
            </div>
            <small>
              Illustrative path · Atlas Mini creates weights in JavaScript.
            </small>
          </>
        );
      case 3:
        return (
          <>
            <Tabs
              items={pieces}
              i={Math.min(v.token, pieces.length - 1)}
              set={(x) => set("token", x)}
            />
            <Grid
              a={first.ids.map((i) => embedding[i])}
              title="E[IDs]"
              select={(j) => set("token", j)}
              row={Math.min(v.token, pieces.length - 1)}
            />
            <svg
              viewBox="0 0 400 120"
              role="img"
              aria-label="Projection on coordinates zero and one"
            >
              {first.ids.map((id, j) => (
                <text
                  key={j}
                  x={190 + embedding[id][0] * 380}
                  y={65 - embedding[id][1] * 110}
                  fill={j === v.token ? "#5ef6da" : "#acbccc"}
                >
                  {id}
                </text>
              ))}
            </svg>
            <small>Coordinates 0 and 1 · labels are token IDs</small>
          </>
        );
      case 4:
        return (
          <>
            {layers}
            <Tabs
              items={ops.map((o) => o[0])}
              i={v.op}
              set={(x) => set("op", x)}
            />
            <Grid a={ops[v.op][2]} title={ops[v.op][1]} />
            <Player n={ops.length} i={v.op} set={(x) => set("op", x)} />
          </>
        );
      case 5:
        return (
          <>
            {layers}
            {t("head", ["Head A", "Head B"])}
            <Grid
              a={head.p}
              title="Select a probability row"
              row={query}
              select={(j) => set("query", j)}
            />
            <Grid
              title={"Q · " + pieces[query]}
              a={[trace.queries[query].slice(v.head * 4, v.head * 4 + 4)]}
            />
            <Grid
              title="Scaled dot products → masked → probabilities"
              a={[head.raw[query], head.scores[query], head.p[query]]}
            />
            <details>
              <summary>Inspect shared keys and values</summary>
              <Grid title="K" a={trace.keys} />
              <Grid title="V" a={trace.values} />
            </details>
            <Grid title="Weighted result" a={[head.out[query]]} />
          </>
        );
      case 6:
        return (
          <>
            {player}
            <div className="pair">
              {[first, frame].map((f, j) => (
                <div key={j}>
                  <h2 className="subheading">
                    {j ? (step ? "Decode" : "Start") : "Prefill"}
                  </h2>
                  <Grid
                    title={
                      j
                        ? "Current projection input"
                        : "Prefill projection input"
                    }
                    a={f.trace[0].n}
                  />
                  <small>
                    {f.trace[0].n.length} new rows · {f.ids.length} cached
                  </small>
                </div>
              ))}
            </div>
            <p>
              Step forward to send just the newest row through the same weights.
            </p>
          </>
        );
      case 7:
        return (
          <>
            {player}
            {layers}
            <Tabs
              items={history}
              i={position}
              set={(j) => set("position", j)}
            />
            <Grid
              title={"K and V · position " + position}
              a={[
                frame.cache[v.layer].k[position],
                frame.cache[v.layer].v[position],
              ]}
            />
            <Stats
              data={{
                Cached: frame.ids.length,
                Payload: bytes(kv(2, 1, 4, frame.ids.length, 4, 1)),
                Append: "64 B / token",
              }}
            />
          </>
        );
      case 8:
        return (
          <>
            {t("part", ["Tile", "Compute", "Memory"])}
            <Silicon mode={v.part + 1} />
            <p>
              {
                [
                  "Stage a subset of weights and activations close to the workers.",
                  "Multiply rows by columns and accumulate partial sums in registers.",
                  "Write the completed tile to a buffer for its next consumer.",
                ][v.part]
              }
            </p>
          </>
        );
      case 9:
        return (
          <>
            <div className="controls">
              {s("temp", "Temperature", 2, 0, 0.05)}
              {s("k", "Top k", 12)}
              {s("p", "Top p", 1, 0.05, 0.05)}
              {s("seed", "Seed", 99999)}
            </div>
            {first.order.map((j) => (
              <div key={j} className="bar">
                <span>{vocab[j]}</span>
                <span>{fmt(first.logits[j], 2)}</span>
                <b
                  style={{
                    background: `linear-gradient(90deg,#18534c ${first.distribution[j] * 100}%,transparent 0)`,
                  }}
                >
                  {fmt(first.distribution[j] * 100, 2)}%{" "}
                  {j === first.id ? "← draw" : ""}
                </b>
              </div>
            ))}
          </>
        );
      default:
        return (
          <>
            <div className="flight">
              {history.join("").replaceAll("↳", "")}
              <em>{vocab[frame.id]}</em>
            </div>
            {player}
            <Stats
              data={{
                Pass: step ? "Decode" : "Prefill",
                Cached: frame.ids.length,
                "Prior KV reads¹": bytes(
                  64 *
                    frames.slice(0, step).reduce((a, f) => a + f.ids.length, 0),
                ),
              }}
            />
            <small>
              ¹ Cumulative decode payload if each prior entry is read once per
              pass.{" "}
              {step === frames.length - 1
                ? "Stopped at punctuation or length limit."
                : ""}
            </small>
            <div className="tabs">
              {chapters.map((x, j) => (
                <a key={j} href={"#journey/" + (j + 1)}>
                  {j + 1} {x[0]}
                </a>
              ))}
            </div>
          </>
        );
    }
  }
  return (
    <main>
      <dialog
        className="liveTrace"
        ref={dialog}
        aria-label="Journey execution"
        onClose={() => show(false)}
      >
        <div>
          <button
            className="closeTrace"
            aria-label="Close trace"
            onClick={() => dialog.current?.close()}
          >
            ✕
          </button>
          {live && (
            <Suspense fallback={<p>Opening trace…</p>}>
              <Explorer
                linked={{
                  frames,
                  step,
                  change: (x) => set("step", x),
                  labels: pieces,
                  initial: [
                    0,
                    0,
                    0,
                    0,
                    2 + 23 * v.layer,
                    9 + 23 * v.layer + 4 * v.head,
                    0,
                    6 + 23 * v.layer,
                    2 + 23 * v.layer,
                    48,
                    50,
                  ][c],
                  layer: v.layer,
                  onLayer: (i) => set("layer", i),
                }}
              />
            </Suspense>
          )}
        </div>
      </dialog>
      <div className="strip">
        <a href="#home">Atlas</a>
        <select
          aria-label="Jump to chapter"
          value={c}
          onChange={(e) => (location.hash = "journey/" + (+e.target.value + 1))}
        >
          {chapters.map((a, j) => (
            <option key={j} value={j}>
              {j + 1} / 11 · {a[0]}
            </option>
          ))}
        </select>
        <button
          className="traceOpen"
          onClick={() => {
            show(true);
            dialog.current?.showModal();
          }}
        >
          Trace ↗
        </button>
        <span className="current mono" key={c}>
          {journeyStates[c]}
        </span>
        <button
          aria-label="Bookmark chapter"
          aria-pressed={mark.includes("journey/" + (c + 1))}
          onClick={() => save("journey/" + (c + 1))}
        >
          <Bookmark />
        </button>
        {c > 0 && (
          <a aria-label="Previous chapter" href={"#journey/" + c}>
            <ArrowLeft />
          </a>
        )}
        <a
          aria-label="Next chapter or labs"
          href={c === 10 ? "#labs" : "#journey/" + (c + 2)}
        >
          <ArrowRight />
        </a>
        <div style={{ width: ((c + 1) / 11) * 100 + "%" }} />
      </div>
      {chapters.map((a, i) => (
        <section
          className={c === i ? "scene inView" : "scene"}
          key={i}
          id={"stage" + i}
        >
          <article>
            <div className="eyebrow">
              Journey of a Token · {String(i + 1).padStart(2, "0")}
            </div>
            <h1>{a[0]}</h1>
            <p>{a[1]}</p>
            <Tabs
              items={["Math", "Software", "Hardware"]}
              i={lens}
              set={look}
            />
            <p>{a[2 + lens]}</p>
            <details>
              <summary>Go deeper</summary>
              <p>{a[5]}</p>
            </details>
            <Sources names={[a[6]]} />
            <a className="link" href={"#lab/" + a[7]}>
              {labs[a[7]]} <ArrowRight />
            </a>
          </article>
          <div className="instrument">
            <div className="mono">
              Atlas Mini /{" "}
              {
                [
                  "Token flight",
                  "Byte tokenizer",
                  "File access",
                  "Tensor microscope",
                  "Operation trace",
                  "Causal attention",
                  "Pass comparison",
                  "Cache timeline",
                  "Silicon map",
                  "Piece · logit · probability",
                  "Replay",
                ][i]
              }
            </div>
            {scene(i)}
          </div>
        </section>
      ))}
    </main>
  );
}
