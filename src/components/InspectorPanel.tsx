"use client";

import React, { useMemo, useState } from "react";
import {
  BookOpen,
  ChevronRight,
  Crosshair,
  GitCompare,
  Sparkles,
  X,
} from "lucide-react";
import type {
  GraphEdge,
  GraphNode,
  Locale,
  ProvenanceLayer,
  SurahMeta,
  VersesMap,
} from "@/types/firmament";
import {
  AYAH_MEDINAN_COLOR,
  LAYER_COLORS,
  NODE_COLORS,
  TEXTS,
} from "@/lib/i18n";

interface InspectorPanelProps {
  node: GraphNode;
  nodesById: Map<string, GraphNode>;
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>;
  verses: VersesMap | null;
  surahs: SurahMeta[];
  rootAyahs: Record<string, string[]>;
  activeLayers: Set<ProvenanceLayer>;
  locale: Locale;
  onSelectNode: (id: string) => void;
  onFocusNode: (id: string) => void;
  onConnectFrom: (id: string) => void;
  onClose: () => void;
}

const LAYER_ORDER: ProvenanceLayer[] = [
  "narrative",
  "thematic",
  "linguistic",
  "structural",
];

export default function InspectorPanel({
  node,
  nodesById,
  adjacency,
  verses,
  surahs,
  rootAyahs,
  activeLayers,
  locale,
  onSelectNode,
  onFocusNode,
  onConnectFrom,
  onClose,
}: InspectorPanelProps) {
  const t = TEXTS[locale];
  const [showAllRootOcc, setShowAllRootOcc] = useState(false);

  const verse = node.type === "ayah" && node.key && verses ? verses[node.key] : null;
  const surahMeta =
    node.surah && surahs[node.surah - 1] ? surahs[node.surah - 1] : null;

  const badgeColor =
    node.type === "ayah" && node.rev === "medinan"
      ? AYAH_MEDINAN_COLOR
      : NODE_COLORS[node.type];

  const groupedConnections = useMemo(() => {
    const groups: Record<
      ProvenanceLayer,
      { neighbor: GraphNode; edge: GraphEdge }[]
    > = {
      narrative: [],
      thematic: [],
      linguistic: [],
      structural: [],
    };
    const list = adjacency.get(node.id) || [];
    for (const item of list) {
      if (!activeLayers.has(item.edge.l)) continue;
      const target = nodesById.get(item.neighbor);
      if (!target) continue;
      groups[item.edge.l].push({ neighbor: target, edge: item.edge });
    }
    return groups;
  }, [node.id, adjacency, activeLayers, nodesById]);

  const totalConnections = LAYER_ORDER.reduce(
    (sum, l) => sum + groupedConnections[l].length,
    0
  );

  const fullRootList = node.type === "root" ? rootAyahs[node.id] || [] : [];

  return (
    <div className="flex max-h-[calc(100vh-7.5rem)] w-80 flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/90 shadow-2xl backdrop-blur-xl sm:w-[26rem]">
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
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: badgeColor }}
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

        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Close inspector"
        >
          <X className="h-4 w-4" />
        </button>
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
      <div className="space-y-4 overflow-y-auto p-4 text-xs">
        {/* Description for Ontology/Surah/Root nodes */}
        {(node.descTr || node.descEn) && (
          <p className="leading-relaxed text-slate-300">
            {locale === "tr" ? node.descTr : node.descEn}
          </p>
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
                        return exists ? (
                          <button
                            key={rootStr}
                            type="button"
                            onClick={() => onSelectNode(rootNodeId)}
                            className="font-arabic rounded-lg border border-teal-400/40 bg-teal-400/15 px-2.5 py-1 text-sm font-medium text-teal-200 transition hover:bg-teal-400/25"
                          >
                            {rootStr}
                          </button>
                        ) : (
                          <span
                            key={rootStr}
                            className="font-arabic rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-sm text-slate-400"
                          >
                            {rootStr}
                          </span>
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

        {/* Connections Grouped by Provenance */}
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
                const items = groupedConnections[layer];
                if (items.length === 0) return null;
                return (
                  <div key={layer} className="space-y-1.5">
                    <div className="flex items-center gap-2 text-[11px] font-semibold">
                      <span
                        className="h-2 w-2 rounded-full"
                        style={{ backgroundColor: LAYER_COLORS[layer] }}
                      />
                      <span style={{ color: LAYER_COLORS[layer] }}>
                        {t.provenance[layer]} ({items.length})
                      </span>
                    </div>
                    <div className="space-y-1">
                      {items.slice(0, 40).map(({ neighbor, edge }) => {
                        const nColor =
                          neighbor.type === "ayah" && neighbor.rev === "medinan"
                            ? AYAH_MEDINAN_COLOR
                            : NODE_COLORS[neighbor.type];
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
                                <span
                                  className="h-2 w-2 shrink-0 rounded-full"
                                  style={{ backgroundColor: nColor }}
                                />
                                <span className="truncate font-medium text-slate-100">
                                  {locale === "tr" ? neighbor.nameTr : neighbor.nameEn}
                                </span>
                              </div>
                              <div className="mt-0.5 truncate pl-4 text-[10px] text-slate-400">
                                {locale === "tr" ? edge.tr : edge.en}
                                {vPreview
                                  ? ` — ${locale === "tr" ? vPreview.tr : vPreview.en}`
                                  : ""}
                              </div>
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
      </div>
    </div>
  );
}
