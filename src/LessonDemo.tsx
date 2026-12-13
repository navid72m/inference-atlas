import { lazy, useState } from "react";
import { Grid, Slider, Tabs, fmt } from "./ui";
import { embedding, range, mul, rotate, sum, type Matrix } from "./math";
import { pieces, prompt, words, tiny, head } from "./lesson-model";
const Later = lazy(() => import("./LessonBlock"));
export type Props = { id: number; step: number; move: (to: number) => void };
export const row = (a: number[]) =>
  "[" + a.map((x) => fmt(x, 2)).join(", ") + "]";
export function Bars({
  names,
  values,
  selected,
  set,
}: {
  names: string[];
  values: number[];
  selected: number;
  set: (i: number) => void;
}) {
  return (
    <div className="lessonBars">
      {values.map((x, i) => (
        <button key={i} aria-pressed={selected === i} onClick={() => set(i)}>
          <span>{names[i]}</span>
          <span>
            <i style={{ width: 100 * x + "%" }} />
          </span>
          {fmt(100 * x, 1)}%
        </button>
      ))}
    </div>
  );
}
export default function Demo(props: Props) {
  const { id, step: s, move } = props;
  const [i, pick] = useState(id === 8 ? 2 : 0),
    [j, set] = useState(0),
    [text, type] = useState(prompt),
    [x, X] = useState(2),
    [y, Y] = useState(1);
  switch (id) {
    case 1:
      return (
        <>
          <div className="sentence">
            {prompt}{" "}
            <em>{s && (j || s === 2) ? ["mat", "rug", "floor"][i] : "___"}</em>
            {s === 2 ? " ___" : ""}
          </div>
          <Tabs
            items={["mat", "rug", "floor"]}
            i={s && (j || s === 2) ? i : -1}
            set={(a) => {
              pick(a);
              set(1);
              if (!s) move(1);
            }}
          />
          {s > 0 && (
            <>
              <Bars
                names={["mat", "rug", "floor"]}
                values={[0.5, 0.3, 0.2]}
                selected={s && (j || s === 2) ? i : -1}
                set={(a) => {
                  pick(a);
                  set(1);
                }}
              />
              <small>Invented example · three possible choices</small>
            </>
          )}
        </>
      );
    case 2: {
      const tokens = pieces(text);
      return (
        <>
          <input
            aria-label="Your sentence"
            className="prompt"
            dir="auto"
            value={text}
            maxLength={64}
            onChange={(e) => type(e.target.value)}
          />
          <Tabs
            items={["English", "فارسی", "Unicode", "Code"]}
            i={-1}
            set={(k) => type([prompt, "سلام دنیا", "猫 🐈", "if (x > 0)"][k])}
          />
          <small>
            {[...text].length} Unicode code points ·{" "}
            {new TextEncoder().encode(text).length} bytes{" "}
            {s > 0 && " · " + tokens.length + " tokens"}
          </small>
          <div className="chips">
            {(s
              ? tokens
              : [...text].map((piece) => ({
                  piece,
                  id: 0,
                  bytes: [...new TextEncoder().encode(piece)],
                }))
            ).map(({ piece, id, bytes }, k) => (
              <div key={k}>
                {piece.replaceAll(" ", "␣")}
                <small>
                  {s === 2 ? "ID " + id : "byte " + bytes.join(" ")}
                </small>
              </div>
            ))}
          </div>
          <small>
            ␣ marks a space · ↳ continues a character · teaching dictionary
          </small>
        </>
      );
    }
    case 3: {
      const length = Math.hypot(x, y);
      return (
        <>
          <svg
            viewBox="0 0 320 220"
            aria-label="Move the mint dot with the controls below"
            style={{ touchAction: "none" }}
            onPointerDown={(e) =>
              e.currentTarget.setPointerCapture(e.pointerId)
            }
            onPointerMove={(e) => {
              const m = e.currentTarget.getScreenCTM();
              if (!m || !e.currentTarget.hasPointerCapture(e.pointerId)) return;
              const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
                m.inverse(),
              );
              const snap = (n: number) =>
                Math.min(4, Math.max(-4, Math.round(n / 2.5) / 10));
              X(snap(p.x - 160));
              Y(snap(110 - p.y));
            }}
          >
            {range(9).map((n) => (
              <path
                key={n}
                d={`M${60 + n * 25} 10v200 M60 ${10 + n * 25}h200`}
                stroke={n === 4 ? "#718995" : "#24333d"}
              />
            ))}
            {s > 0 && (
              <path
                d="M160 110L210 35h-7m7 0v7"
                stroke="var(--amber)"
                strokeWidth={3}
              />
            )}
            <path
              d={`M160 110l${25 * x} ${-25 * y}`}
              stroke="var(--mint)"
              strokeWidth={3}
            />
            <circle
              cx={160 + 25 * x}
              cy={110 - 25 * y}
              r="6"
              fill="var(--mint)"
            />
          </svg>
          <Slider
            label="Across"
            min={-4}
            max={4}
            step={0.1}
            value={x}
            set={X}
          />
          <Slider label="Up" min={-4} max={4} step={0.1} value={y} set={Y} />
          <code>
            Moving {row([x, y])} · length {fmt(length)}
            {s > 0 && (
              <>
                {" "}
                / Fixed [2, 3] · length {fmt(Math.sqrt(13))}
                <br />
                Dot product {fmt(2 * x + 3 * y)} · direction match{" "}
                {length
                  ? fmt((2 * x + 3 * y) / length / Math.sqrt(13))
                  : "undefined"}{" "}
                (−1 opposite to +1 aligned)
              </>
            )}
          </code>
        </>
      );
    }
    case 4: {
      const slice = s === 3 ? i : 0,
        a = range(s < 2 ? 1 : 2).map((r) =>
          range(s === 0 ? 1 : 3).map((c) => 1 + slice * 6 + 3 * r + c),
        );
      return (
        <>
          {s === 3 && (
            <>
              <svg
                viewBox="0 0 300 148"
                role="img"
                aria-label={"Two tables, slice " + (i + 1) + " selected"}
              >
                {[1, 0].map((k) => (
                  <g
                    key={k}
                    transform={`translate(150 ${45 + 52 * k}) scale(1 .55) rotate(${j - 25})`}
                  >
                    {range(6).map((n) => (
                      <rect
                        key={n}
                        x={(n % 3) * 46 - 69}
                        y={Math.floor(n / 3) * 38 - 38}
                        width={43}
                        height={35}
                        fill={k === i ? "#20665e" : "#282f46"}
                        stroke={k === i ? "#65ebd4" : "#9885ce"}
                      />
                    ))}
                  </g>
                ))}
              </svg>
              <Slider label="Rotation" value={j} min={0} max={50} set={set} />
              <Tabs items={["Slice 1", "Slice 2"]} i={i} set={pick} />
            </>
          )}
          <code>Shape {["[]", "[3]", "[2, 3]", "[2, 2, 3]"][s]}</code>
          {!s ? (
            <div className="sentence">1</div>
          ) : s === 1 ? (
            <code>{row(a[0])}</code>
          ) : (
            <>
              <Grid title="Select an element" a={a} />
              <small>
                Row and column numbers start at zero. The index counts places
                across rows in this slice.
              </small>
            </>
          )}
        </>
      );
    }
    case 5:
      return <Product step={s} />;
    case 6:
      return (
        <>
          <Tabs items={words.slice(0, 5)} i={i} set={pick} />
          <div className="sentence">
            {words[i]} → <em>ID {i}</em>
          </div>
          {s > 0 && (
            <>
              <small>
                Untrained teaching table · select a different word to change
                rows
              </small>
              <Grid
                title="First five rows"
                row={i}
                select={pick}
                a={embedding.slice(0, 5)}
              />
              <code>
                Row {i} → {row(embedding[i])}
              </code>
            </>
          )}
        </>
      );
    case 7:
      return (
        <>
          <Tabs items={["River", "Money", "Pronoun"]} i={i} set={pick} />
          <div className="sentence">
            {["The ", "She deposited ", "The "][i]}
            <em>{s ? ["fisherman", "money", "cat"][i] : "___"}</em>
            {[" sat on the ", " at the ", " curled up because "][i]}
            <strong>{i === 2 ? "it" : "bank"}</strong>
            {i === 2 ? " was tired." : "."}
          </div>
          {s > 0 && (
            <code>
              {
                [
                  "fisherman → river bank",
                  "money → financial bank",
                  "cat → it",
                ][i]
              }{" "}
              · human interpretation
            </code>
          )}
        </>
      );
    case 8: {
      const weights = [i ? x : 1, y, 2].slice(0, i + 1),
        shares = weights.map((a) => a / sum(weights));
      return (
        <>
          <Tabs items={words.slice(0, 3)} i={i} set={pick} />
          <small>
            Choose “sat” to include all three pieces. Only current and earlier
            pieces participate.
          </small>
          {shares.map((p, k) => (
            <div key={k} className="clue">
              <b>{words[k]}</b>
              <svg viewBox="0 0 100 20" aria-hidden="true">
                <path d="M0 10H100" stroke="#65ebd4" strokeWidth={p * 14} />
              </svg>
              <code>
                {fmt(100 * p, 1)}% of {row(tiny[k])}
              </code>
            </div>
          ))}
          {i > 0 && (
            <Slider
              label="The · relative share"
              min={0}
              value={x}
              max={8}
              set={X}
            />
          )}
          {i === 2 && (
            <Slider
              label="cat · relative share"
              min={1}
              value={y}
              max={8}
              set={Y}
            />
          )}
          <code>
            {words[i]} receives {row(mul([shares], tiny.slice(0, i + 1))[0])} ·
            illustrative mix
          </code>
        </>
      );
    }
    case 9:
    case 10:
    case 11:
    case 12:
      return <Attention id={id} step={s} />;
    case 13:
      return (
        <>
          <div className="sentence">
            {i ? "Dog chases cat" : "Cat chases dog"}
          </div>
          <button className="secondary" onClick={() => pick(1 - i)}>
            Swap subjects
          </button>
          {s > 0 && (
            <>
              <svg
                viewBox="0 0 320 144"
                role="img"
                aria-label="Rotation of a unit vector by position"
              >
                {range(s).map((k) => {
                  const [a, b] = rotate([1, 0, 1, 0], j).slice(2 * k);
                  return (
                    <g
                      key={k}
                      transform={`translate(${s === 1 ? 160 : 80 + 160 * k} 70)`}
                    >
                      <circle r="58" stroke="#455666" fill="none" />
                      <path d="M-65 0h130M0 -65v130" stroke="#344551" />
                      <path
                        d={`M0 0L${a * 58} ${-b * 58}`}
                        stroke={k ? "#ffc175" : "#65ebd4"}
                        strokeWidth="3"
                      />
                      <circle cx={a * 58} cy={-b * 58} r="4" fill="white" />
                    </g>
                  );
                })}
              </svg>
              <Slider label="Position" min={0} max={100} value={j} set={set} />
              <code>
                Pair 1 · {row(rotate([1, 0], j))}
                {s === 2 &&
                  " / Pair 2 · 100× slower " +
                    row(rotate([1, 0, 1, 0], j).slice(2))}
              </code>
            </>
          )}
        </>
      );
    default:
      return <Later {...props} />;
  }
}
function Product({ step }: { step: number }) {
  const [a, A] = useState([
      [1, 2],
      [3, 1],
    ]),
    [b, B] = useState([
      [2, 1],
      [1, 3],
    ]),
    [r, R] = useState(0),
    [c, C] = useState(0);
  const left = a.slice(0, step ? 2 : 1),
    right = b.map((v) => v.slice(0, step === 2 ? 2 : 1)),
    out = mul(left, right),
    i = Math.min(r, left.length - 1),
    j = Math.min(c, right[0].length - 1);
  const edit =
    (m: Matrix, write: (a: Matrix) => void) =>
    (r: number, c: number, x: number) =>
      write(
        m.map((v, k) => (k === r ? v.map((y, l) => (l === c ? x : y)) : v)),
      );
  return (
    <>
      <div className="operands">
        <Grid title="Input" a={left} edit={edit(a, A)} row={i} />
        <Grid title="Weights" a={right} edit={edit(b, B)} />
      </div>
      <small>
        Select a number above and move its slider. Choose an answer below to
        inspect its pairs.
      </small>
      <div className="chips">
        {out.map((v, k) => (
          <div key={k}>
            Row {k}
            {v.map((n, l) => (
              <button
                key={l}
                aria-pressed={i === k && j === l}
                onClick={() => {
                  R(k);
                  C(l);
                }}
              >
                Column {l} → {fmt(n)}
              </button>
            ))}
          </div>
        ))}
      </div>
      <code key={i + "-" + j + "-" + step} className="multiplyLine">
        {left[i].map((n, k) => (
          <span key={k}>
            {k ? " + " : ""}({n} × {right[k][j]})
          </span>
        ))}{" "}
        = {fmt(out[i][j])}
      </code>
    </>
  );
}
function Attention({ id, step: s }: { id: number; step: number }) {
  const [i, pick] = useState(id === 12 ? 2 : 1),
    [mask, set] = useState(true),
    [which, choose] = useState(0);
  const h = id === 12 && s ? which : 0,
    t = head(h, mask),
    names = words.slice(0, 3);
  const values = [t.q, t.k, t.v],
    labels = ["Query", "Key", "Value"];
  const joined = [...head(0).out[i], ...head(1).out[i]],
    projection = [
      [1, 0],
      [0, 1],
      [0.5, 0],
      [0, 0.5],
    ];
  return (
    <>
      <small>
        Three pieces · separate two-number example · rounded display
      </small>
      <Tabs items={names} i={i} set={pick} />
      {id === 9 ? (
        <>
          <code>Input {row(tiny[i])}</code>
          <small>
            Read each table as two rows. Multiply the input by each column.
          </small>
          {range(s + 1).map((k) => (
            <div key={k} className="projection">
              <strong>{labels[k]}</strong> × {t.weights[k].map(row).join(" ")} →{" "}
              {row(values[k][i])}
              <small>
                {tiny[i][0]} × {t.weights[k][0][0]} + {tiny[i][1]} ×{" "}
                {t.weights[k][1][0]} = {values[k][i][0]} · first coordinate
              </small>
            </div>
          ))}
          {s === 2 && <code>Matches against all keys → {row(t.dots[i])}</code>}
        </>
      ) : id === 10 ? (
        <>
          <code>
            {words[i]} · query {row(t.q[i])}
          </code>
          {names.map((name, k) => (
            <div className="projection" key={k}>
              <strong>{name}</strong>
              {s === 0 && (
                <>
                  Input {row(tiny[k])} → Q {row(t.q[k])} K {row(t.k[k])} V{" "}
                  {row(t.v[k])}
                </>
              )}
              {s === 1 && (
                <>
                  {row(t.q[i])} · {row(t.k[k])} = {t.dots[i][k]}
                </>
              )}
              {s === 2 && (
                <>
                  {t.dots[i][k]} ÷ √2 = {fmt(t.raw[i][k])}
                </>
              )}
              {s === 3 && (
                <>
                  {fmt(t.raw[i][k])} → {k > i ? "blocked (−∞)" : "keep"}
                </>
              )}
              {s === 4 && (
                <>
                  {fmt(t.scores[i][k])} → {fmt(t.p[i][k] * 100, 2)}%
                </>
              )}
              {s === 5 && (
                <>
                  {fmt(t.p[i][k])} × {row(t.v[k])} →{" "}
                  {row(t.v[k].map((n) => n * t.p[i][k]))}
                </>
              )}
            </div>
          ))}
          {s === 4 && (
            <small>
              Shares add to 100% before rounding. A blocked position gets zero.
            </small>
          )}
          {s === 5 && (
            <>
              <code>Sum → {row(t.out[i])}</code>
              <small>
                Attention = softmax(QKᵀ / √width + mask)V · Kᵀ turns key rows
                into columns.
              </small>
            </>
          )}
        </>
      ) : id === 11 ? (
        <>
          <button
            className="secondary"
            aria-pressed={mask}
            onClick={() => set(!mask)}
          >
            Causal mask {mask ? "on" : "off"}
          </button>
          <Grid
            title="Shares · rows look at columns"
            row={i}
            select={pick}
            a={t.p}
          />
          <code>
            {names[i]} can see{" "}
            {names.filter((_, k) => !mask || k <= i).join(", ")}
          </code>
        </>
      ) : (
        <>
          <div className="headChannels">
            {range(s ? 2 : 1).map((n) => (
              <button key={n} aria-pressed={h === n} onClick={() => choose(n)}>
                Head {n + 1}
                <span>
                  {head(n).p[i].map((v, k) => (
                    <i key={k} style={{ width: v * 100 + "%" }} />
                  ))}
                </span>
                {row(head(n).out[i])}
              </button>
            ))}
          </div>
          <code>
            Query {row(t.q[i])} → shares {row(t.p[i])} → mix {row(t.out[i])}
          </code>
          {s === 2 && (
            <>
              <code>Joined {row(joined)}</code>
              <Grid title="Output projection" a={projection} />
              <code>Result {row(mul([joined], projection)[0])}</code>
            </>
          )}
        </>
      )}
    </>
  );
}
