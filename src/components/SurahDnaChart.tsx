"use client";

import React from "react";
import type { Locale } from "@/types/firmament";

interface SurahDnaChartProps {
  dna: [string, number, number][];
  rev: "meccan" | "medinan";
  locale: Locale;
  onSelectRoot: (root: string) => void;
}

export default function SurahDnaChart({
  dna,
  rev,
  locale,
  onSelectRoot,
}: SurahDnaChartProps) {
  if (!dna || dna.length === 0) return null;

  const size = 230;
  const cx = size / 2;
  const cy = size / 2;
  const maxR = 68;
  const maxCount = Math.max(...dna.map((d) => d[1]), 1);
  const accent = rev === "medinan" ? "#5bc0f8" : "#f0c15a";

  const points = dna.map(([root, count, total], i) => {
    const angle = (i / dna.length) * Math.PI * 2 - Math.PI / 2;
    const norm = 0.25 + 0.75 * (count / maxCount);
    const r = norm * maxR;
    const lx = cx + (maxR + 22) * Math.cos(angle);
    const ly = cy + (maxR + 22) * Math.sin(angle);
    return {
      root,
      count,
      total,
      x: cx + r * Math.cos(angle),
      y: cy + r * Math.sin(angle),
      ox: cx + maxR * Math.cos(angle),
      oy: cy + maxR * Math.sin(angle),
      lx,
      ly,
    };
  });

  const polygonPts = points.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(" ");

  return (
    <div className="rounded-xl border border-white/10 bg-white/[0.03] p-3">
      <div className="mb-1 flex items-center justify-between">
        <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
          {locale === "tr" ? "Sure Kök DNA Parmak İzi" : "Surah Root DNA Fingerprint"}
        </span>
        <span className="text-[10px] text-slate-400">
          {locale === "tr" ? "Ayırt edici kökler" : "Distinctive roots"}
        </span>
      </div>

      <div className="flex flex-col items-center">
        <svg viewBox={`0 0 ${size} ${size}`} className="h-52 w-52 overflow-visible">
          {/* Concentric rings */}
          {[0.33, 0.66, 1.0].map((scale) => (
            <circle
              key={scale}
              cx={cx}
              cy={cy}
              r={maxR * scale}
              fill="none"
              stroke="rgba(255,255,255,0.08)"
              strokeDasharray={scale < 1 ? "2 3" : undefined}
            />
          ))}

          {/* Spokes */}
          {points.map((p) => (
            <line
              key={`spoke-${p.root}`}
              x1={cx}
              y1={cy}
              x2={p.ox}
              y2={p.oy}
              stroke="rgba(255,255,255,0.1)"
            />
          ))}

          {/* DNA Polygon */}
          <polygon
            points={polygonPts}
            fill={`${accent}28`}
            stroke={accent}
            strokeWidth={1.6}
          />

          {/* Vertices & Interactive Root Labels */}
          {points.map((p) => (
            <g
              key={p.root}
              onClick={() => onSelectRoot(p.root)}
              className="cursor-pointer group"
            >
              <circle
                cx={p.x}
                cy={p.y}
                r={3.5}
                fill={accent}
                stroke="#040711"
                strokeWidth={1}
              />
              <text
                x={p.lx}
                y={p.ly}
                textAnchor="middle"
                dominantBaseline="middle"
                className="font-arabic fill-slate-100 text-[13px] font-bold transition group-hover:fill-teal-300"
              >
                {p.root}
              </text>
              <title>{`${p.root}: ${p.count} (${locale === "tr" ? "Kuran geneli" : "Total"}: ${p.total})`}</title>
            </g>
          ))}
        </svg>

        {/* Clickable root chips below */}
        <div className="mt-1 flex flex-wrap justify-center gap-1.5">
          {dna.map(([root, count]) => (
            <button
              key={root}
              type="button"
              onClick={() => onSelectRoot(root)}
              className="inline-flex items-center gap-1 rounded-lg border border-teal-400/25 bg-teal-400/10 px-2 py-0.5 text-[11px] text-teal-200 transition hover:border-teal-300 hover:bg-teal-400/20"
            >
              <span className="font-arabic text-xs">{root}</span>
              <span className="font-mono text-[10px] text-teal-300/80">×{count}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
