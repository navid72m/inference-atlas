import { useState, useEffect, useRef } from "react";
import {
  ZoomIn,
  ZoomOut,
  ArrowUpRight,
  Pause,
  Play,
  StepBack,
  StepForward,
} from "lucide-react";
import { refs } from "./content";
import { type Matrix } from "./math";
export const fmt = (x: number, n = 3) =>
  Number.isFinite(x)
    ? Number(x.toFixed(n)).toLocaleString("en-US", { maximumFractionDigits: n })
    : "−∞";
export const bytes = (b: number) =>
  b >= 1e9
    ? fmt(b / 1e9) + " GB"
    : b >= 1e6
      ? fmt(b / 1e6) + " MB"
      : b >= 1000
        ? fmt(b / 1000) + " kB"
        : fmt(b) + " B";
export function Sources({ names }: { names: string[] }) {
  return (
    <div className="sources">
      {names.map((n) => (
        <a key={n} href={refs[n]} target="_blank" rel="noreferrer">
          {n}
          <ArrowUpRight size={14} />
        </a>
      ))}
    </div>
  );
}
export function Tabs({
  items,
  i,
  set,
}: {
  items: readonly string[];
  i: number;
  set: (n: number) => void;
}) {
  return (
    <div className="tabs">
      {items.map((s, j) => (
        <button key={j} aria-pressed={i === j} onClick={() => set(j)}>
          {s}
        </button>
      ))}
    </div>
  );
}
export function Slider({
  label,
  value,
  min = 1,
  max,
  step = 1,
  set,
}: {
  label: string;
  value: number;
  min?: number;
  max: number;
  step?: number;
  set: (n: number) => void;
}) {
  return (
    <label>
      {label} <output>{fmt(value)}</output>
      <input
        aria-label={label}
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
export function Stats({ data }: { data: Record<string, string | number> }) {
  return (
    <dl>
      {Object.entries(data).map(([k, v]) => (
        <div key={k}>
          <dt>{k}</dt>
          <dd>{typeof v === "number" ? fmt(v) : v}</dd>
        </div>
      ))}
    </dl>
  );
}
export function Grid({
  a,
  title,
  edit,
  row,
  select,
}: {
  a: Matrix;
  title: string;
  edit?: (i: number, j: number, x: number) => void;
  row?: number;
  select?: (i: number) => void;
}) {
  const [cell, set] = useState([0, 0]),
    [zoom, scale] = useState(1),
    i = Math.min(cell[0], a.length - 1),
    j = Math.min(cell[1], a[0].length - 1);
  const peak = Math.max(
    0.00001,
    ...a.flat().filter(Number.isFinite).map(Math.abs),
  );
  return (
    <div className="matrix">
      <div className="mono gridTop">
        <span>
          {title} · {a.length} × {a[0].length}
        </span>
        <button
          disabled={zoom <= 0.8}
          aria-label={"Zoom out " + title}
          onClick={() => scale(zoom - 0.25)}
        >
          <ZoomOut />
        </button>
        <button
          disabled={zoom >= 2}
          aria-label={"Zoom in " + title}
          onClick={() => scale(zoom + 0.25)}
        >
          <ZoomIn />
        </button>
      </div>
      <div
        className="scroll"
        tabIndex={0}
        role="region"
        aria-label={title + " · scroll to pan"}
        style={{ fontSize: zoom + "rem" }}
      >
        <table aria-label={title}>
          <tbody>
            {a.map((r, y) => (
              <tr key={y} className={y === row ? "selected" : ""}>
                {r.map((x, z) => (
                  <td key={z}>
                    <button
                      aria-description={`${title} row ${y} column ${z} value ${x}`}
                      style={{
                        background: Number.isFinite(x)
                          ? `rgba(${x < 0 ? "181,144,255" : "64,239,207"},${0.06 + (0.36 * Math.abs(x)) / peak})`
                          : "#15171d",
                      }}
                      onClick={() => {
                        set([y, z]);
                        select?.(y);
                      }}
                    >
                      {fmt(x, 2)}
                    </button>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <small>
        [{i}, {j}] = {fmt(a[i][j], 8)} · row-major index {i * a[0].length + j}
      </small>
      {edit && (
        <Slider
          label="Edit selected value"
          min={-4}
          max={4}
          step={0.01}
          value={a[i][j]}
          set={(x) => edit(i, j, x)}
        />
      )}
    </div>
  );
}
export function Player({
  n,
  i,
  set,
}: {
  n: number;
  i: number;
  set: (x: number) => void;
}) {
  const target = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(true);
  useEffect(() => {
    const update = () => setVisible(!document.hidden);
    document.addEventListener("visibilitychange", update);
    const observer =
      typeof IntersectionObserver === "undefined"
        ? null
        : new IntersectionObserver((es) => {
            if (!es[0].isIntersecting) toggle(false);
          });
    if (target.current) observer?.observe(target.current);
    return () => {
      observer?.disconnect();
      document.removeEventListener("visibilitychange", update);
    };
  }, []);
  const [play, toggle] = useState(false),
    [speed, pace] = useState(1);
  useEffect(() => {
    if (!play || !visible) return;
    if (i >= n - 1) {
      toggle(false);
      return;
    }
    const t = setTimeout(() => set(i + 1), 1300 / speed);
    return () => clearTimeout(t);
  }, [i, n, play, speed, set, visible]);
  return (
    <div ref={target} className="player">
      <button
        disabled={!i}
        aria-label="Previous step"
        onClick={() => {
          toggle(false);
          set(i - 1);
        }}
      >
        <StepBack />
      </button>
      <button
        aria-label={play ? "Pause" : "Play"}
        onClick={() => {
          if (i === n - 1) set(0);
          toggle(!play);
        }}
      >
        {play ? <Pause /> : <Play />}
      </button>
      <button
        disabled={i >= n - 1}
        aria-label="Next step"
        onClick={() => {
          toggle(false);
          set(i + 1);
        }}
      >
        <StepForward />
      </button>
      <input
        aria-label="Scrub steps"
        type="range"
        min="0"
        max={n - 1}
        value={i}
        onChange={(e) => {
          toggle(false);
          set(+e.target.value);
        }}
      />
      <span>
        {i + 1}/{n}
      </span>
      <select
        aria-label="Playback speed"
        value={speed}
        onChange={(e) => pace(+e.target.value)}
      >
        {[0.5, 1, 2, 4].map((x) => (
          <option key={x} value={x}>
            {x}×
          </option>
        ))}
      </select>
    </div>
  );
}
export function useControls(defaults: Record<string, number>) {
  const [v, patch] = useState(defaults);
  return {
    v,
    set: (k: string, x: number) => patch((a) => ({ ...a, [k]: x })),
    s: (k: string, label: string, max: number, min = 1, step = 1) => (
      <Slider
        key={k}
        label={label}
        min={min}
        max={max}
        step={step}
        value={v[k]}
        set={(x) => patch((a) => ({ ...a, [k]: x }))}
      />
    ),
    t: (k: string, items: string[]) => (
      <Tabs
        key={k}
        items={items}
        i={v[k]}
        set={(x) => patch((a) => ({ ...a, [k]: x }))}
      />
    ),
  };
}
