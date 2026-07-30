"use client";

import { useMemo, useState } from "react";
import type { SpendPoint } from "@/lib/mock-data";

type SpendChartProps = {
  data: SpendPoint[];
};

function smoothPath(points: { x: number; y: number }[]) {
  if (points.length < 2) return "";
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i === 0 ? i : i - 1];
    const p1 = points[i];
    const p2 = points[i + 1];
    const p3 = points[i + 2] ?? p2;
    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;
    d += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }
  return d;
}

export function SpendChart({ data }: SpendChartProps) {
  const [hover, setHover] = useState<number | null>(null);

  const width = 720;
  const height = 240;
  const pad = { top: 20, right: 20, bottom: 36, left: 52 };
  const innerW = width - pad.left - pad.right;
  const innerH = height - pad.top - pad.bottom;

  const { points, gridYs, yLabels, linePath, areaPath } = useMemo(() => {
    const maxSpend = Math.max(...data.map((d) => d.spend));
    const minSpend = Math.min(...data.map((d) => d.spend)) * 0.9;
    const range = maxSpend - minSpend || 1;

    const pts = data.map((d, i) => {
      const x = pad.left + (i / Math.max(data.length - 1, 1)) * innerW;
      const y = pad.top + innerH - ((d.spend - minSpend) / range) * innerH;
      return { ...d, x, y };
    });

    const line = smoothPath(pts);
    const area = [
      line,
      `L ${pts[pts.length - 1].x} ${pad.top + innerH}`,
      `L ${pts[0].x} ${pad.top + innerH}`,
      "Z",
    ].join(" ");

    const ys = [0, 0.33, 0.66, 1].map((t) => pad.top + innerH * (1 - t));
    const labels = [0, 0.33, 0.66, 1].map((t) =>
      Math.round(minSpend + range * t)
    );

    return {
      points: pts,
      gridYs: ys,
      yLabels: labels,
      linePath: line,
      areaPath: area,
    };
  }, [data, innerH, innerW, pad.left, pad.top]);

  const active = hover !== null ? points[hover] : points[points.length - 1];

  return (
    <div>
      <div className="mb-4 flex items-end justify-between gap-4">
        <div>
          <p className="text-[13px] text-ink-tertiary">Current month</p>
          <p className="mt-1 text-[22px] font-medium tracking-tightish text-ink">
            ${active.spend.toLocaleString()}
          </p>
        </div>
        <div className="text-right">
          <p className="text-[13px] text-ink-tertiary">Billable seats</p>
          <p className="mt-1 text-[15px] font-medium text-ink">{active.seats}</p>
        </div>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="h-auto w-full"
          role="img"
          aria-label="Monthly spend chart"
          onMouseLeave={() => setHover(null)}
        >
          <defs>
            <linearGradient id="spendFill" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#2B6CFF" stopOpacity="0.18" />
              <stop offset="55%" stopColor="#FF4D8D" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#FF7A1A" stopOpacity="0" />
            </linearGradient>
          </defs>

          {gridYs.map((y, i) => (
            <g key={y}>
              <line
                x1={pad.left}
                x2={width - pad.right}
                y1={y}
                y2={y}
                stroke="#E8E2DE"
                strokeWidth="1"
              />
              <text
                x={pad.left - 12}
                y={y + 3.5}
                textAnchor="end"
                fill="#7A7470"
                fontSize="11"
                fontFamily="var(--font-jakarta), ui-sans-serif, system-ui, sans-serif"
              >
                ${(yLabels[i] / 1000).toFixed(1)}k
              </text>
            </g>
          ))}

          <path d={areaPath} fill="url(#spendFill)" />
          <path
            d={linePath}
            fill="none"
            stroke="#2B6CFF"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />

          {points.map((p, i) => (
            <g key={p.label}>
              <rect
                x={p.x - innerW / data.length / 2}
                y={pad.top}
                width={innerW / data.length}
                height={innerH}
                fill="transparent"
                onMouseEnter={() => setHover(i)}
              />
              <text
                x={p.x}
                y={height - 12}
                textAnchor="middle"
                fill="#7A7470"
                fontSize="11"
                fontFamily="var(--font-jakarta), ui-sans-serif, system-ui, sans-serif"
              >
                {p.label}
              </text>
              {(hover === i || (hover === null && i === points.length - 1)) && (
                <>
                  <line
                    x1={p.x}
                    x2={p.x}
                    y1={pad.top}
                    y2={pad.top + innerH}
                    stroke="#E8E2DE"
                    strokeWidth="1"
                    strokeDasharray="3 3"
                  />
                  <circle cx={p.x} cy={p.y} r="4.5" fill="#FF4D8D" />
                  <circle cx={p.x} cy={p.y} r="2.25" fill="#FFFFFF" />
                </>
              )}
            </g>
          ))}
        </svg>
      </div>
    </div>
  );
}
