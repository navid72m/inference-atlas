import { memo, useId } from "react";
import { range, rng } from "./math";
const teal = "#62f7de",
  gold = "#ffc175",
  violet = "#b49aff";
export const Silicon = memo(function Silicon({ mode = 0 }: { mode?: number }) {
  const id = useId(),
    url = (n: string) => "url(#" + id + n + ")",
    r = rng(175);
  const plane = (y: number) => "matrix(1 .48 -1 .48 365 " + y + ")";
  function slab(y: number, w: number, h: number, c: string, face: string) {
    const d = w * 0.48;
    return (
      <g stroke={c} strokeWidth=".8">
        <path
          fill={url("edge")}
          d={`M${365 - w} ${y}l${w} ${d} ${w} ${-d}v${h}l${-w} ${d} ${-w} ${-d}z`}
        />
        <path d={`M365 ${y + d}v${h}`} />
        <rect
          transform={plane(y)}
          x={-w / 2}
          y={-w / 2}
          width={w}
          height={w}
          rx="4"
          fill={face}
        />
      </g>
    );
  }
  return (
    <svg
      className="chip"
      viewBox="0 0 740 560"
      role="img"
      aria-label="Exploded conceptual stack. Tensor tiles above the compute die and a memory substrate with moving data paths."
    >
      <defs>
        {[
          ["edge", "#15242d", "#02070c", "#284451"],
          ["base", "#213441", "#0b131c", "#284053"],
          ["die", "#15484f", "#0b1924", "#215865"],
          ["glass", "#30cdbd88", "#093744dd", "#43efd486"],
        ].map(([n, a, b, c]) => (
          <linearGradient id={id + n} key={n} x2="1" y2=".35">
            <stop stopColor={a} />
            <stop offset=".51" stopColor={b} />
            <stop offset="1" stopColor={c} />
          </linearGradient>
        ))}
        <radialGradient id={id + "light"}>
          <stop stopColor={teal} stopOpacity=".55" />
          <stop offset="1" stopColor="#00bfce" stopOpacity="0" />
        </radialGradient>
        <pattern
          id={id + "cells"}
          width="12"
          height="12"
          patternUnits="userSpaceOnUse"
        >
          <rect
            width="10.7"
            height="10.7"
            fill="#28cdc5"
            fillOpacity=".14"
            stroke={teal}
            strokeOpacity=".67"
            strokeWidth=".6"
          />
        </pattern>
      </defs>
      <ellipse
        cx="365"
        cy="270"
        rx="354"
        ry="250"
        fill={url("light")}
        opacity=".32"
      />
      {range(4).map((s) => (
        <g key={s} transform={plane(355) + " rotate(" + s * 90 + ")"}>
          {range(25).map((j) => {
            const y = j * 8 - 96,
              a = 120 + r() * 100,
              b = (j - 12) * 6,
              x = a + Math.abs(b),
              end = x + 30 + r() * 140;
            const d = `M102 ${y}H${a}L${x} ${y + b}H${end}`;
            return (
              <g key={j}>
                <path
                  d={d}
                  fill="none"
                  stroke={j % 4 ? "#396371" : teal}
                  opacity={0.16 + r() * 0.42}
                  strokeWidth=".8"
                />
                <circle
                  cx={end}
                  cy={y + b}
                  r="1.7"
                  fill={j % 3 ? "#497882" : gold}
                />
                {j % 4 === 0 && (
                  <path
                    className="flow"
                    style={{ animationDelay: -r() * 6 + "s" }}
                    d={d}
                    stroke={j % 8 ? gold : teal}
                    strokeWidth="2"
                    fill="none"
                  />
                )}
              </g>
            );
          })}
        </g>
      ))}
      {slab(366, 204, 9, "#516675", url("base"))}
      {range(62).map((i) => (
        <g key={i}>
          {[-1, 1].map((s) => (
            <path
              key={s}
              d={`M${365 + s * (6 + i * 3.1)} ${464 - (6 + i * 3.1) * 0.48}v9`}
              stroke={i % 5 ? "#daa35d" : gold}
              strokeWidth="1.5"
            />
          ))}
        </g>
      ))}
      {slab(353, 204, 9, "#78919f", url("base"))}
      <g transform={plane(353)}>
        {range(4).map((s) => (
          <g key={s} transform={"rotate(" + s * 90 + ")"}>
            {range(5).map((i) => (
              <g key={i}>
                <rect
                  x={-84 + i * 34}
                  y="-94"
                  width="31"
                  height="23"
                  rx="2"
                  fill="#070d15"
                  stroke="#839299"
                />
                {range(8).map((j) => (
                  <path
                    key={j}
                    d={`M${-81 + i * 34 + j * 3.5} -91v16`}
                    stroke={j % 3 ? "#40505d" : gold}
                  />
                ))}
              </g>
            ))}
          </g>
        ))}
      </g>
      {slab(333, 135, 11, "#cb9d63", "#101e26")}
      <ellipse cx="365" cy="300" rx="205" ry="82" fill={url("light")} />
      {range(42).map((i) => {
        const x = (r() - 0.5) * 310;
        return (
          <path
            key={i}
            d={`M${365 + x} ${245 + r() * 30}v${60 + r() * 48}`}
            stroke={i % 4 ? teal : gold}
            opacity=".62"
            strokeDasharray="2 6"
          />
        );
      })}
      {slab(256, 182, 14, "#779ca5", url("base"))}
      {slab(249, 176, 6, teal, url("die"))}
      <g transform={plane(247)}>
        {range(36).map((i) => (
          <g
            key={i}
            transform={`translate(${(i % 6) * 27 - 80},${Math.floor(i / 6) * 27 - 80})`}
          >
            <rect
              width="25"
              height="25"
              stroke={teal}
              strokeWidth=".65"
              fill="#0d2733"
            />
            {range(6).map((j) => (
              <rect
                key={j}
                x="2"
                y={2 + j * 3.6}
                width={14 + 7 * r()}
                height="2.2"
                fill={i % 5 ? teal : gold}
                opacity={0.18 + r() * 0.65}
              />
            ))}
          </g>
        ))}
      </g>
      {slab(230, 64, 9, "#90fff1", url("die"))}
      <g transform={plane(229)}>
        <rect x="-28" y="-28" width="56" height="56" fill={url("cells")} />
      </g>
      {range(55).map((i) => {
        const x = (r() - 0.5) * 255,
          y = 119 + (0.5 - Math.abs(x) / 255) * 110 * r();
        return (
          <g key={i}>
            <path
              stroke={teal}
              opacity=".25"
              strokeDasharray="2 5"
              d={`M${365 + x} ${y}V${y + 105}`}
            />
            <circle
              className="fall"
              style={{ animationDelay: -r() * 4 + "s" }}
              cx={365 + x}
              cy={y}
              r={0.7 + r() * 1.4}
              fill={i % 4 ? teal : gold}
            />
          </g>
        );
      })}
      <ellipse cx="365" cy="144" rx="178" ry="84" fill={url("light")} />
      {slab(131, 144, 7, teal, url("glass"))}
      <g transform={plane(131)}>
        <rect x="-72" y="-72" width="144" height="144" fill={url("cells")} />
        {range(144).map((i) => (
          <rect
            key={i}
            x={(i % 12) * 12 - 71}
            y={Math.floor(i / 12) * 12 - 71}
            width="9"
            height="9"
            fill={teal}
            opacity={r() ** 3 * 0.74}
          />
        ))}
      </g>
      {[
        [509, 131, 559, 81, "Tensors"],
        [547, 249, 585, 211, "Compute"],
        [569, 355, 608, 394, "Memory"],
      ].map(([x, y, a, b, t], i) => (
        <g
          key={t}
          transform="translate(-4 0)"
          opacity={!mode || mode === i + 1 ? 1 : 0.48}
        >
          <path d={`M${x} ${y}L${a} ${b}h26`} fill="none" stroke="#83999d" />
          <circle cx={x} cy={y} r="3.2" fill={i === 2 ? gold : teal} />
          <text x={+a + 33} y={+b + 5} fill="#d6e6e8" fontSize="14">
            {t}
          </text>
        </g>
      ))}
    </svg>
  );
});
export function Mini({ i }: { i: number }) {
  const c = [teal, violet, gold, "#81baff"][i % 4],
    r = rng(32);
  return (
    <svg viewBox="0 0 280 112" aria-hidden="true" style={{ color: c }}>
      {i === 0 ? (
        <>
          <rect
            x="49"
            y="29"
            width="182"
            height="54"
            rx="8"
            stroke={c}
            strokeOpacity=".55"
            fill={c}
            fillOpacity=".065"
          />
          <text x="70" y="63" fill="#edfffc" fontSize="21">
            The sky is
          </text>
          <path stroke={c} strokeWidth="2" d="M207 43v26" />
        </>
      ) : i === 1 ? (
        ["The", " sky", " is"].map((t, j) => (
          <g key={t} transform={`translate(${32 + j * 75} 20)`}>
            <rect
              width="65"
              height="36"
              rx="5"
              fill={c}
              fillOpacity=".13"
              stroke={c}
            />
            <text x="32" y="24" textAnchor="middle" fill={c}>
              {t}
            </text>
            <path stroke={c} d="M32 36v17m-4-4 4 4 4-4" />
            <text x="32" y="74" textAnchor="middle" fill={c} fontSize="13">
              00{j}
            </text>
          </g>
        ))
      ) : i % 3 === 2 ? (
        range(4).map((j) => (
          <g key={j} transform={`translate(140 ${76 - j * 15})`}>
            <path
              d="M-71 0 0-24 71 0v6L0 30 -71 6Z"
              fill="#211f21"
              stroke={c}
            />
            <path
              d="M-71 0 0 24 71 0 0-24Z"
              stroke={c}
              fill={c}
              fillOpacity=".16"
            />
            {range(11).map((k) => (
              <path
                key={k}
                d={`M${-58 + k * 5} ${9 + k * 1.68}v3`}
                stroke={c}
              />
            ))}
          </g>
        ))
      ) : (
        range(98).map((j) => (
          <rect
            key={j}
            x={50 + (j % 14) * 13}
            y={12 + Math.floor(j / 14) * 13}
            width="10"
            height="10"
            rx="1"
            fill={c}
            opacity={
              i === 5 && j % 14 > Math.floor(j / 14) * 2
                ? 0.05
                : 0.16 + r() * 0.84
            }
          />
        ))
      )}
    </svg>
  );
}
