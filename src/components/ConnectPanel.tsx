"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  ChevronDown,
  ChevronRight,
  Compass,
  GitCompare,
  Link2,
  RotateCcw,
  X,
} from "lucide-react";
import type {
  ConnectPathMode,
  EvidenceAyah,
  GraphNode,
  GuidedJourney,
  Locale,
  PathStep,
  SupplementaryHadith,
  VersesMap,
} from "@/types/firmament";
import { searchFirmament } from "@/lib/graphUtils";
import { getEdgeColor, getNodeColorHex } from "@/lib/hadith";
import { TEXTS } from "@/lib/i18n";
import NodeMarker, { markerShapeForNodeType } from "./NodeMarker";

type Texts = (typeof TEXTS)[Locale];

interface ConnectPanelProps {
  nodes: GraphNode[];
  nodesById: Map<string, GraphNode>;
  verses: VersesMap | null;
  locale: Locale;
  fromId: string | null;
  toId: string | null;
  pathSteps: PathStep[] | null;
  pathMode: ConnectPathMode;
  pathNotFound: boolean;
  journeys: GuidedJourney[];
  onChangeFrom: (id: string | null) => void;
  onChangeTo: (id: string | null) => void;
  onChangePathMode: (mode: ConnectPathMode) => void;
  onTracePath: (fromId: string, toId: string) => void;
  onRunJourney: (fromId: string, toId: string) => void;
  onCopyLink: () => void;
  onClearPath: () => void;
  onSelectNode: (id: string) => void;
  onClose: () => void;
}

function AsbabHadithCard({
  sup,
  locale,
  t,
  onSelectNode,
}: {
  sup: SupplementaryHadith;
  locale: Locale;
  t: Texts;
  onSelectNode: (id: string) => void;
}) {
  const hadithLabel =
    sup.node.hadithRef?.reference ??
    (locale === "tr" ? sup.node.nameTr : sup.node.nameEn);
  const relationLabel =
    (sup.edge.kind && t.supplementaryHadithLabels[sup.edge.kind]) ??
    t.asbabNuzulTitle;
  return (
    <button
      type="button"
      onClick={() => onSelectNode(sup.node.id)}
      title={t.asbabNuzulHint}
      className="flex w-full items-start gap-1.5 rounded-lg border border-amber-300/25 bg-gradient-to-r from-amber-400/[0.08] to-rose-400/[0.05] px-2 py-1.5 text-left text-[10px] leading-snug text-amber-100/90 transition hover:border-rose-300/50 hover:from-amber-400/15 hover:to-rose-400/10"
    >
      <span className="mt-[1px] shrink-0 text-amber-300/90">↳</span>
      <span className="min-w-0">
        <span>
          <span className="font-medium text-amber-200">
            {relationLabel}:{" "}
          </span>
          <span>{hadithLabel}</span>
        </span>
        <span className="mt-0.5 block text-[9px] leading-snug text-amber-100/55">
          {locale === "tr" ? sup.edge.tr : sup.edge.en}
        </span>
      </span>
    </button>
  );
}

function NestedHadithCard({
  sup,
  locale,
  t,
  onSelectNode,
}: {
  sup: SupplementaryHadith;
  locale: Locale;
  t: Texts;
  onSelectNode: (id: string) => void;
}) {
  const hadithLabel =
    sup.node.hadithRef?.reference ??
    (locale === "tr" ? sup.node.nameTr : sup.node.nameEn);
  const relationLabel =
    (sup.edge.kind && t.supplementaryHadithLabels[sup.edge.kind]) ?? "";
  return (
    <button
      type="button"
      onClick={() => onSelectNode(sup.node.id)}
      title={t.supplementaryApplicationHint}
      className="flex w-full items-start gap-1.5 rounded-lg border border-emerald-300/20 bg-emerald-400/[0.06] px-2 py-1.5 text-left text-[10px] leading-snug text-emerald-100/90 transition hover:border-emerald-300/45 hover:bg-emerald-400/15"
    >
      <span className="mt-[1px] shrink-0 text-emerald-300/80">↳</span>
      <span className="min-w-0">
        <span className="font-medium text-emerald-200">
          {relationLabel}:{" "}
        </span>
        <span>{hadithLabel}</span>
      </span>
    </button>
  );
}

function EvidenceAyahList({
  evidenceAyahs,
  verses,
  locale,
  t,
  onSelectNode,
}: {
  evidenceAyahs: EvidenceAyah[];
  verses: VersesMap | null;
  locale: Locale;
  t: Texts;
  onSelectNode: (id: string) => void;
}) {
  const [expanded, setExpanded] = useState(true);
  if (evidenceAyahs.length === 0) return null;

  return (
    <div className="ml-3 rounded-xl border border-amber-300/25 bg-amber-400/[0.04] p-1.5">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        title={t.evidenceAyahsHint}
        aria-expanded={expanded}
        className="flex w-full items-center justify-between gap-2 px-1 py-0.5 text-left text-[10px] font-semibold uppercase tracking-wide text-amber-200/90 transition hover:text-amber-100"
      >
        <span className="flex items-center gap-1.5">
          <BookOpen className="h-3 w-3 shrink-0 text-amber-300" />
          <span>{t.evidenceAyahsTitle}</span>
        </span>
        <span className="flex items-center gap-1 text-[9px] font-medium normal-case text-amber-100/60">
          <span>{evidenceAyahs.length}</span>
          {expanded ? (
            <ChevronDown className="h-3 w-3" />
          ) : (
            <ChevronRight className="h-3 w-3" />
          )}
        </span>
      </button>

      {expanded && (
        <div className="mt-1 space-y-1">
          {evidenceAyahs.map((ev) => {
            const verse = ev.node.key ? verses?.[ev.node.key] : undefined;
            const refLabel = ev.node.key ?? ev.node.nameTr;
            const verseText = verse
              ? locale === "tr"
                ? verse.tr
                : verse.en
              : locale === "tr"
                ? ev.node.descTr ?? ev.node.nameTr
                : ev.node.descEn ?? ev.node.nameEn;
            const supplementary = ev.supplementaryHadiths ?? [];
            const asbabHadiths = supplementary.filter(
              (sup) => sup.edge.kind === "asbab_nuzul"
            );
            const nestedHadiths = supplementary.filter(
              (sup) =>
                sup.edge.kind === "explains" || sup.edge.kind === "confirms"
            );
            return (
              <div key={ev.node.id} className="space-y-1">
                {asbabHadiths.length > 0 && (
                  <div className="space-y-1 border-l border-amber-300/35 pl-2">
                    {asbabHadiths.map((sup) => (
                      <AsbabHadithCard
                        key={`${ev.node.id}-${sup.node.id}-${sup.edge.kind}`}
                        sup={sup}
                        locale={locale}
                        t={t}
                        onSelectNode={onSelectNode}
                      />
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => onSelectNode(ev.node.id)}
                  title={t.evidenceAyahsHint}
                  className="flex w-full items-start gap-2 rounded-lg border border-amber-300/20 bg-slate-900/75 px-2 py-1.5 text-left transition hover:border-amber-300/55 hover:bg-slate-900"
                >
                  <span className="mt-0.5 shrink-0 rounded bg-amber-300/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-amber-200">
                    {refLabel}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-center gap-1.5">
                      <span className="truncate text-[10px] font-medium text-amber-50/90">
                        {locale === "tr" ? ev.node.nameTr : ev.node.nameEn}
                      </span>
                      {ev.fromLabel && (
                        <span className="shrink-0 rounded border border-amber-300/25 px-1 text-[8px] font-medium text-amber-200/75">
                          {t.evidenceFromLabel}
                        </span>
                      )}
                      {ev.shared && (
                        <span className="shrink-0 rounded border border-cyan-300/25 px-1 text-[8px] font-medium text-cyan-200/75">
                          {t.evidenceShared}
                        </span>
                      )}
                    </span>
                    {verseText && (
                      <span className="mt-0.5 line-clamp-2 block text-[9px] leading-snug text-slate-400">
                        {verseText}
                      </span>
                    )}
                  </span>
                </button>
                {nestedHadiths.length > 0 && (
                  <div className="space-y-1 border-l border-emerald-300/25 pl-2">
                    {nestedHadiths.map((sup) => (
                      <NestedHadithCard
                        key={`${ev.node.id}-${sup.node.id}-${sup.edge.kind}`}
                        sup={sup}
                        locale={locale}
                        t={t}
                        onSelectNode={onSelectNode}
                      />
                    ))}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function NodePicker({
  label,
  selectedId,
  placeholder,
  nodes,
  nodesById,
  verses,
  locale,
  onPick,
}: {
  label: string;
  selectedId: string | null;
  placeholder: string;
  nodes: GraphNode[];
  nodesById: Map<string, GraphNode>;
  verses: VersesMap | null;
  locale: Locale;
  onPick: (id: string | null) => void;
}) {
  const selectedNode = selectedId ? nodesById.get(selectedId) : null;
  const [text, setText] = useState("");
  const [focused, setFocused] = useState(false);

  // Whenever the parent overwrites the selected endpoint (sample journey,
  // swapped nodes, deep link), drop any half-typed picker state so the new
  // route's start/end node is what the user sees.
  useEffect(() => {
    setText("");
    setFocused(false);
  }, [selectedId]);

  const hits = useMemo(() => {
    if (!text.trim()) return [];
    return searchFirmament(text, nodes, verses, locale, 8);
  }, [text, nodes, verses, locale]);

  return (
    <div className="relative">
      <label className="mb-1 block text-[11px] font-medium text-slate-400">
        {label}
      </label>
      {selectedNode && !focused ? (
        <div className="flex items-center justify-between rounded-xl border border-amber-300/40 bg-amber-400/10 px-3 py-2 text-xs">
          <button
            type="button"
            onClick={() => {
              setText("");
              setFocused(true);
            }}
            className="flex min-w-0 flex-1 items-center gap-2 text-left"
          >
            <NodeMarker
              shape={markerShapeForNodeType(selectedNode.type)}
              color={getNodeColorHex(selectedNode)}
            />
            <span className="truncate font-semibold text-amber-100">
              {locale === "tr" ? selectedNode.nameTr : selectedNode.nameEn}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onPick(null)}
            className="ml-2 rounded p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>
      ) : (
        <input
          type="text"
          value={text}
          onFocus={() => setFocused(true)}
          onBlur={() => setTimeout(() => setFocused(false), 180)}
          onChange={(e) => setText(e.target.value)}
          placeholder={placeholder}
          className="w-full rounded-xl border border-white/15 bg-slate-900/90 px-3 py-2 text-xs text-slate-100 placeholder-slate-500 outline-none focus:border-cyan-300/60"
        />
      )}

      {focused && hits.length > 0 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 max-h-48 overflow-y-auto rounded-xl border border-white/15 bg-slate-950/95 p-1 shadow-2xl">
          {hits.map((h) => (
            <button
              key={h.node.id}
              type="button"
              onMouseDown={(e) => {
                e.preventDefault();
                onPick(h.node.id);
                setText("");
                setFocused(false);
              }}
              className="flex w-full items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs text-slate-200 hover:bg-white/10"
            >
              <NodeMarker
                shape={markerShapeForNodeType(h.node.type)}
                color={getNodeColorHex(h.node)}
              />
              <span className="truncate">
                {locale === "tr" ? h.node.nameTr : h.node.nameEn}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ConnectPanel({
  nodes,
  nodesById,
  verses,
  locale,
  fromId,
  toId,
  pathSteps,
  pathMode,
  pathNotFound,
  journeys,
  onChangeFrom,
  onChangeTo,
  onChangePathMode,
  onTracePath,
  onRunJourney,
  onCopyLink,
  onClearPath,
  onSelectNode,
  onClose,
}: ConnectPanelProps) {
  const t = TEXTS[locale];

  return (
    <div className="flex max-h-[calc(100vh-7.5rem)] w-80 flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/88 shadow-2xl backdrop-blur-xl sm:w-96">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <GitCompare className="h-4 w-4 text-cyan-300" />
          <span>{t.connectTitle}</span>
        </div>
        <div className="flex items-center gap-0.5">
          <button
            type="button"
            onClick={onCopyLink}
            title={t.copyLink}
            aria-label={t.copyLink}
            className="rounded-lg p-1 text-slate-400 transition hover:bg-white/10 hover:text-cyan-200"
          >
            <Link2 className="h-3.5 w-3.5" />
          </button>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </div>

      <div className="space-y-4 overflow-y-auto p-4 text-xs">
        <p className="leading-relaxed text-slate-400">{t.connectDesc}</p>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between text-[11px] font-medium text-slate-400">
            <span>{t.pathModeLabel}</span>
          </div>
          <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-slate-900/70 p-1">
            <button
              type="button"
              aria-pressed={pathMode === "concise"}
              title={t.pathModeConciseHint}
              onClick={() => onChangePathMode("concise")}
              className={`rounded-lg px-2 py-1.5 text-[10px] font-semibold transition ${
                pathMode === "concise"
                  ? "bg-gradient-to-r from-cyan-500/25 to-blue-500/20 text-cyan-100 ring-1 ring-cyan-300/45"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
              }`}
            >
              {t.pathModeConcise}
            </button>
            <button
              type="button"
              aria-pressed={pathMode === "verse-rich"}
              title={t.pathModeVerseRichHint}
              onClick={() => onChangePathMode("verse-rich")}
              className={`rounded-lg px-2 py-1.5 text-[10px] font-semibold transition ${
                pathMode === "verse-rich"
                  ? "bg-gradient-to-r from-amber-400/25 to-emerald-400/20 text-amber-100 ring-1 ring-amber-300/45"
                  : "text-slate-400 hover:bg-white/5 hover:text-slate-200"
              }`}
            >
              {t.pathModeVerseRich}
            </button>
          </div>
          <p className="text-[10px] leading-snug text-slate-500">
            {pathMode === "concise"
              ? t.pathModeConciseHint
              : t.pathModeVerseRichHint}
          </p>
        </div>

        <div className="space-y-2.5">
          <NodePicker
            label={t.fromLabel}
            selectedId={fromId}
            placeholder={t.selectStartPrompt}
            nodes={nodes}
            nodesById={nodesById}
            verses={verses}
            locale={locale}
            onPick={onChangeFrom}
          />
          <NodePicker
            label={t.toLabel}
            selectedId={toId}
            placeholder={t.selectEndPrompt}
            nodes={nodes}
            nodesById={nodesById}
            verses={verses}
            locale={locale}
            onPick={onChangeTo}
          />
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            disabled={!fromId || !toId}
            onClick={() => fromId && toId && onTracePath(fromId, toId)}
            className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-cyan-500 to-blue-500 px-3 py-2 font-semibold text-slate-950 shadow-lg transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40"
          >
            <GitCompare className="h-3.5 w-3.5" />
            <span>{t.findPath}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              const oldFrom = fromId;
              onChangeFrom(toId);
              onChangeTo(oldFrom);
            }}
            className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-slate-300 hover:bg-white/10"
            title={t.swapNodes}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          {pathSteps && (
            <button
              type="button"
              onClick={onClearPath}
              className="rounded-xl border border-white/15 bg-white/5 px-2.5 py-2 text-slate-300 hover:bg-white/10"
            >
              {t.clearPath}
            </button>
          )}
        </div>

        {pathNotFound && (
          <div className="rounded-xl border border-rose-400/30 bg-rose-500/10 p-3 text-rose-200">
            {t.pathNotFound}
          </div>
        )}

        {/* Result Chain */}
        {pathSteps && pathSteps.length > 0 && (
          <div className="space-y-2 rounded-xl border border-cyan-300/25 bg-cyan-950/20 p-3">
            <div className="flex items-center justify-between gap-2 text-[11px] font-semibold uppercase tracking-wider text-cyan-300">
              <span>
                {pathSteps.length - 1} {t.pathFoundSteps} {t.quranicBackbone}
              </span>
              <span className="rounded-full border border-white/10 bg-white/[0.04] px-1.5 py-0.5 text-[8px] font-medium normal-case tracking-normal text-slate-300">
                {pathMode === "verse-rich"
                  ? t.pathModeVerseRich
                  : t.pathModeConcise}
              </span>
            </div>
            <div className="space-y-1.5">
              {pathSteps.map((step, i) => {
                const supplementary =
                  step.node.type === "ayah"
                    ? step.supplementaryHadiths ?? []
                    : [];
                const asbabHadiths = supplementary.filter(
                  (sup) => sup.edge.kind === "asbab_nuzul"
                );
                const nestedHadiths = supplementary.filter(
                  (sup) =>
                    sup.edge.kind === "explains" ||
                    sup.edge.kind === "confirms"
                );
                const evidenceAyahs =
                  step.node.type !== "ayah" ? step.evidenceAyahs ?? [] : [];
                return (
                <div key={`${step.node.id}-${i}`} className="space-y-1">
                  {step.viaEdge && (
                    <div className="ml-3 flex items-start gap-2 text-[11px] text-slate-400">
                      <span
                        className="mt-0.5 h-4 w-0.5 shrink-0 rounded-full"
                        style={{ backgroundColor: getEdgeColor(step.viaEdge) }}
                      />
                      <span
                        className="rounded px-1.5 py-0.5 text-[10px] font-medium"
                        style={{
                          backgroundColor: `${getEdgeColor(step.viaEdge)}22`,
                          color: getEdgeColor(step.viaEdge),
                        }}
                      >
                        {step.viaEdge.kind
                          ? t.edgeKinds[step.viaEdge.kind]
                          : locale === "tr"
                            ? step.viaEdge.tr
                            : step.viaEdge.en}
                      </span>
                      {step.viaEdge.kind && (
                        <span className="pt-0.5 text-[10px] leading-snug text-slate-500">
                          {locale === "tr" ? step.viaEdge.tr : step.viaEdge.en}
                        </span>
                      )}
                    </div>
                  )}
                  {asbabHadiths.length > 0 && (
                    <div className="ml-3 space-y-1 border-l border-amber-300/35 pl-2">
                      {asbabHadiths.map((sup) => (
                        <AsbabHadithCard
                          key={`${step.node.id}-${sup.node.id}-${sup.edge.kind}`}
                          sup={sup}
                          locale={locale}
                          t={t}
                          onSelectNode={onSelectNode}
                        />
                      ))}
                    </div>
                  )}
                  {evidenceAyahs.length > 0 && (
                    <EvidenceAyahList
                      key={`evidence-${step.node.id}-${i}`}
                      evidenceAyahs={evidenceAyahs}
                      verses={verses}
                      locale={locale}
                      t={t}
                      onSelectNode={onSelectNode}
                    />
                  )}
                  <button
                    type="button"
                    onClick={() => onSelectNode(step.node.id)}
                    className="flex w-full items-center gap-2 rounded-lg border border-white/10 bg-slate-900/80 px-2.5 py-1.5 text-left transition hover:border-amber-300/40 hover:bg-slate-900"
                  >
                    <NodeMarker
                      shape={markerShapeForNodeType(step.node.type)}
                      color={getNodeColorHex(step.node)}
                    />
                    <span className="truncate font-medium text-slate-100">
                      {locale === "tr" ? step.node.nameTr : step.node.nameEn}
                    </span>
                  </button>
                  {nestedHadiths.length > 0 && (
                    <div className="ml-3 space-y-1 border-l border-emerald-300/25 pl-2">
                      {nestedHadiths.map((sup) => (
                        <NestedHadithCard
                          key={`${step.node.id}-${sup.node.id}-${sup.edge.kind}`}
                          sup={sup}
                          locale={locale}
                          t={t}
                          onSelectNode={onSelectNode}
                        />
                      ))}
                    </div>
                  )}
                </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Guided Journeys */}
        <div className="border-t border-white/10 pt-3">
          <div className="mb-2 flex items-center gap-1.5 font-semibold uppercase tracking-wider text-amber-300/90">
            <Compass className="h-3.5 w-3.5" />
            <span>{t.journeys}</span>
          </div>
          <div className="space-y-1.5">
            {journeys.map((j) => (
              <button
                key={j.id}
                type="button"
                onClick={() => {
                  onChangeFrom(j.from);
                  onChangeTo(j.to);
                  onRunJourney(j.from, j.to);
                }}
                className="group flex w-full items-start justify-between gap-2 rounded-xl border border-white/10 bg-white/[0.04] p-2.5 text-left transition hover:border-amber-300/40 hover:bg-amber-400/10"
              >
                <div>
                  <div className="font-semibold text-slate-100 group-hover:text-amber-200">
                    {locale === "tr" ? j.titleTr : j.titleEn}
                  </div>
                  <div className="mt-0.5 text-[11px] leading-snug text-slate-400">
                    {locale === "tr" ? j.descTr : j.descEn}
                  </div>
                </div>
                <ArrowRight className="mt-1 h-3.5 w-3.5 shrink-0 text-slate-500 group-hover:text-amber-300" />
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
