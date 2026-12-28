"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  ChevronRight,
  Crosshair,
  GitCompare,
  Link2,
  Sparkles,
  X,
} from "lucide-react";
import type {
  GraphEdge,
  GraphNode,
  HadithBookChunk,
  HadithNarratorsData,
  IsnadChain,
  Locale,
  ProvenanceLayer,
  SurahMeta,
  VersesMap,
} from "@/types/firmament";
import { EDGE_KIND_PRIORITY, getEdgeColor, getNodeColorHex } from "@/lib/hadith";
import { LAYER_COLORS, TEXTS } from "@/lib/i18n";
import SurahDnaChart from "./SurahDnaChart";
import HadithInspector from "./HadithInspector";
import NarratorInspector from "./NarratorInspector";
import SuggestCorrectionButton from "./SuggestCorrectionButton";
import VerificationBadge from "./VerificationBadge";
import NodeMarker, { markerShapeForNodeType } from "./NodeMarker";

interface InspectorPanelProps {
  node: GraphNode;
  nodesById: Map<string, GraphNode>;
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>;
  chains: IsnadChain[];
  verses: VersesMap | null;
  surahs: SurahMeta[];
  rootAyahs: Record<string, string[]>;
  allRoots?: Record<string, [number, number, number]>;
  activeLayers: Set<ProvenanceLayer>;
  hadithTexts: HadithBookChunk | null;
  hadithTextsLoading: boolean;
  hadithTextsError: string | null;
  hadithNarrators: HadithNarratorsData | null;
  onRetryHadithTexts: () => void;
  locale: Locale;
  canGoBack: boolean;
  canGoForward: boolean;
  prevNode: GraphNode | null;
  onGoBack: () => void;
  onGoForward: () => void;
  onSelectNode: (id: string) => void;
  onExploreRoot: (rootAr: string) => void;
  onFocusNode: (id: string) => void;
  onConnectFrom: (id: string) => void;
  onCopyLink: () => void;
  onClose: () => void;
}

const LAYER_ORDER: ProvenanceLayer[] = [
  "hadith",
  "narrative",
  "thematic",
  "linguistic",
  "crossref",
  "structural",
];

export default function InspectorPanel({
  node,
  nodesById,
  adjacency,
  chains,
  verses,
  surahs,
  rootAyahs,
  allRoots,
  activeLayers,
  hadithTexts,
  hadithTextsLoading,
  hadithTextsError,
  hadithNarrators,
  onRetryHadithTexts,
  locale,
  canGoBack,
  canGoForward,
  prevNode,
  onGoBack,
  onGoForward,
  onSelectNode,
  onExploreRoot,
  onFocusNode,
  onConnectFrom,
  onCopyLink,
  onClose,
}: InspectorPanelProps) {
  const t = TEXTS[locale];
  const [showAllRootOcc, setShowAllRootOcc] = useState(false);
  const scrollContainerRef = useRef<HTMLDivElement>(null);

  // Reset scroll to top whenever the inspected node changes (links, search,
  // Connect, Book Explorer, Back/Forward, or switching Ayah/Hadith/Narrator).
  useEffect(() => {
    scrollContainerRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [node.id]);

  const verse = node.type === "ayah" && node.key && verses ? verses[node.key] : null;
  const surahMeta =
    node.surah && surahs[node.surah - 1] ? surahs[node.surah - 1] : null;

  const badgeColor = getNodeColorHex(node);

  const groupedConnections = useMemo(() => {
    const groups: Record<
      ProvenanceLayer,
      { neighbor: GraphNode; edge: GraphEdge }[]
    > = {
      hadith: [],
      narrative: [],
      thematic: [],
      linguistic: [],
      crossref: [],
      structural: [],
    };
    const list = adjacency.get(node.id) || [];
    for (const item of list) {
      if (!activeLayers.has(item.edge.l)) continue;
      const target = nodesById.get(item.neighbor);
      if (!target) continue;
      groups[item.edge.l].push({ neighbor: target, edge: item.edge });
    }
    // Hadith ordering when attached to an ayah/entity:
    // asbab_nuzul → explains → confirms → related_concept → transmitted_to.
    groups.hadith.sort((a, b) => {
      const pa = a.edge.kind ? EDGE_KIND_PRIORITY[a.edge.kind] ?? 9 : 9;
      const pb = b.edge.kind ? EDGE_KIND_PRIORITY[b.edge.kind] ?? 9 : 9;
      if (pa !== pb) return pa - pb;
      const wa = a.edge.w ?? 1;
      const wb = b.edge.w ?? 1;
      if (wa !== wb) return wa - wb;
      return a.neighbor.id.localeCompare(b.neighbor.id);
    });
    return groups;
  }, [node.id, adjacency, activeLayers, nodesById]);

  const ayahAsbab = useMemo(() => {
    if (node.type !== "ayah") return [];
    return groupedConnections.hadith.filter(
      ({ neighbor, edge }) =>
        neighbor.type === "hadith" && edge.kind === "asbab_nuzul"
    );
  }, [node.type, groupedConnections]);

  const totalConnections = LAYER_ORDER.reduce(
    (sum, l) => sum + groupedConnections[l].length,
    0
  );

  const fullRootList = node.type === "root" ? rootAyahs[node.id] || [] : [];

  return (
    <div className="flex max-h-[calc(100vh-7.5rem)] w-80 flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/90 shadow-2xl backdrop-blur-xl sm:w-[26rem]">
      {/* Navigation History Bar */}
      {(canGoBack || canGoForward) && (
        <div className="flex items-center justify-between gap-2 border-b border-white/10 bg-white/[0.03] px-3 py-1.5 text-[11px]">
          <button
            type="button"
            disabled={!canGoBack}
            onClick={onGoBack}
            className="flex min-w-0 items-center gap-1.5 rounded-lg px-2 py-1 font-medium text-slate-200 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
            title={locale === "tr" ? "Geri Dön (Alt + ←)" : "Back (Alt + ←)"}
          >
            <ArrowLeft className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span className="truncate">
              {prevNode
                ? `${locale === "tr" ? "Geri" : "Back"}: ${
                    locale === "tr" ? prevNode.nameTr : prevNode.nameEn
                  }`
                : locale === "tr"
                  ? "Geri"
                  : "Back"}
            </span>
          </button>

          <button
            type="button"
            disabled={!canGoForward}
            onClick={onGoForward}
            className="flex shrink-0 items-center gap-1 rounded-lg px-2 py-1 text-slate-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-30"
            title={locale === "tr" ? "İleri (Alt + →)" : "Forward (Alt + →)"}
          >
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>
      )}

      {/* Header */}
      <div className="flex items-start justify-between gap-3 border-b border-white/10 px-4 py-3.5">
        <div className="min-w-0">
          <div className="mb-1 flex flex-wrap items-center gap-1.5">
            <span
              className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wider"
              style={{
                backgroundColor: `${badgeColor}22`,
                color: badgeColor,
              }}
            >
              <NodeMarker
                shape={markerShapeForNodeType(node.type)}
                color={badgeColor}
                className="h-2.5 w-2.5"
              />
              {t.nodeTypes[node.type]}
            </span>

            {node.rev && (
              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">
                {node.rev === "meccan" ? t.meccan : t.medinan}
              </span>
            )}

            {node.nuzul && (
              <span className="rounded-full border border-white/10 bg-white/5 px-2 py-0.5 text-[10px] text-slate-300">
                {t.nuzulOrder}: #{node.nuzul}
              </span>
            )}
          </div>

          <h2 className="text-base font-bold text-slate-50">
            {locale === "tr" ? node.nameTr : node.nameEn}
          </h2>
          {node.nameAr && (
            <div className="font-arabic mt-0.5 text-base text-amber-200/90" dir="rtl">
              {node.nameAr}
            </div>
          )}
        </div>

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={onCopyLink}
            title={t.copyLink}
            aria-label={t.copyLink}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-amber-200"
          >
            <Link2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Close inspector"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Action bar */}
      <div className="flex items-center gap-2 border-b border-white/10 bg-white/[0.02] px-4 py-2">
        <button
          type="button"
          onClick={() => onFocusNode(node.id)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-white/10"
        >
          <Crosshair className="h-3.5 w-3.5 text-amber-300" />
          <span>{t.focusCamera}</span>
        </button>
        <button
          type="button"
          onClick={() => onConnectFrom(node.id)}
          className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-cyan-400/35 bg-cyan-400/10 px-2.5 py-1.5 text-xs font-medium text-cyan-200 transition hover:bg-cyan-400/20"
        >
          <GitCompare className="h-3.5 w-3.5" />
          <span>{t.connectFromHere}</span>
        </button>
      </div>

      {/* Scrollable Body */}
      <div
        ref={scrollContainerRef}
        className="space-y-4 overflow-y-auto p-4 text-xs"
      >
        {/* Description for Ontology/Surah/Root nodes (hadith & narrator views render their own) */}
        {node.type !== "hadith" && node.type !== "narrator" && (node.descTr || node.descEn) && (
          <p className="leading-relaxed text-slate-300">
            {locale === "tr" ? node.descTr : node.descEn}
          </p>
        )}

        {/* Phase 9 — Hadith / Narrator dedicated views */}
        {node.type === "hadith" && (
          <HadithInspector
            node={node}
            nodesById={nodesById}
            adjacency={adjacency}
            chains={chains}
            verses={verses}
            hadithTexts={hadithTexts}
            textsLoading={hadithTextsLoading}
            textsError={hadithTextsError}
            hadithNarrators={hadithNarrators}
            onRetryTexts={onRetryHadithTexts}
            locale={locale}
            onSelectNode={onSelectNode}
          />
        )}
        {node.type === "narrator" && (
          <NarratorInspector
            node={node}
            nodesById={nodesById}
            chains={chains}
            hadithNarrators={hadithNarrators}
            locale={locale}
            onSelectNode={onSelectNode}
          />
        )}

        {/* Surah Radial DNA Fingerprint */}
        {node.type === "surah" && surahMeta?.dna && (
          <SurahDnaChart
            dna={surahMeta.dna}
            rev={surahMeta.rev}
            locale={locale}
            onSelectRoot={(r) => {
              const rId = `r:${r}`;
              if (nodesById.has(rId)) onSelectNode(rId);
              onExploreRoot(r);
            }}
          />
        )}

        {/* Root Meccan/Medinan Distribution + 3D Constellation Button */}
        {node.type === "root" && allRoots?.[node.nameAr] && (
          <div className="space-y-2 rounded-xl border border-teal-400/20 bg-teal-950/20 p-3">
            {(() => {
              const [tot, mec, med] = allRoots[node.nameAr];
              const mecPct = tot > 0 ? Math.round((mec / tot) * 100) : 0;
              const medPct = 100 - mecPct;
              return (
                <>
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-amber-200">
                      {t.meccan}: {mec} ({mecPct}%)
                    </span>
                    <span className="text-cyan-200">
                      {t.medinan}: {med} ({medPct}%)
                    </span>
                  </div>
                  <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-800">
                    <div
                      className="h-full bg-[#f0c15a]"
                      style={{ width: `${mecPct}%` }}
                    />
                    <div
                      className="h-full bg-[#5bc0f8]"
                      style={{ width: `${medPct}%` }}
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => onExploreRoot(node.nameAr)}
                    className="mt-1 flex w-full items-center justify-center gap-1.5 rounded-lg border border-teal-400/40 bg-teal-400/15 px-2.5 py-1.5 text-[11px] font-semibold text-teal-100 transition hover:bg-teal-400/25"
                  >
                    <Sparkles className="h-3.5 w-3.5" />
                    <span>
                      {locale === "tr"
                        ? `3D'de Tüm ${tot} Ayeti Parlat`
                        : `Illuminate All ${tot} Verses in 3D`}
                    </span>
                  </button>
                </>
              );
            })()}
          </div>
        )}

        {/* Ayah Full Content */}
        {node.type === "ayah" && (
          <div className="space-y-3">
            {surahMeta && (
              <button
                type="button"
                onClick={() => onSelectNode(`s:${surahMeta.number}`)}
                className="flex w-full items-center justify-between rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-left transition hover:border-amber-300/40"
              >
                <div className="flex items-center gap-2">
                  <BookOpen className="h-3.5 w-3.5 text-amber-300" />
                  <span className="font-medium text-slate-200">
                    {surahMeta.number}. {locale === "tr" ? surahMeta.nameTr : surahMeta.nameEn}
                  </span>
                </div>
                {verse && (
                  <span className="font-mono text-[10px] text-slate-400">
                    {t.juz} {verse.j} • {t.page} {verse.p}
                  </span>
                )}
              </button>
            )}

            {verse ? (
              <>
                <div
                  dir="rtl"
                  className="font-arabic rounded-2xl border border-amber-300/20 bg-gradient-to-b from-amber-500/[0.07] to-slate-900/60 p-4 text-right text-xl leading-[2.1] text-amber-50"
                >
                  {verse.ar}
                </div>

                <div className="space-y-2 rounded-xl border border-white/10 bg-white/[0.03] p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-amber-300/80">
                    {t.diyanetLabel}
                  </div>
                  <p className="text-[13px] leading-relaxed text-slate-100">
                    {verse.tr}
                  </p>
                </div>

                <div className="space-y-1.5 rounded-xl border border-white/10 bg-white/[0.02] p-3">
                  <div className="text-[10px] font-semibold uppercase tracking-wider text-cyan-300/80">
                    {t.sahihLabel}
                  </div>
                  <p className="text-[12px] leading-relaxed text-slate-300">
                    {verse.en}
                  </p>
                </div>

                {verse.r.length > 0 && (
                  <div>
                    <div className="mb-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      {t.rootsInAyah}
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {verse.r.map((rootStr) => {
                        const rootNodeId = `r:${rootStr}`;
                        const exists = nodesById.has(rootNodeId);
                        const stats = allRoots?.[rootStr];
                        return (
                          <button
                            key={rootStr}
                            type="button"
                            onClick={() => {
                              if (exists) {
                                onSelectNode(rootNodeId);
                              } else {
                                onExploreRoot(rootStr);
                              }
                            }}
                            title={
                              stats
                                ? `${rootStr} • ${stats[0]} ${
                                    locale === "tr" ? "ayette geçer" : "verses"
                                  }`
                                : rootStr
                            }
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 text-sm font-medium transition ${
                              exists
                                ? "border-teal-400/45 bg-teal-400/15 text-teal-200 hover:bg-teal-400/25"
                                : "border-white/15 bg-white/5 text-slate-300 hover:border-teal-400/40 hover:bg-teal-400/10 hover:text-teal-200"
                            }`}
                          >
                            <span className="font-arabic">{rootStr}</span>
                            {stats && (
                              <span className="font-mono text-[10px] opacity-70">
                                {stats[0]}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            ) : (
              <div className="rounded-xl border border-white/10 bg-white/5 p-3 text-slate-400">
                {t.loadingVerses}
              </div>
            )}
            <div className="flex justify-end">
              <SuggestCorrectionButton node={node} locale={locale} />
            </div>
          </div>
        )}

        {/* Full Root Occurrences Drawer */}
        {node.type === "root" && fullRootList.length > 0 && (
          <div className="rounded-xl border border-teal-400/25 bg-teal-950/20 p-3">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-semibold text-teal-200">
                {t.allOccurrences} ({fullRootList.length})
              </span>
              {fullRootList.length > 18 && (
                <button
                  type="button"
                  onClick={() => setShowAllRootOcc((v) => !v)}
                  className="text-[11px] font-medium text-teal-300 hover:underline"
                >
                  {showAllRootOcc ? "−" : `+ ${fullRootList.length - 18}`}
                </button>
              )}
            </div>
            <div className="flex flex-wrap gap-1.5">
              {(showAllRootOcc ? fullRootList : fullRootList.slice(0, 18)).map(
                (ak) => (
                  <button
                    key={ak}
                    type="button"
                    onClick={() => onSelectNode(`a:${ak}`)}
                    className="rounded-md border border-teal-400/25 bg-slate-900/80 px-2 py-0.5 font-mono text-[11px] text-teal-200 hover:border-teal-300 hover:bg-teal-500/20"
                  >
                    {ak}
                  </button>
                )
              )}
            </div>
          </div>
        )}

        {/* Connections Grouped by Provenance (hadith/narrator views already list their links) */}
        {node.type !== "hadith" && node.type !== "narrator" && (
        <div className="border-t border-white/10 pt-3">
          <div className="mb-2.5 flex items-center justify-between">
            <div className="flex items-center gap-1.5 font-semibold uppercase tracking-wider text-slate-300">
              <Sparkles className="h-3.5 w-3.5 text-amber-300" />
              <span>{t.connectionsTitle}</span>
            </div>
            <span className="rounded-full bg-white/10 px-2 py-0.5 font-mono text-[10px] text-slate-300">
              {totalConnections}
            </span>
          </div>

          {totalConnections === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/[0.02] p-3 text-slate-400">
              {t.noConnections}
            </div>
          ) : (
            <div className="space-y-3">
              {LAYER_ORDER.map((layer) => {
                const allItems = groupedConnections[layer];
                const showAsbabCard =
                  layer === "hadith" &&
                  node.type === "ayah" &&
                  ayahAsbab.length > 0;
                const items = showAsbabCard
                  ? allItems.filter(({ edge }) => edge.kind !== "asbab_nuzul")
                  : allItems;
                if (allItems.length === 0 && !showAsbabCard) return null;
                return (
                  <div key={layer} className="space-y-1.5">
                    <div className="flex items-center gap-2 text-[11px] font-semibold">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: LAYER_COLORS[layer] }}
                      />
                      <span style={{ color: LAYER_COLORS[layer] }}>
                        {t.provenance[layer]} ({allItems.length})
                      </span>
                    </div>

                    {/* Dedicated Asbab al-Nuzul card at the top of Hadith & Isnad */}
                    {showAsbabCard && (
                      <div className="space-y-1.5 rounded-xl border border-amber-300/35 bg-gradient-to-br from-amber-400/[0.1] via-rose-400/[0.05] to-transparent p-2.5 shadow-[0_0_18px_rgba(251,191,36,0.08)]">
                        <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-amber-200">
                          <span className="h-2 w-2 rounded-full bg-amber-300 shadow-[0_0_8px_rgba(251,191,36,0.75)]" />
                          <span>{t.asbabNuzulTitle}</span>
                          <span className="rounded-full bg-amber-300/15 px-1.5 py-0.5 font-mono text-[9px] text-amber-100">
                            {ayahAsbab.length}
                          </span>
                        </div>
                        <div className="space-y-1">
                          {ayahAsbab.map(({ neighbor, edge }) => {
                            const hRef = neighbor.hadithRef;
                            const hadithLabel =
                              hRef?.reference ??
                              (locale === "tr"
                                ? neighbor.nameTr
                                : neighbor.nameEn);
                            return (
                              <button
                                key={`asbab-${neighbor.id}-${edge.l}`}
                                type="button"
                                onClick={() => onSelectNode(neighbor.id)}
                                className="group w-full rounded-lg border border-amber-300/20 bg-amber-400/[0.06] px-2.5 py-2 text-left transition hover:border-rose-300/45 hover:bg-amber-400/[0.12]"
                              >
                                <div className="flex items-center justify-between gap-2">
                                  <span className="flex min-w-0 items-center gap-2">
                                    <NodeMarker
                                      shape="dot"
                                      color={getNodeColorHex(neighbor)}
                                    />
                                    <span className="truncate text-[11px] font-semibold text-amber-100">
                                      {hadithLabel}
                                    </span>
                                  </span>
                                  <ChevronRight className="h-3.5 w-3.5 shrink-0 text-amber-300/60 group-hover:text-amber-100" />
                                </div>
                                {hRef && (
                                  <div className="mt-0.5 pl-4 text-[9px] text-amber-200/65">
                                    {locale === "tr"
                                      ? hRef.bookNameTr
                                      : hRef.bookNameEn}
                                  </div>
                                )}
                                <p className="mt-1 pl-4 text-[10px] leading-relaxed text-amber-100/70">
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
                    )}

                    <div className="space-y-1">
                      {items.slice(0, 40).map(({ neighbor, edge }) => {
                        const nColor = getNodeColorHex(neighbor);
                        const vPreview =
                          neighbor.type === "ayah" && neighbor.key && verses
                            ? verses[neighbor.key]
                            : null;
                        return (
                          <button
                            key={`${neighbor.id}-${edge.l}`}
                            type="button"
                            onClick={() => onSelectNode(neighbor.id)}
                            className="group flex w-full items-center justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-2.5 py-2 text-left transition hover:border-white/25 hover:bg-white/[0.08]"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <NodeMarker
                                  shape={markerShapeForNodeType(neighbor.type)}
                                  color={nColor}
                                />
                                <span className="truncate font-medium text-slate-100">
                                  {locale === "tr" ? neighbor.nameTr : neighbor.nameEn}
                                </span>
                              </div>
                              <div className="mt-0.5 truncate pl-4 text-[10px] text-slate-400">
                                {edge.kind ? (
                                  <span
                                    className="mr-1 font-semibold"
                                    style={{ color: getEdgeColor(edge) }}
                                  >
                                    {t.edgeKinds[edge.kind]} ·
                                  </span>
                                ) : null}
                                {locale === "tr" ? edge.tr : edge.en}
                                {vPreview
                                  ? ` — ${locale === "tr" ? vPreview.tr : vPreview.en}`
                                  : ""}
                              </div>
                              {edge.verificationStatus && (
                                <div className="mt-1 pl-4">
                                  <VerificationBadge
                                    status={edge.verificationStatus}
                                    locale={locale}
                                  />
                                </div>
                              )}
                            </div>
                            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-slate-200" />
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
        )}
      </div>
    </div>
  );
}
