import { useRef, useState, type ReactNode } from "react";
import {
  RotateCcw,
  ZoomIn,
  ZoomOut,
  Move,
  Layers,
  RotateCw,
} from "lucide-react";
import { range } from "./math";
const mint = "#67f2d8",
  gold = "#ffc579",
  blue = "#84bbff",
  lilac = "#c3a6ff";
type Point = [number, number];
type Props = {
  depth: number;
  layer: number;
  token: number;
  pass: number;
  expanded: boolean;
  select: (i: number) => void;
  angle?: number;
  zoom?: number;
  dx?: number;
  dy?: number;
  lite?: boolean;
  path?: boolean;
  last?: string;
};
export function Tower({
  depth,
  layer,
  token,
  pass,
  expanded,
  select,
  angle = 32,
  zoom = 1,
  dx = 0,
  dy = 0,
  lite = false,
  path = true,
  last,
}: Props) {
  const theta = (angle * Math.PI) / 180,
    c = Math.cos(theta),
    s = Math.sin(theta);
  const gap = (expanded ? 302 : 175) / (depth + 1);
  const middle = (i: number) => 245 + (i - (depth - 1) / 2) * gap;
  function p(x: number, z: number, y: number): Point {
    return [378 + c * x - s * z, y + 0.32 * (s * x + c * z)];
  }
  function plane(w: number, h: number, y: number) {
    return [
      [-w, -h],
      [w, -h],
      [w, h],
      [-w, h],
    ].map(([x, z]) => p(x, z, y));
  }
  function plate(y: number, color: string, active: boolean, kind: number) {
    const w = kind === 0 ? 113 : kind === 3 ? 95 : 132,
      h = kind === 3 ? 45 : 64;
    const top = plane(w, h, y),
      side = plane(w, h, y + 8);
    const matrix =
      "matrix(" + [c, 0.32 * s, -s, 0.32 * c, 378, y].join(" ") + ")";
    return (
      <g>
        {range(4).map((i) => {
          const j = (i + 1) % 4;
          return (
            <polygon
              key={i}
              points={[top[i], top[j], side[j], side[i]].join(" ")}
              fill="#112332"
              stroke={color}
              strokeOpacity=".56"
              strokeWidth=".9"
            />
          );
        })}
        <polygon
          points={top.join(" ")}
          fill="#0e1c27"
          stroke={active ? "#edfffb" : color}
          strokeWidth={active ? 2 : 1}
        />
        <g transform={matrix}>
          <rect
            x={-w + 4}
            y={-h + 4}
            width={2 * w - 8}
            height={2 * h - 8}
            fill={color}
            fillOpacity={active ? 0.21 : 0.07}
            stroke={color}
            strokeWidth=".8"
          />
          {kind === 1
            ? range(3).map((i) => (
                <g key={i} transform={"translate(" + (-118 + i * 81) + " -49)"}>
                  {range(lite ? 2 : 6).map((j) => (
                    <rect
                      key={j}
                      x="0"
                      y={j * 16}
                      width="73"
                      height="13"
                      rx="2"
                      fill={[mint, lilac, gold][i]}
                      fillOpacity={j === token % 6 ? 0.81 : 0.23}
                      stroke={[mint, lilac, gold][i]}
                      strokeWidth="1"
                    />
                  ))}
                </g>
              ))
            : range(lite ? 8 : kind === 2 ? 24 : 12).map((i) => {
                const n = lite ? 8 : kind === 2 ? 24 : 12;
                return (
                  <rect
                    key={i}
                    x={10 - w + (i * (2 * w - 20)) / n}
                    y={12 - h}
                    width={(2 * w - 20) / n - 3}
                    height={2 * h - 24}
                    rx="1"
                    fill={color}
                    fillOpacity={i === token % n ? 0.9 : 0.2 + (i % 3) * 0.09}
                    stroke={color}
                    strokeWidth=".9"
                  />
                );
              })}
        </g>
        {top.map(([x, y], i) => (
          <circle key={i} cx={x} cy={y} r="2" fill={color} />
        ))}
      </g>
    );
  }
  const ys = range(depth + 2).map((i) => middle(i - 1));
  return (
    <svg
      className="modelSvg"
      viewBox="0 0 760 500"
      role="group"
      aria-label={
        "Decoder with " +
        depth +
        " stacked blocks. Select any labeled layer to open it."
      }
    >
      <defs>
        <pattern
          id="dotsT"
          width="22"
          height="22"
          patternUnits="userSpaceOnUse"
        >
          <circle cx="1" cy="1" r=".8" fill="#466270" opacity=".53" />
        </pattern>
        <radialGradient id="lightT">
          <stop stopColor="#1b5a60" stopOpacity=".32" />
          <stop offset="1" stopColor="#071017" stopOpacity="0" />
        </radialGradient>
      </defs>
      <rect width="760" height="500" fill="#0a1016" />
      <rect width="760" height="500" fill="url(#dotsT)" />
      <ellipse cx="378" cy="233" rx="328" ry="243" fill="url(#lightT)" />
      <g
        transform={`translate(${dx + 378} ${dy + 245}) scale(${zoom}) translate(-378 -245)`}
      >
        {[-1, 1].flatMap((x) =>
          [-1, 1].map((z) => (
            <polyline
              key={x + "," + z}
              points={ys.map((y) => p(x * 132, z * 64, y)).join(" ")}
              stroke="#42606b"
              strokeDasharray="3 5"
              fill="none"
            />
          )),
        )}
        {ys.map((y, j) => {
          const i = j - 1,
            active = i === layer,
            io = i < 0 || i === depth,
            col = i < 0 ? blue : i === depth ? gold : active ? mint : "#72a6ad",
            offset = io ? 0 : Math.min(19, gap * 0.22);
          return (
            <g key={j} onClick={() => select(i)} style={{ cursor: "pointer" }}>
              {plate(y - offset, col, active, i < 0 ? 0 : i === depth ? 3 : 1)}
              {!io &&
                gap > 32 &&
                plate(y + offset, active ? lilac : "#9b93bd", active, 2)}
            </g>
          );
        })}
        {path && (
          <g>
            <path
              d={`M378 30 V${ys[0] - 30} L201 ${ys[0]} V${ys.at(-1)} L378 ${ys.at(-1)! + 36} V470`}
              fill="none"
              stroke={mint}
              strokeWidth="1.5"
              opacity=".7"
              strokeDasharray="5 5"
              className="traceLine"
            />
            {ys.map((y, j) => (
              <g key={j}>
                <path d={"M201 " + y + "h63"} stroke={mint} strokeWidth="1.2" />
                <circle
                  cx="201"
                  cy={y}
                  r={layer === j - 1 ? 6 : 3}
                  stroke={mint}
                  fill={layer === j - 1 ? mint : "#08141c"}
                />
              </g>
            ))}
          </g>
        )}
      </g>
      <g fontFamily="monospace" fontSize="14">
        {ys.map((y, j) => {
          const i = j - 1,
            is = i === layer,
            left = j % 2 === 0,
            color = is ? mint : "#d5e2eb",
            label =
              i === -1
                ? "Embedding"
                : i === depth
                  ? "LM head"
                  : "Block " + String(i + 1).padStart(2, "0");
          const ly =
            range(depth + 2).length > 8 ? 61 + j * (360 / (depth + 1)) : y;
          return (
            <g
              key={i}
              role="button"
              tabIndex={0}
              aria-label={"Open " + label}
              aria-pressed={is}
              className="plateLabel"
              onClick={() => select(i)}
              onKeyDown={(e) => {
                if (["Enter", " "].includes(e.key)) {
                  e.preventDefault();
                  select(i);
                }
              }}
            >
              <path
                d={`M${left ? 169 : 591} ${ly} L${left ? 190 : 570} ${ly} L${378 + dx + (left ? -122 : 122) * zoom} ${245 + dy + (y - 245) * zoom}`}
                fill="none"
                stroke={is ? mint : "#55717e"}
                strokeDasharray={is ? "none" : "3 3"}
              />
              <rect
                x={left ? 21 : 591}
                y={ly - 18}
                width="148"
                height="36"
                rx="6"
                fill={is ? "#123b39" : "#101c25"}
                stroke={is ? mint : "#344a58"}
              />
              <text x={left ? 33 : 603} y={ly + 5} fill={color}>
                {label}
              </text>
              <text x={left ? 145 : 715} y={ly + 5} fill={color}>
                ↗
              </text>
            </g>
          );
        })}
        <text x="378" y="23" textAnchor="middle" fill={blue}>
          INPUT · {pass ? "DECODE" : "PREFILL"}
        </text>
        <text x="378" y="488" textAnchor="middle" fill={gold}>
          OUTPUT · {last || "pending"}
        </text>
      </g>
    </svg>
  );
}
export function Camera({
  children,
  initial = 32,
}: {
  children: (
    angle: number,
    z: number,
    x: number,
    y: number,
    lite: boolean,
  ) => ReactNode;
  initial?: number;
}) {
  const [a, turn] = useState(initial),
    [z, zoom] = useState(1),
    [x, pan] = useState(0),
    [y, lift] = useState(0),
    [move, drag] = useState(false),
    [lite, simplify] = useState(false);
  const start = useRef<[number, number, number, number, number] | null>(null);
  const limit = (v: number) => Math.max(-150, Math.min(150, v));
  function reset() {
    turn(initial);
    zoom(1);
    pan(0);
    lift(0);
    drag(false);
    simplify(false);
  }
  return (
    <div className="camera">
      <div
        className="viewPort"
        role="group"
        style={{ touchAction: move ? "none" : undefined }}
        tabIndex={0}
        aria-label="Drag to rotate, or use arrow keys. Shift and arrows pan. Plus and minus zoom."
        onKeyDown={(e) => {
          if (
            ![
              "ArrowLeft",
              "ArrowRight",
              "ArrowUp",
              "ArrowDown",
              "+",
              "-",
            ].includes(e.key)
          )
            return;
          e.stopPropagation();
          e.preventDefault();
          const d = e.key === "ArrowLeft" ? -1 : e.key === "ArrowRight" ? 1 : 0;
          if (d) {
            if (move || e.shiftKey) pan(limit(x + d * 15));
            else turn(a + d * 10);
          } else if (e.key.startsWith("Arrow"))
            lift(limit(y + (e.key === "ArrowUp" ? -15 : 15)));
          else
            zoom(
              Math.max(0.6, Math.min(2.4, z + (e.key === "+" ? 0.2 : -0.2))),
            );
        }}
        onPointerDown={(e) => {
          if ((e.target as Element).closest("[role=button]")) return;
          start.current = [e.clientX, e.clientY, a, x, y];
        }}
        onPointerMove={(e) => {
          if (!start.current || !e.buttons) return;
          const [sx, sy, angle, px, py] = start.current;
          if (Math.abs(e.clientX - sx) + Math.abs(e.clientY - sy) < 4) return;
          e.currentTarget.setPointerCapture(e.pointerId);
          if (move) {
            pan(limit(px + e.clientX - sx));
            lift(limit(py + e.clientY - sy));
          } else turn(angle + (e.clientX - sx) * 0.5);
        }}
        onPointerCancel={() => (start.current = null)}
        onPointerUp={() => (start.current = null)}
      >
        {children(a, z, x, y, lite)}
      </div>
      <div className="camtools">
        <button aria-label="Rotate left" onClick={() => turn(a - 15)}>
          <RotateCcw />
        </button>
        <button aria-label="Rotate right" onClick={() => turn(a + 15)}>
          <RotateCw />
        </button>
        <button
          aria-label="Pan mode"
          aria-pressed={move}
          onClick={() => drag(!move)}
        >
          <Move />
        </button>
        <button
          aria-label="Zoom out"
          disabled={z <= 0.61}
          onClick={() => zoom(Math.max(0.6, z - 0.2))}
        >
          <ZoomOut />
        </button>
        <button
          aria-label="Zoom in"
          disabled={z >= 2.39}
          onClick={() => zoom(Math.min(2.4, z + 0.2))}
        >
          <ZoomIn />
        </button>
        <button
          aria-label="Simplify geometry"
          aria-pressed={lite}
          onClick={() => simplify(!lite)}
        >
          <Layers />
        </button>
        <button onClick={reset}>Reset view</button>
        <small>
          {Math.round(a) % 360}° · {Math.round(z * 100)}%
        </small>
      </div>
    </div>
  );
}
