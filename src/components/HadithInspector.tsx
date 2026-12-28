"use client";

import React, { useMemo } from "react";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  GitBranch,
  Loader2,
  RefreshCw,
  Sparkles,
} from "lucide-react";
import type {
  GraphEdge,
  GraphNode,
  HadithBookChunk,
  HadithNarratorsData,
  IsnadChain,
  Locale,
  VersesMap,
} from "@/types/firmament";
import {
  AUTHENTICITY_COLORS,
  EDGE_KIND_COLORS,
  NARRATOR_GENERATION_COLORS,
  getNodeColorHex,
} from "@/lib/hadith";
import { TEXTS } from "@/lib/i18n";
import VerificationBadge from "./VerificationBadge";
import NodeMarker, { markerShapeForNodeType } from "./NodeMarker";
import SuggestCorrectionButton from "./SuggestCorrectionButton";

interface HadithInspectorProps {
  node: GraphNode;
  nodesById: Map<string, GraphNode>;
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>;
  chains: IsnadChain[];
  verses: VersesMap | null;
  /** Text chunk for the inspected hadith's book, fetched lazily on demand. */
  hadithTexts: HadithBookChunk | null;
  textsLoading: boolean;
  textsError: string | null;
  hadithNarrators?: HadithNarratorsData | null;
  onRetryTexts: () => void;
  locale: Locale;
  onSelectNode: (id: string) => void;
}

interface LinkedGroup {
  neighbor: GraphNode;
  edge: GraphEdge;
}

function ProphetHeader({ label, caption }: { label: string; caption: string }) {
  return (
    <div className="relative rounded-xl border border-amber-300/35 bg-gradient-to-r from-amber-400/15 to-amber-300/5 px-3 py-2.5">
      <span className="absolute -left-[1.42rem] top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border border-amber-200 bg-amber-300 shadow-[0_0_10px_rgba(252,211,77,0.65)]" />
      <div className="flex items-center gap-2">
        <Sparkles className="h-3.5 w-3.5 shrink-0 text-amber-300" />
        <div className="min-w-0">
          <div className="text-[12px] font-semibold text-amber-100">{label}</div>
          <div className="text-[10px] text-amber-200/60">{caption}</div>
        </div>
      </div>
    </div>
  );
}

function IsnadTimeline({
  chains,
  nodesById,
  hadithNarrators,
  locale,
  onSelectNode,
}: {
  chains: IsnadChain[];
  nodesById: Map<string, GraphNode>;
  hadithNarrators: HadithNarratorsData | null;
  locale: Locale;
  onSelectNode: (id: string) => void;
}) {
  const t = TEXTS[locale];

  return (
    <div className="space-y-3">
      {chains.map((chain) => {
        const gapIdx = chain.complete
          ? -1
          : chain.narratorIds.indexOf(chain.gapAfterNarratorId ?? "");
        return (
          <div key={chain.id} className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                <GitBranch className="h-3.5 w-3.5 text-violet-300" />
                <span>{t.isnadChainTitle}</span>
              </div>
              <span
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                  chain.complete
                    ? "border-emerald-300/35 bg-emerald-400/10 text-emerald-200"
                    : "border-amber-300/45 bg-amber-400/15 text-amber-200"
                }`}
                title={
                  chain.complete ? undefined : t.muallaqBadgeHint
                }
              >
                {chain.complete ? (
                  <CheckCircle2 className="h-3 w-3" />
                ) : (
                  <AlertTriangle className="h-3 w-3" />
                )}
                {chain.complete ? t.isnadCompleteBadge : t.isnadMuallaqBadge}
              </span>
            </div>

            <div className="relative space-y-2 pl-5">
              <span className="absolute bottom-2 left-[7px] top-2 w-px bg-gradient-to-b from-amber-300/50 via-violet-300/35 to-emerald-300/40" />

              <ProphetHeader label={t.prophetLabel} caption={t.isnadFromProphet} />

              {chain.narratorIds.map((nid, idx) => {
                const n = nodesById.get(nid);
                if (!n) return null;
                const ref = n.narratorRef;
                const bio = hadithNarrators?.narrators[nid];
                const generation = ref?.generation ?? "other";
                const genColor = NARRATOR_GENERATION_COLORS[generation];
                const reliability =
                  locale === "tr"
                    ? bio?.reliabilityTr ??
                      bio?.reliability ??
                      ref?.reliabilityTr ??
                      ref?.reliability ??
                      ""
                    : bio?.reliability ?? ref?.reliability ?? "";
                const deathAh = bio?.deathAh ?? ref?.deathAh;
                return (
                  <React.Fragment key={`${chain.id}-${nid}-${idx}`}>
                    <button
                      type="button"
                      onClick={() => onSelectNode(nid)}
                      className="group relative block w-full rounded-xl border border-white/10 bg-white/[0.035] px-3 py-2 text-left transition hover:border-violet-300/45 hover:bg-violet-400/10"
                    >
                      <span
                        className="absolute -left-[1.42rem] top-1/2 h-2.5 w-2.5 -translate-y-1/2 rounded-full border-2 border-slate-950"
                        style={{
                          backgroundColor: genColor,
                          boxShadow: `0 0 8px ${genColor}66`,
                        }}
                      />
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="truncate text-[12px] font-semibold text-slate-100 group-hover:text-violet-100">
                            {locale === "tr" ? n.nameTr : n.nameEn}
                          </div>
                          <div
                            className="font-arabic mt-0.5 truncate text-[12px] leading-relaxed text-slate-400"
                            dir="rtl"
                          >
                            {n.nameAr}
                          </div>
                        </div>
                        <span
                          className="shrink-0 rounded-full px-1.5 py-0.5 text-[9px] font-semibold"
                          style={{
                            backgroundColor: `${genColor}1f`,
                            color: genColor,
                          }}
                        >
                          {t.generations[generation]}
                        </span>
                      </div>
                      {(reliability || deathAh) && (
                        <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-400">
                          {reliability && (
                            <span className="text-slate-300">{reliability}</span>
                          )}
                          {deathAh && (
                            <span className="text-slate-500">
                              • {t.narratorDeathLabel}: {deathAh}
                            </span>
                          )}
                        </div>
                      )}
                    </button>

                    {!chain.complete && idx === gapIdx && (
                      <div className="relative rounded-xl border border-dashed border-amber-300/55 bg-amber-400/[0.08] px-3 py-2.5">
                        <span className="absolute -left-[1.42rem] top-1/2 flex h-3.5 w-3.5 -translate-y-1/2 items-center justify-center rounded-full border border-amber-200/70 bg-amber-400/25">
                          <span className="h-1 w-1 rounded-full bg-amber-200" />
                        </span>
                        <div className="flex items-start gap-2">
                          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
                          <div className="min-w-0">
                            <div className="text-[11px] font-semibold text-amber-100">
                              {t.isnadGapTitle}
                            </div>
                            <div className="mt-0.5 text-[10px] leading-relaxed text-amber-100/70">
                              {t.isnadGapDesc}
                            </div>
                            <div className="mt-1 inline-flex rounded-md border border-amber-300/30 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-medium text-amber-200/90">
                              {t.isnadGapShort}
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </React.Fragment>
                );
              })}
            </div>

            {(chain.noteTr || chain.noteEn) && (
              <div
                className={`rounded-lg border px-2.5 py-2 text-[10px] leading-relaxed ${
                  chain.complete
                    ? "border-white/10 bg-white/[0.025] text-slate-400"
                    : "border-amber-300/25 bg-amber-400/[0.06] text-amber-100/75"
                }`}
              >
                <span className="font-semibold text-slate-300">
                  {t.chainNoteLabel}:{" "}
                </span>
                {locale === "tr" ? chain.noteTr : chain.noteEn}
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}

export default function HadithInspector({
  node,
  nodesById,
  adjacency,
  chains,
  verses,
  hadithTexts,
  textsLoading,
  textsError,
  hadithNarrators = null,
  onRetryTexts,
  locale,
  onSelectNode,
}: HadithInspectorProps) {
  const t = TEXTS[locale];
  const ref = node.hadithRef;

  const { asbab, explains, confirms, related } = useMemo(() => {
    const asb: LinkedGroup[] = [];
    const exp: LinkedGroup[] = [];
    const con: LinkedGroup[] = [];
    const rel: LinkedGroup[] = [];
    for (const { neighbor, edge } of adjacency.get(node.id) ?? []) {
      const target = nodesById.get(neighbor);
      if (!target || edge.l !== "hadith") continue;
      if (edge.s !== node.id) continue;
      if (edge.kind === "asbab_nuzul") asb.push({ neighbor: target, edge });
      else if (edge.kind === "explains") exp.push({ neighbor: target, edge });
      else if (edge.kind === "confirms") con.push({ neighbor: target, edge });
      else if (edge.kind === "related_concept") rel.push({ neighbor: target, edge });
    }
    return { asbab: asb, explains: exp, confirms: con, related: rel };
  }, [node.id, adjacency, nodesById]);

  if (!ref) return null;

  const myChains = chains.filter((c) => ref.chainIds.includes(c.id));
  const isMuallaq = ref.authenticity === "muallak";
  const authColor = AUTHENTICITY_COLORS[ref.authenticity];
  const textEntry = hadithTexts?.texts[node.id] ?? null;
  const activeTranslation = textEntry
    ? locale === "tr"
      ? textEntry.turkishText
      : textEntry.englishText
    : "";
  const translationLabel = textEntry
    ? locale === "tr"
      ? textEntry.translationTr ?? t.hadithTranslatorTr
      : textEntry.translationEn ?? t.hadithTranslatorEn
    : locale === "tr"
      ? t.hadithTranslatorTr
      : t.hadithTranslatorEn;

  const renderLinkedGroup = (
    title: string,
    color: string,
    items: LinkedGroup[]
  ) => {
    if (items.length === 0) return null;
    return (
      <div className="space-y-1.5">
        <div className="flex items-center gap-2 text-[11px] font-semibold">
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: color }}
          />
          <span style={{ color }}>{title}</span>
          <span className="rounded-full bg-white/10 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
            {items.length}
          </span>
        </div>
        <div className="space-y-1">
          {items.map(({ neighbor, edge }) => {
            const v = neighbor.key ? verses?.[neighbor.key] : null;
            const preview = v ? (locale === "tr" ? v.tr : v.en) : null;
            return (
              <button
                key={`${edge.kind}-${neighbor.id}`}
                type="button"
                onClick={() => onSelectNode(neighbor.id)}
                className="group w-full rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2 text-left transition hover:border-white/25 hover:bg-white/[0.08]"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex min-w-0 items-center gap-2">
                    <NodeMarker
                      shape={markerShapeForNodeType(neighbor.type)}
                      color={getNodeColorHex(neighbor)}
                    />
                    <span className="truncate text-[12px] font-medium text-slate-100">
                      {locale === "tr" ? neighbor.nameTr : neighbor.nameEn}
                    </span>
                  </span>
                  <span
                    className="shrink-0 rounded-md px-1.5 py-0.5 text-[9px] font-semibold"
                    style={{
                      backgroundColor: `${color}1f`,
                      color,
                    }}
                  >
                    {t.edgeKinds[edge.kind ?? "explains"]}
                  </span>
                </div>
                {preview && (
                  <p className="mt-1 line-clamp-2 pl-4 text-[10px] leading-relaxed text-slate-400">
                    {preview}
                  </p>
                )}
                <p className="mt-1 pl-4 text-[10px] leading-relaxed text-slate-500">
                  {locale === "tr" ? edge.tr : edge.en}
                </p>
                {edge.verificationStatus && (
                  <div className="mt-1.5 pl-4">
                    <VerificationBadge
                      status={edge.verificationStatus}
                      locale={locale}
                    />
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>
    );
  };

  return (
    <div className="space-y-4">
      {/* Source reference + authenticity badge */}
      <div className="rounded-2xl border border-white/10 bg-gradient-to-b from-white/[0.05] to-white/[0.02] p-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            <BookOpen className="h-3.5 w-3.5 text-amber-300" />
            <span>{t.sourceReferenceLabel}</span>
          </div>
          <span
            className="inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider"
            style={{
              borderColor: `${authColor}66`,
              backgroundColor: `${authColor}1c`,
              color: authColor,
            }}
            title={isMuallaq ? t.muallaqBadgeHint : undefined}
          >
            <span
              className="h-1.5 w-1.5 rounded-full"
              style={{ backgroundColor: authColor }}
            />
            {t.authenticity[ref.authenticity]}
          </span>
        </div>
        <div className="mt-2 text-[12px] font-semibold text-slate-100">
          Sahih al-Bukhari · {t.hadithBookLabel} {ref.bookNo} · {t.hadithNumberLabel}{" "}
          {ref.inBookNo}
        </div>
        <div className="mt-0.5 text-[11px] text-slate-400">
          {locale === "tr" ? ref.bookNameTr : ref.bookNameEn} — {ref.reference}
        </div>
        {isMuallaq && (
          <div className="mt-2 flex items-start gap-1.5 rounded-lg border border-amber-300/25 bg-amber-400/[0.07] px-2.5 py-1.5 text-[10px] leading-relaxed text-amber-100/80">
            <AlertTriangle className="mt-0.5 h-3 w-3 shrink-0 text-amber-300" />
            <span>{t.muallaqBadgeHint}.</span>
          </div>
        )}
        <div className="mt-2.5 flex justify-end">
          <SuggestCorrectionButton node={node} locale={locale} />
        </div>
      </div>

      {/* Hadith text (lazy-loaded chunk) */}
      <div className="space-y-3">
        {textsError && !textEntry ? (
          <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-rose-200">
            <div className="text-[11px] font-medium">{t.hadithLoadError}</div>
            <button
              type="button"
              onClick={onRetryTexts}
              className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-rose-300/40 bg-rose-400/10 px-2.5 py-1 text-[11px] font-medium text-rose-100 transition hover:bg-rose-400/20"
            >
              <RefreshCw className="h-3 w-3" />
              {t.retry}
            </button>
          </div>
        ) : !textEntry ? (
          <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] p-3 text-[11px] text-slate-400">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-amber-300" />
            <span>{t.hadithLoading}</span>
          </div>
        ) : (
          <>
            <div>
              <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-300/80">
                {t.hadithMatnLabel} · {locale === "tr" ? "Arapça metin" : "Arabic text"}
              </div>
              <div
                dir="rtl"
                lang="ar"
                className="font-arabic rounded-2xl border border-emerald-300/20 bg-gradient-to-b from-emerald-400/[0.07] to-slate-900/60 p-4 text-right text-[22px] leading-[2.15] text-emerald-50"
              >
                {textEntry.arabicText}
              </div>
            </div>

            <div className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.03] p-3">
              <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300/80">
                {translationLabel}
              </div>
              {activeTranslation ? (
                <p
                  lang={locale === "tr" ? "tr" : "en"}
                  className="text-[13px] leading-relaxed text-slate-100"
                >
                  {activeTranslation}
                </p>
              ) : (
                <p className="text-[12px] italic leading-relaxed text-slate-400">
                  {t.hadithTranslationMissing}
                </p>
              )}
            </div>
          </>
        )}
      </div>

      {/* Linked verses grouped as Asbab al-Nuzul → Explains → Confirms */}
      {(asbab.length > 0 || explains.length > 0 || confirms.length > 0) && (
        <div className="space-y-3 border-t border-white/10 pt-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            <Sparkles className="h-3.5 w-3.5 text-amber-300" />
            <span>{t.linkedVersesTitle}</span>
          </div>
          {renderLinkedGroup(
            t.asbabNuzulTitle,
            EDGE_KIND_COLORS.asbab_nuzul,
            asbab
          )}
          {renderLinkedGroup(t.explainsTitle, EDGE_KIND_COLORS.explains, explains)}
          {renderLinkedGroup(t.confirmsTitle, EDGE_KIND_COLORS.confirms, confirms)}
        </div>
      )}

      {/* Related ontology nodes */}
      {related.length > 0 && (
        <div className="space-y-2 border-t border-white/10 pt-3">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-300">
            {t.relatedOntologyTitle}
          </div>
          <div className="space-y-1">
            {related.map(({ neighbor, edge }) => (
              <button
                key={`rel-${neighbor.id}`}
                type="button"
                onClick={() => onSelectNode(neighbor.id)}
                className="flex w-full items-start justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2 text-left transition hover:border-white/25 hover:bg-white/[0.08]"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <NodeMarker
                      shape={markerShapeForNodeType(neighbor.type)}
                      color={getNodeColorHex(neighbor)}
                    />
                    <span className="truncate text-[12px] font-medium text-slate-100">
                      {locale === "tr" ? neighbor.nameTr : neighbor.nameEn}
                    </span>
                    <span className="shrink-0 rounded bg-white/5 px-1.5 py-0.5 text-[9px] text-slate-400">
                      {t.nodeTypes[neighbor.type]}
                    </span>
                  </div>
                  <p className="mt-1 pl-4 text-[10px] leading-relaxed text-slate-400">
                    {locale === "tr" ? edge.tr : edge.en}
                  </p>
                </div>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Isnad chain timeline */}
      {myChains.length > 0 && (
        <div className="border-t border-white/10 pt-3">
          <IsnadTimeline
            chains={myChains}
            nodesById={nodesById}
            hadithNarrators={hadithNarrators}
            locale={locale}
            onSelectNode={onSelectNode}
          />
        </div>
      )}

      <div className="border-t border-white/10 pt-2.5 text-[10px] leading-relaxed text-slate-500">
        {t.hadithSourceLabel}: Sahih al-Bukhari — Fawaz Ahmed Hadith API (Unlicense,{" "}
        <span className="font-mono">df57907</span>)
      </div>
    </div>
  );
}
