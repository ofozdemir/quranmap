"use client";

import React, { useMemo } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  GitBranch,
  User,
} from "lucide-react";
import type {
  GraphNode,
  HadithNarratorsData,
  IsnadChain,
  Locale,
} from "@/types/firmament";
import {
  NARRATOR_GENERATION_COLORS,
  getNarratorReliabilityGrade,
  getNodeColorHex,
} from "@/lib/hadith";
import { TEXTS } from "@/lib/i18n";

interface NarratorInspectorProps {
  node: GraphNode;
  nodesById: Map<string, GraphNode>;
  chains: IsnadChain[];
  hadithNarrators: HadithNarratorsData | null;
  locale: Locale;
  onSelectNode: (id: string) => void;
}

interface HadithRow {
  hadith: GraphNode;
  chains: IsnadChain[];
}

export default function NarratorInspector({
  node,
  nodesById,
  chains,
  hadithNarrators,
  locale,
  onSelectNode,
}: NarratorInspectorProps) {
  const t = TEXTS[locale];
  const ref = node.narratorRef;
  const generation = ref?.generation ?? "other";
  const genColor = NARRATOR_GENERATION_COLORS[generation];
  const bioEntry = hadithNarrators?.narrators[node.id] ?? null;
  const reliability =
    locale === "tr"
      ? bioEntry?.reliabilityTr ??
        bioEntry?.reliability ??
        ref?.reliabilityTr ??
        ref?.reliability ??
        ""
      : bioEntry?.reliability ?? ref?.reliability ?? "";
  const reliabilityGrade = getNarratorReliabilityGrade(
    {
      reliability: bioEntry?.reliability ?? ref?.reliability,
      reliabilityTr: bioEntry?.reliabilityTr ?? ref?.reliabilityTr,
    },
    locale
  );
  const bio =
    locale === "tr"
      ? bioEntry?.bioTr ?? node.descTr ?? ""
      : bioEntry?.bioEn ?? node.descEn ?? "";
  const deathAh = bioEntry?.deathAh ?? ref?.deathAh;

  const rows = useMemo(() => {
    const byHadith = new Map<string, HadithRow>();
    for (const c of chains) {
      if (!c.narratorIds.includes(node.id)) continue;
      const target = nodesById.get(c.hadithId);
      if (!target || target.type !== "hadith") continue;
      const existing = byHadith.get(target.id);
      if (existing) existing.chains.push(c);
      else byHadith.set(target.id, { hadith: target, chains: [c] });
    }
    // Stable reading order: canonical hadith number.
    return [...byHadith.values()].sort(
      (a, b) => (a.hadith.hadithRef?.hadithNo ?? 0) - (b.hadith.hadithRef?.hadithNo ?? 0)
    );
  }, [node.id, nodesById, chains]);

  return (
    <div className="space-y-4">
      {/* Identity + generation */}
      <div className="rounded-2xl border border-violet-300/20 bg-gradient-to-b from-violet-400/[0.08] to-white/[0.02] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-violet-200/80">
            <User className="h-3.5 w-3.5" />
            {t.narratorTypeTitle}
          </span>
          <div className="flex flex-wrap items-center justify-end gap-1.5">
            <span
              className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
              style={{ backgroundColor: `${genColor}1f`, color: genColor }}
            >
              {t.generations[generation]}
            </span>
            {reliabilityGrade && (
              <span className="rounded-full border border-emerald-300/35 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-semibold text-emerald-200">
                {reliabilityGrade}
              </span>
            )}
          </div>
        </div>
        <div
          className="font-arabic mt-2 text-right text-xl leading-relaxed text-violet-50"
          dir="rtl"
        >
          {node.nameAr}
        </div>
        <div className="mt-2 grid grid-cols-1 gap-1.5 text-[11px]">
          <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
            <span className="text-slate-400">{t.narratorGenerationTitle}: </span>
            <span style={{ color: genColor }}>{t.generations[generation]}</span>
          </div>
          <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
            <div>
              <span className="text-slate-400">{t.narratorReliabilityTitle}: </span>
              <span className="font-semibold text-emerald-200">
                {reliabilityGrade}
              </span>
            </div>
            {reliability && reliability !== reliabilityGrade && (
              <div className="mt-0.5 text-[10px] leading-relaxed text-slate-400">
                {reliability}
              </div>
            )}
          </div>
          {deathAh && (
            <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5">
              <span className="text-slate-400">{t.narratorDeathLabel}: </span>
              <span className="text-slate-100">{deathAh}</span>
            </div>
          )}
        </div>
      </div>

      {/* Biography */}
      {bio && (
        <p className="text-[12px] leading-relaxed text-slate-300">{bio}</p>
      )}

      {/* Narrations featuring this narrator */}
      <div className="space-y-2 border-t border-white/10 pt-3">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
          <GitBranch className="h-3.5 w-3.5 text-violet-300" />
          <span>{t.narratorNarrationsTitle}</span>
          <span className="rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
            {rows.length}
          </span>
        </div>
        {rows.length === 0 ? (
          <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-slate-400">
            {t.narratorNoNarrations}
          </div>
        ) : (
          <div className="space-y-1.5">
            {rows.map(({ hadith, chains: rowChains }) => {
              const hRef = hadith.hadithRef;
              const incomplete = rowChains.some((c) => !c.complete);
              return (
                <button
                  key={hadith.id}
                  type="button"
                  onClick={() => onSelectNode(hadith.id)}
                  className="group w-full rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2 text-left transition hover:border-emerald-300/40 hover:bg-emerald-400/10"
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-2">
                      <span
                        className="h-2 w-2 shrink-0 rounded-full"
                        style={{ backgroundColor: getNodeColorHex(hadith) }}
                      />
                      <span className="truncate text-[12px] font-semibold text-slate-100 group-hover:text-emerald-100">
                        {locale === "tr" ? hadith.nameTr : hadith.nameEn}
                      </span>
                    </div>
                    {incomplete ? (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-300/40 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-semibold text-amber-200">
                        <AlertTriangle className="h-2.5 w-2.5" />
                        {t.isnadMuallaqBadge}
                      </span>
                    ) : (
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-200">
                        <CheckCircle2 className="h-2.5 w-2.5" />
                        {t.isnadCompleteBadge}
                      </span>
                    )}
                  </div>
                  {hRef && (
                    <div className="mt-0.5 pl-4 text-[10px] text-slate-400">
                      {locale === "tr" ? hRef.bookNameTr : hRef.bookNameEn} ·{" "}
                      {t.hadithNumberLabel} {hRef.inBookNo}
                    </div>
                  )}
                  <div className="mt-0.5 line-clamp-2 pl-4 text-[10px] leading-relaxed text-slate-500">
                    {locale === "tr"
                      ? hadith.descTr ?? hRef?.summaryTr ?? ""
                      : hadith.descEn ?? hRef?.summaryEn ?? ""}
                  </div>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
