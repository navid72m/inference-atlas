import { lazy, Suspense, useMemo, useState, useRef, useEffect } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Maximize2,
  Minimize2,
  ChevronRight,
  RotateCcw,
} from "lucide-react";
import { blocks, replay, vocab, range, transpose, type Matrix } from "./math";
import {
  cacheProgress,
  events,
  shape,
  type Frame,
  type EventNode,
  type Weight,
} from "./execution";
import { Player, Tabs, Slider, fmt, bytes, Sources } from "./ui";
import { Block, Detail, Device, Floats, Heat, CacheSlices } from "./Diagrams";
import { Tower, Camera } from "./Tower";
import { quant } from "./sim";
import "./explorer.css";
const Compare = lazy(() => import("./Compare"));
const Experiments = lazy(() => import("./Experiments"));
const levels = ["Model", "Block", "Operation", "Tensor", "Memory", "Hardware"];
type Linked = {
  frames: Frame[];
  step: number;
  change: (n: number) => void;
  labels: string[];
  initial: number;
  layer: number;
  onLayer: (i: number) => void;
};
function scope(i: number, n: number) {
  return i < 0 ? "Input" : i >= n ? "Readout" : "Block " + (i + 1);
}
function Inspection({
  node: e,
  depth,
  layer,
}: {
  node: EventNode;
  depth: number;
  layer: number;
}) {
  return (
    <>
      <div className="mono">
        {scope(layer, depth)} / {e.kind}
      </div>
      <h2>{e.name}</h2>
      <code>{e.formula}</code>
      <p>{e.detail}</p>
      {e.weight && e.operand && (
        <small>
          W{e.weight} · {shape(e.operand)} ·{" "}
          {bytes(e.operand.length * e.operand[0].length * 4)} FP32
        </small>
      )}
    </>
  );
}
function Line({
  node: e,
  r,
  c,
  inspect,
}: {
  node: EventNode;
  r: number;
  c: number;
  inspect: (part: number, i: number, j: number) => void;
}) {
  return (
    <>
      <div className="pair">
        <Heat
          title="Input"
          m={e.input}
          row={Math.min(r, e.input.length - 1)}
          col={-1}
          on={(i, j) => inspect(1, i, j)}
        />
        {e.operand && (
          <Heat
            title={e.weight ? "W" + e.weight : "Operand"}
            m={e.operand}
            row={-1}
            col={c}
            on={(i, j) => inspect(2, i, j)}
          />
        )}
      </div>
      <Detail key={e.name + r + "," + c} node={e} r={r} c={c} />
    </>
  );
}
function Layout({
  m,
  r,
  c,
  name,
  on,
}: {
  m: Matrix;
  r: number;
  c: number;
  name: string;
  on: (i: number, j: number) => void;
}) {
  const [view, swap] = useState(0),
    [bits, set] = useState(0);
  const width = m[0].length,
    index = r * width + c,
    flat = m.flat(),
    q = quant(
      flat.map((x) => (Number.isFinite(x) ? x : 0)),
      4,
      8,
      false,
    );
  const data = [m, transpose(m), [m[r]], [flat]][view];
  return (
    <>
      <Tabs
        items={["Contiguous", "Transpose", "Slice row", "Flatten"]}
        i={view}
        set={swap}
      />
      <Heat
        title={name}
        m={data}
        row={[r, c, 0, 0][view]}
        col={[c, r, c, index][view]}
        on={(i, j) =>
          view === 1
            ? on(j, i)
            : view === 2
              ? on(r, j)
              : view === 3
                ? on(Math.floor(j / width), j % width)
                : on(i, j)
        }
      />
      <p>
        Strides in elements ·{" "}
        {view === 1
          ? "[1, " + width + "]"
          : view === 3
            ? "[" + flat.length + ", 1]"
            : "[" + width + ", 1]"}{" "}
        · base {view === 2 ? r * width : 0}. All views refer to index {index} of
        the original row-major buffer.
      </p>
      <Tabs items={["FP32", "INT4 · blocks of 8"]} i={bits} set={set} />
      {bits === 0 ? (
        <>
          <code>
            Byte {index} × 4 = {index * 4} · {fmt(flat[index], 8)}
          </code>
          <Floats value={flat[index]} />
        </>
      ) : flat.some((x) => !Number.isFinite(x)) ? (
        <p>Masked infinities cannot use this integer format.</p>
      ) : (
        <>
          <p>
            Payload byte {Math.floor(index / 2)} · {index % 2 ? "low" : "high"}{" "}
            nibble · separate FP32 scale {fmt(q.scales[index >> 3], 7)}
          </p>
          <div className="terms">
            {q.codes.slice(index & ~7, (index & ~7) + 8).map((x, i) => {
              const j = (index & ~7) + i;
              return (
                <button
                  key={i}
                  aria-pressed={j === index}
                  onClick={() => on(Math.floor(j / width), j % width)}
                >
                  {(x & 15).toString(2).padStart(4, "0")}
                  <strong>{x}</strong>
                </button>
              );
            })}
          </div>
          <p>
            Reconstructed {fmt(q.values[index], 7)} · error{" "}
            {fmt(q.errors[index], 7)}. Generic signed INT4 simulation.
          </p>
        </>
      )}
      <small>
        These are modeled typed buffers. The decoder computes with JavaScript
        numbers.
      </small>
    </>
  );
}
function Execution({ linked }: { linked?: Linked }) {
  const [inspectLayer, inspect] = useState(linked?.layer ?? 0);
  const [depth, resize] = useState(2),
    [model, update] = useState(blocks),
    [pass, jump] = useState(0);
  const frames = useMemo(() => {
    if (linked) return linked.frames;
    const arr = replay([0, 1, 2], 0, 12, 1, 42, depth, model),
      end = arr.findIndex((f) => [5, 11].includes(f.id));
    return end < 0 ? arr : arr.slice(0, end + 1);
  }, [depth, model, linked?.frames]);
  const step = Math.min(linked?.step ?? pass, frames.length - 1),
    frame = frames[step],
    nodes = useMemo(() => events(frame, model), [frame, model]),
    count = nodes.length;
  const [index, seek] = useState(linked ? linked.initial : 2),
    [level, dive] = useState(0),
    [expanded, expand] = useState(true),
    [path, outline] = useState(true),
    [token, focus] = useState(2),
    [col, pick] = useState(0),
    [part, choose] = useState(0),
    [at, point] = useState([0, 0]),
    [backend, device] = useState(0);
  const idx = Math.min(index, count - 1),
    e = nodes[idx],
    layer = e.layer,
    start = nodes.findIndex((n) => n.layer === layer),
    pos = idx - start;
  const cache = cacheProgress(frame, nodes, idx);
  const t =
    layer === depth
      ? frame.trace[0].input.length - 1
      : Math.min(token, frame.trace[0].input.length - 1);
  const r = Math.min(t, e.output.length - 1),
    c = Math.min(col, e.output[0].length - 1),
    actualPart = part === 2 && !e.operand ? 0 : part;
  const selected = [e.output, e.input, e.operand][actualPart]!,
    a = Math.min(at[0], selected.length - 1),
    b = Math.min(at[1], selected[0].length - 1);
  const labels = linked?.labels ?? vocab.slice(0, 3),
    last = idx === count - 1 ? vocab[frame.id] : undefined;
  const stageLabel = ["Output", "Input", e.weight ? "Weights" : "Operand"][
    actualPart
  ];
  function change(i: number) {
    if (i !== step) {
      jump(i);
      linked?.change(i);
    }
  }
  function select(i: number) {
    seek(i);
    pick(0);
    point([Math.min(t, nodes[i].output.length - 1), 0]);
    choose(0);
    if (nodes[i].layer >= 0 && nodes[i].layer < depth) {
      inspect(nodes[i].layer);
      linked?.onLayer(nodes[i].layer);
    }
  }
  function open(i: number) {
    select(
      nodes.findIndex((n) => n.layer === i) + (i >= 0 && i < depth ? 1 : 0),
    );
    dive(1);
  }
  function edit(weight: Weight, x: number) {
    update(
      model.map((w, i) =>
        i === layer
          ? {
              ...w,
              [weight]: w[weight].map((row, y) =>
                row.map((v, j) => (a === y && b === j ? x : v)),
              ),
            }
          : w,
      ),
    );
    jump(0);
  }
  const out = (
    <Heat
      title="Output"
      m={e.output}
      row={r}
      col={c}
      on={(i, j) => {
        focus(i);
        pick(j);
        point([i, j]);
      }}
    />
  );
  const identity = scope(layer, depth);
  const ribbon = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const box = ribbon.current,
      active = box?.children[idx] as HTMLElement | undefined;
    if (box && active && box.scrollWidth > box.clientWidth)
      box.scrollLeft =
        active.offsetLeft -
        box.offsetLeft -
        (box.clientWidth - active.clientWidth) / 2;
  }, [idx]);

  return (
    <>
      <div className="controlDeck">
        <div className="tokens">
          <span className="mono">{step ? "Decode " + step : "Prefill"}</span>
          {frame.ids.map((id, i) => {
            const old = i < frame.ids.length - frame.trace[0].input.length;
            return (
              <button
                key={i}
                aria-description={"Position " + i + " ID " + id}
                disabled={old}
                aria-pressed={!old && (step || i === t) ? true : false}
                onClick={() => {
                  focus(i);
                  if (layer === depth) select(0);
                  point([i, c]);
                }}
              >
                {i < labels.length ? labels[i].replaceAll(" ", "␣") : vocab[id]}
                <small>{old ? "KV" : "#" + id}</small>
              </button>
            );
          })}
          {last && <em>→ {last}</em>}
        </div>
        <select
          aria-label="Inference pass"
          value={step}
          onChange={(ev) => {
            change(+ev.target.value);
            select(0);
          }}
        >
          {frames.map((_, i) => (
            <option key={i} value={i}>
              {i ? "Decode " + i : "Prefill"}
            </option>
          ))}
        </select>
        {!linked && (
          <select
            aria-label="Model depth"
            value={depth}
            onChange={(ev) => {
              resize(+ev.target.value);
              jump(0);
              select(2);
              dive(0);
            }}
          >
            {range(12).map((i) => (
              <option key={i} value={i + 1}>
                {i + 1} block{i ? "s" : ""}
              </option>
            ))}
          </select>
        )}
      </div>
      <div className="bench">
        <div className="breadcrumbs">
          <button
            aria-label="Back one level"
            disabled={!level}
            onClick={() => dive(level - 1)}
          >
            <ArrowLeft />
          </button>
          {levels.map((name, i) => (
            <button
              key={name}
              aria-pressed={i === level}
              onClick={() => {
                if (level < 3 && i >= 3) point([r, c]);
                dive(i);
              }}
            >
              {i > 0 && <ChevronRight />}
              {name}
            </button>
          ))}
        </div>
        <div className="workArea">
          <div className="focal">
            <div className="viewHeader">
              <span className="mono">
                {level === 0
                  ? "Logical architecture"
                  : identity + " / " + e.name}
              </span>
              {level === 0 && (
                <>
                  <button
                    aria-pressed={expanded}
                    onClick={() => expand(!expanded)}
                  >
                    Explode
                  </button>
                  <button aria-pressed={path} onClick={() => outline(!path)}>
                    Path
                  </button>
                </>
              )}
            </div>
            <div className="planeView" key={level}>
              {level === 0 ? (
                <Camera>
                  {(angle, z, x, y, lite) => (
                    <Tower
                      depth={depth}
                      layer={layer}
                      token={t}
                      pass={step}
                      expanded={expanded}
                      select={open}
                      angle={angle}
                      zoom={z}
                      dx={x}
                      dy={y}
                      lite={lite}
                      path={path}
                      last={last}
                    />
                  )}
                </Camera>
              ) : level === 1 ? (
                layer < 0 || layer === depth ? (
                  <div className="endpoints">
                    {nodes.map(
                      (n, i) =>
                        n.layer === layer && (
                          <button
                            key={i}
                            onClick={() => {
                              select(i);
                              dive(2);
                            }}
                          >
                            {n.name} <span>{shape(n.output)}</span>
                            <ArrowRight />
                          </button>
                        ),
                    )}
                    {out}
                  </div>
                ) : (
                  <Block
                    index={pos}
                    on={(i) => {
                      select(start + i);
                      dive(2);
                    }}
                  />
                )
              ) : level === 2 ? (
                <div className="inside">
                  <Line
                    node={e}
                    r={r}
                    c={c}
                    inspect={(part, i, j) => {
                      choose(part);
                      point([i, j]);
                      dive(3);
                    }}
                  />
                  {out}
                  <small>
                    Choose an output to inspect its contributors. All cells use
                    unrounded operands.
                  </small>
                </div>
              ) : level === 5 ? (
                <div className="inside">
                  <Tabs
                    items={["CPU", "Discrete GPU", "Apple Silicon"]}
                    i={backend}
                    set={device}
                  />
                  <div className="sampleRow">
                    <span>
                      {stageLabel} [{a}, {b}] · {e.kind}
                    </span>
                    <code>{fmt(selected[a][b], 7)}</code>
                  </div>
                  <small>
                    FP32 offset {(a * selected[0].length + b) * 4} B ·{" "}
                    {actualPart === 0 ? "written by" : "read by"} this graph
                    node. Explore the conceptual transfer routes below.
                  </small>
                  <Device
                    mode={backend}
                    kind={e.kind}
                    reads={e.reads}
                    writes={e.writes}
                  />
                </div>
              ) : (
                <div className="inside">
                  <Tabs
                    items={
                      e.operand
                        ? [
                            "Output",
                            "Input",
                            stageLabel === "Weights" || e.weight
                              ? "Weights"
                              : "Operand",
                          ]
                        : ["Output", "Input"]
                    }
                    i={actualPart}
                    set={(i) => {
                      choose(i);
                      point([0, 0]);
                    }}
                  />
                  {level === 3 ? (
                    <>
                      <Heat
                        title={stageLabel}
                        m={selected}
                        row={a}
                        col={b}
                        on={(i, j) => point([i, j])}
                      />
                      <code>
                        [{a}, {b}] = {fmt(selected[a][b], 9)}
                      </code>
                      {e.weight && actualPart === 2 && !linked ? (
                        <>
                          <Slider
                            label="Edit projection weight"
                            min={-2}
                            max={2}
                            step={0.001}
                            value={selected[a][b]}
                            set={(x) => edit(e.weight!, x)}
                          />
                          <small>
                            Recomputes all layers and restarts at prefill.
                            Output prototypes stay fixed.
                          </small>
                        </>
                      ) : (
                        <p>
                          Select a cell to inspect its address in Memory.
                          Projection weights are editable in the standalone
                          trace.
                        </p>
                      )}
                    </>
                  ) : (
                    <Layout
                      m={selected}
                      r={a}
                      c={b}
                      name={stageLabel}
                      on={(i, j) => point([i, j])}
                    />
                  )}
                </div>
              )}
            </div>
          </div>
          <aside className="inspector">
            <Inspection node={e} depth={depth} layer={layer} />
            <div className="facts">
              {[
                ["Input", shape(e.input)],
                ["Output", shape(e.output)],
                ["FP32 reads", bytes(e.reads)],
                ["FP32 writes", bytes(e.writes)],
                ["FLOPs ≈", e.flops ? fmt(e.flops) : "—"],
                ["KV slots", cache.reduce((a, b) => a + b, 0)],
              ].map(([name, v]) => (
                <div key={name}>
                  <small>{name}</small>
                  <strong>{v}</strong>
                </div>
              ))}
            </div>
            <div className="sampleRow">
              <span className="mono">
                Y [{r}, {c}]
              </span>
              <code>{fmt(e.output[r][c], 6)}</code>
            </div>
            <div className="spark">
              {e.output[r].map((val, j) => (
                <button
                  key={j}
                  aria-label={"Output column " + j + " " + val}
                  aria-pressed={j === c}
                  onClick={() => {
                    pick(j);
                    point([r, j]);
                    choose(0);
                  }}
                >
                  <span
                    style={{
                      height:
                        (Number.isFinite(val)
                          ? (Math.abs(val) /
                              Math.max(
                                0.0001,
                                ...e.output[r]
                                  .filter(Number.isFinite)
                                  .map(Math.abs),
                              )) *
                            42
                          : 1) + "%",
                      background: val < 0 ? "#bca0fc" : "#65ebd4",
                      [val < 0 ? "top" : "bottom"]: "50%",
                    }}
                  />
                </button>
              ))}
            </div>
            {level < 5 && (
              <button
                className="primary advance"
                onClick={() => {
                  if (level === 2) {
                    choose(0);
                    point([r, c]);
                  }
                  dive(level + 1);
                }}
              >
                {
                  [
                    "Open " + identity,
                    "Inspect " + e.name,
                    "Inspect output",
                    "Locate bytes",
                    "Trace on hardware",
                  ][level]
                }{" "}
                <ArrowRight />
              </button>
            )}
            <small>
              Atlas Mini ·{" "}
              {depth === 2 && model === blocks
                ? "reference trace"
                : "custom depth or weights"}{" "}
              · logical order
            </small>
          </aside>
        </div>
        <div className="miniMap">
          <span>IN</span>
          {range(depth + 2).map((j) => (
            <button
              aria-label={(j === 0 ? "E · " : j === depth + 1 ? "LM · " : "") + "Select " + scope(j - 1, depth)}
              aria-pressed={layer === j - 1}
              key={j}
              onClick={() => select(nodes.findIndex((n) => n.layer === j - 1))}
            >
              {j === 0 ? "E" : j === depth + 1 ? "LM" : j}
            </button>
          ))}
          <span>OUT</span>
        </div>
        <div className="timelineDesk">
          <div className="sampleRow">
            <span className="mono" aria-live="polite">
              Execution · {idx + 1} / {count}
            </span>
            <select
              aria-label="Select operation"
              value={idx}
              onChange={(ev) => select(+ev.target.value)}
            >
              {nodes.map((n, i) => (
                <option key={i} value={i}>
                  {i + 1} · {scope(n.layer, depth)} · {n.name}
                </option>
              ))}
            </select>
          </div>
          <div className="eventRibbon" ref={ribbon}>
            {nodes.map((n, i) => (
              <button
                className={n.kind}
                title={n.name + " · " + shape(n.output)}
                aria-label={"Event " + (i + 1) + " " + n.name}
                aria-pressed={i === idx}
                key={i}
                onClick={() => select(i)}
              />
            ))}
          </div>
          <Player
            n={count * frames.length}
            i={step * count + idx}
            set={(v) => {
              change(Math.floor(v / count));
              select(v % count);
            }}
          />
          <small>
            Select a colored segment to jump. Violet marks a matrix product,
            amber a rotation or sampling event, and mint a residual sum. Equal
            time per event · prefill followed by cached passes. Estimates count
            two FLOPs per multiply-add and one FP32 read or write per logical
            operand element. No native timing or bandwidth measurements.
          </small>
        </div>
      </div>
      <details className="cacheRead">
        <summary>Cache & attention at this event</summary>
        <CacheSlices
          rows={frame.cache}
          lengths={cache}
          active={Math.min(depth - 1, inspectLayer)}
          select={inspect}
        />
        {layer >= 0 &&
          layer < depth &&
          pos >= 8 &&
          [0, 1].map(
            (h) =>
              pos >= 8 + h * 4 && (
                <Heat
                  key={h}
                  title={"Head " + (h ? "B" : "A") + " probabilities"}
                  m={frame.trace[layer].heads[h].p}
                  row={t}
                  col={c}
                  on={(i, j) => {
                    focus(i);
                    select(start + 8 + 4 * h);
                    pick(j);
                    point([i, j]);
                  }}
                />
              ),
          )}
        <p>
          One slot holds one width-four key and one width-four value in this
          block. Commit each new batch after rotating K. Both query heads reuse
          these slots.
        </p>
      </details>
      <Sources names={["Transformers · v4.49.0", "GQA", "llama.cpp · b5046"]} />
    </>
  );
}
export default function Explorer({ linked }: { linked?: Linked }) {
  const [mode, show] = useState(0),
    [key, reset] = useState(0),
    [wide, toggle] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  function present() {
    if (
      wide &&
      document.fullscreenElement === root.current &&
      document.exitFullscreen
    )
      void document.exitFullscreen().catch(() => {});
    if (!wide && !linked && root.current?.requestFullscreen)
      void root.current.requestFullscreen().catch(() => {});
    toggle(!wide);
  }
  useEffect(() => {
    function changed() {
      toggle(document.fullscreenElement === root.current);
    }
    document.addEventListener("fullscreenchange", changed);
    return () => document.removeEventListener("fullscreenchange", changed);
  }, []);
  useEffect(() => {
    function escape(e: KeyboardEvent) {
      if (e.key === "Escape") toggle(false);
    }
    document.addEventListener("keydown", escape);
    return () => document.removeEventListener("keydown", escape);
  }, []);
  return (
    <div ref={root} className={"explorer" + (wide ? " theatre" : "")}>
      <div className="exploreBar">
        {!linked ? (
          <Tabs
            items={[
              "Execution",
              "Compare models",
              "Tensor lab",
              "Feed-forward",
              "Expert routing",
            ]}
            i={mode}
            set={show}
          />
        ) : (
          <span className="mono">Live journey trace</span>
        )}
        <button
          onClick={() => {
            reset(key + 1);
            linked?.change(0);
          }}
        >
          <RotateCcw /> Reset
        </button>
        <button
          aria-label="Presentation mode"
          aria-pressed={wide}
          onClick={present}
        >
          {wide ? <Minimize2 /> : <Maximize2 />}
        </button>
      </div>
      <Suspense fallback={<p>Opening instrument…</p>}>
        {!mode ? (
          <Execution key={key} linked={linked} />
        ) : mode === 1 ? (
          <Compare key={key} />
        ) : (
          <Experiments
            key={key + "-" + mode}
            expert={mode === 4}
            network={mode === 3}
          />
        )}
      </Suspense>
    </div>
  );
}
