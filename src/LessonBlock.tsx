import { useState } from "react";
import { forward, norm, kv, sample, sum, dot } from "./math";
import { assembly, stages, frames, words, ids, readout } from "./lesson-model";
import { row, Bars, type Props } from "./LessonDemo";
import { Slider, Tabs, fmt } from "./ui";
import { Camera, Tower } from "./Tower";
import { Device } from "./Diagrams";
import "./explorer.css";

const clues = [
  "Start with the incoming row.",
  "Prepare a copy at a controlled scale.",
  "Gather clues from other positions.",
  "Return the attention change to the original row.",
  "Prepare the updated row for another transformation.",
  "Transform each position separately.",
  "Return that change to the updated row.",
];
const references = [6, 16, 12, 15, 16, 14, 15];
function Build({ step: s, move }: Props) {
  const [message, say] = useState(-1),
    [run, inspect] = useState(-1),
    [token, select] = useState(4);
  const path = stages(token),
    active = s === 7 ? run : -1;
  return (
    <>
      <small>Atlas Mini · fixed teaching weights · no language training</small>
      <div className="assembly">
        {s >= 4 && <span aria-hidden="true" className="skipPath" />}
        {s === 7 && <span aria-hidden="true" className="skipPath secondPath" />}
        {assembly.slice(0, s).map((name, k) => (
          <div
            key={k}
            className={
              k === active || (active < 0 && k === s - 1) ? "activePart" : ""
            }
          >
            <span>{k + 1}</span> {name}{" "}
            {k === 3 || k === 6 ? <strong>↰ + row {k - 2}</strong> : null}
            <a href={"#learn/" + references[k]}>Lesson {references[k]} ↗</a>
          </div>
        ))}
        {s < 7 && (
          <div className="emptySlot">
            {s + 1} · {clues[s]}
          </div>
        )}
      </div>
      {s < 7 ? (
        <>
          <div className="tabs choosePart">
            {[
              "Normalize",
              "Feed-forward",
              "Add back",
              "Input",
              "Self-attention",
            ].map((x) => (
              <button
                key={x}
                onClick={() => {
                  if (x === assembly[s]) {
                    move(s + 1);
                    say(-1);
                    inspect(-1);
                  } else say(s);
                }}
              >
                {x}
              </button>
            ))}
          </div>
          <small role="status">
            {message === s ? "Try again. " + clues[s] : ""}
          </small>
        </>
      ) : (
        <>
          <Tabs items={words.slice(0, 5)} i={token} set={select} />
          <button className="primary" onClick={() => inspect((run + 1) % 7)}>
            {active < 0
              ? "Run block"
              : run === 6
                ? "Run again"
                : "Next operation"}
          </button>
          {active >= 0 && (
            <code key={active}>
              {assembly[active]} · {words[token]}
              <br />
              {active > 0 && (
                <>
                  In {row(path[active - 1])}
                  <br />
                </>
              )}
              {[3, 6].includes(active) && (
                <>
                  Bypass {row(path[active - 3])}
                  <br />
                </>
              )}
              Out {row(path[active])}
            </code>
          )}
          <a href="#learn/18">Reveal the assembled model ↗</a>
        </>
      )}
    </>
  );
}
function Scores({ step: s }: { step: number }) {
  const [i, pick] = useState(5),
    [delta, edit] = useState(0),
    [temp, T] = useState(1),
    [k, K] = useState(12),
    [p, P] = useState(1);
  const hidden = frames[0].last,
    original = frames[0].logits;
  const draw = sample(
    [1],
    s < 2 ? 1 : temp,
    s < 3 ? 12 : k,
    s < 3 ? 1 : p,
    42,
    original.map((v, j) => [v + (j === i && s ? delta : 0)]),
  );
  return (
    <>
      <code>
        Final row {row(hidden)}
        <br />· {words[i]} row {row(readout[i])}
        <br />→ score {fmt(original[i])}
        {s > 0 && delta !== 0 && " → edited " + fmt(draw.logits[i])}
      </code>
      {s === 0 ? (
        <Tabs items={words} i={i} set={pick} />
      ) : (
        <>
          <Slider
            label="Adjust selected score by"
            value={delta}
            min={-10}
            max={10}
            step={0.1}
            set={edit}
          />
          {s >= 2 && (
            <Slider
              label="Temperature · 0 greedy"
              value={temp}
              min={0}
              max={3}
              step={0.1}
              set={T}
            />
          )}
          {s === 3 && (
            <>
              <Slider label="Top-k" value={k} max={12} set={K} />
              <Slider
                label="Top-p"
                value={p}
                max={1}
                min={0.05}
                step={0.05}
                set={P}
              />
            </>
          )}
          <Bars
            names={words.map((w, j) => w + " " + fmt(draw.logits[j], 1))}
            values={draw.distribution}
            selected={i}
            set={(j) => {
              pick(j);
              edit(0);
            }}
          />
          <small>
            Piece and score · select a different row to reset the adjustment
          </small>
          <code>Chosen piece → {words[draw.id]} · fixed draw</code>
        </>
      )}
    </>
  );
}
export default function Later(props: Props) {
  const { id, step: s } = props;
  const [x, X] = useState(2),
    [i, I] = useState(0),
    [y, Y] = useState(1);
  const up = [x, -2 * x],
    g = [x * 0.5, x],
    hidden = up.map((v, j) =>
      s === 2 ? (v * g[j]) / (1 + Math.exp(-g[j])) : Math.max(0, v),
    );
  const input = [x, y],
    center = input.map((v) => v - sum(input) / 2);
  const depth = s ? x : 1,
    layer = Math.min(i, depth),
    frame = frames[s % 3];
  switch (id) {
    case 14:
      return (
        <>
          <Slider
            label="Input"
            min={-4}
            max={4}
            step={0.25}
            value={x}
            set={X}
          />
          <code>
            {x} × [1, −2] → {row(up)}
          </code>
          {s === 2 && (
            <code>
              Gate {row(g)} → smooth gate{" "}
              {row(g.map((v) => v / (1 + Math.exp(-v))))}
            </code>
          )}
          {s > 0 && (
            <code>
              {s === 1 ? "ReLU" : "Gated product"} {row(hidden)} · [1, 0.5] →{" "}
              {fmt(dot(hidden, [1, 0.5]))}
            </code>
          )}
        </>
      );
    case 15:
      return (
        <>
          <div className="bypass">
            <code>Input [2, 1]</code>↓<code>Change {row(input)}</code>
            {s > 0 && (
              <>
                ↓<code>+ input → {row([x + 2, y + 1])}</code>
              </>
            )}
          </div>
          <Slider label="Change 1" min={-4} max={4} value={x} set={X} />
          <Slider label="Change 2" min={-4} max={4} value={y} set={Y} />
        </>
      );
    case 16:
      return (
        <>
          <Slider
            label="First coordinate"
            min={-10}
            max={10}
            value={x}
            set={X}
          />
          <Slider
            label="Second coordinate"
            min={-10}
            max={10}
            value={y}
            set={Y}
          />
          {[input, norm(input), norm(center)].slice(0, s + 1).map((v, k) => (
            <div key={k}>
              <code>
                {["Input", "RMSNorm", "LayerNorm"][k]} {row(v)}
              </code>
              {v.map((z, j) => (
                <div key={j} className="magnitude">
                  <i
                    style={{
                      marginLeft: 50 + Math.min(z, 0) * 5 + "%",
                      width: Math.abs(z) * 5 + "%",
                    }}
                  />
                </div>
              ))}
            </div>
          ))}
        </>
      );
    case 17:
      return <Build {...props} />;
    case 18: {
      const state = forward(ids, [], depth);
      return (
        <>
          {s > 0 && <Slider label="Layers" value={x} max={6} set={X} />}
          <small>
            Prefill means reading the prompt. LM head is the table used to score
            the next piece. Select a label to inspect its input or output.
          </small>
          <Camera>
            {(angle, z, dx, dy, lite) => (
              <Tower
                depth={depth}
                layer={layer}
                token={4}
                pass={0}
                expanded
                select={I}
                angle={angle}
                zoom={z}
                dx={dx}
                dy={dy}
                lite={lite}
              />
            )}
          </Camera>
          <code>
            Last piece ·{" "}
            {layer === -1
              ? "embedding " + row(state.trace[0].input[4])
              : layer === depth
                ? "normalized input to output table " + row(state.last)
                : "after block " +
                  (layer + 1) +
                  " " +
                  row(state.trace[layer].output[4])}
          </code>
        </>
      );
    }
    case 19:
      return (
        <>
          <small>
            Two-block example · output rows chosen by hand to favor “mat today.”
            · untrained
          </small>
          <Scores step={s} />
        </>
      );
    case 20:
    case 21:
    case 22: {
      const reuse = id === 22 ? s > 0 && !i : true;
      const rebuilt = forward(frame.prefix),
        n = frame.prefix.length;
      return (
        <>
          <div className="sentence" key={s}>
            {frame.prefix.map((j) => words[j]).join("")}
            <em>{words[frame.id]}</em>
          </div>
          {id === 20 ? (
            <>
              <code>
                Last row {row(frame.last)} → highest score{" "}
                {fmt(frame.logits[frame.id])} → {words[frame.id]}
              </code>
              <small>
                Greedy · output weights chosen to produce this sentence ·{" "}
                {s === 2
                  ? "stopped on period"
                  : "highlighted piece joins the next input"}
              </small>
            </>
          ) : (
            <>
              {id === 22 && s > 0 && (
                <Tabs items={["Reuse", "Recompute"]} i={i} set={I} />
              )}
              <div className="chips">
                {frame.prefix.map((j, k) => (
                  <div
                    key={k}
                    className={reuse && s > 0 && k < n - 1 ? "oldRow" : ""}
                  >
                    {words[j]}
                    <small>
                      {reuse && s > 0 && k < n - 1 ? "reuse" : "compute"}{" "}
                      {id === 22 ? "K + V" : ""}
                    </small>
                  </div>
                ))}
              </div>
              <code>
                {s ? "Decode " + s : "Prefill"} · {reuse && s ? 1 : n} new rows
                per layer
              </code>
              {id === 22 && (
                <>
                  <code>
                    Last row {row(reuse ? frame.last : rebuilt.last)}
                    <br />
                    New rows with reuse {s ? 1 : n} · without {n} · maximum
                    difference{" "}
                    {fmt(
                      Math.max(
                        ...frame.last.map((value, j) =>
                          Math.abs(value - rebuilt.last[j]),
                        ),
                      ),
                      8,
                    )}
                    <br />
                    Saved for the next pass · {reuse
                      ? kv(2, 1, 4, n, 2, 1)
                      : 0}{" "}
                    bytes at two bytes per number
                  </code>
                  <small>
                    Two layers · one shared key/value head · four numbers each
                    for K and V · one sentence
                  </small>
                </>
              )}
            </>
          )}
        </>
      );
    }
    default:
      return (
        <>
          <small>Conceptual route · choose a component for details</small>
          <Device mode={Math.min(s, 2)} />
          {s === 3 && (
            <>
              <Slider
                label="Bits per weight"
                min={4}
                max={16}
                step={4}
                value={4 + 4 * i}
                set={(n) => I(n / 4 - 1)}
              />
              <code>
                64 weights → {(64 * (4 + 4 * i)) / 8} bytes before metadata
              </code>
            </>
          )}
        </>
      );
  }
}
