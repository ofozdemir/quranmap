"use client";

import React, { useMemo } from "react";
import { Layers, Tag, X, Zap } from "lucide-react";
import type {
  AuthenticityFilter,
  BookIsolation,
  GraphNode,
  HadithBookChunk,
  HadithBooksIndex,
  Locale,
  NarratorGeneration,
  NarratorGenerationFilter,
  NodeType,
  ProvenanceLayer,
  RevelationFilter,
  SurahMeta,
} from "@/types/firmament";
import {
  NARRATOR_GENERATION_COLORS,
  NARRATOR_GENERATION_ORDER,
  formatBookOptionLabel,
} from "@/lib/hadith";
import type { NarratorLodResult } from "@/lib/narratorLod";
import { LAYER_COLORS, NODE_COLORS, TEXTS } from "@/lib/i18n";
import BookExplorer from "./BookExplorer";
import NodeMarker, { markerShapeForNodeType } from "./NodeMarker";

interface FilterPanelProps {
  locale: Locale;
  visibleTypes: Set<NodeType>;
  onToggleType: (type: NodeType) => void;
  activeLayers: Set<ProvenanceLayer>;
  onToggleLayer: (layer: ProvenanceLayer) => void;
  revelationFilter: RevelationFilter;
  onRevelationChange: (rev: RevelationFilter) => void;
  surahFilter: number | null;
  onSurahFilterChange: (surah: number | null) => void;
  surahs: SurahMeta[];
  authenticityFilter: AuthenticityFilter;
  onAuthenticityChange: (value: AuthenticityFilter) => void;
  showIsnadChains: boolean;
  onToggleIsnadChains: () => void;
  narratorGenerationFilter: NarratorGenerationFilter;
  onNarratorGenerationChange: (value: NarratorGenerationFilter) => void;
  narratorGenerationCounts: Record<NarratorGeneration, number>;
  narratorLod: NarratorLodResult;
  booksIndex: HadithBooksIndex | null;
  bookFilter: number | null;
  onBookFilterChange: (bookNo: number | null) => void;
  isolateBookLinks: boolean;
  onToggleIsolateBookLinks: () => void;
  bookIsolation: BookIsolation | null;
  hadithNodes: GraphNode[];
  bookChunks: Record<number, HadithBookChunk>;
  bookLoading: Record<number, boolean>;
  bookErrors: Record<number, string | null>;
  onRequestBookChunk: (bookNo: number, forceRetry?: boolean) => void;
  onSelectHadith: (id: string) => void;
  showLabels: boolean;
  onToggleLabels: () => void;
  lowPowerMode: boolean;
  lowPowerSuggested: boolean;
  onToggleLowPower: () => void;
  onClose: () => void;
}

const NODE_TYPE_ORDER: NodeType[] = [
  "person",
  "concept",
  "story",
  "place",
  "nation",
  "root",
  "hadith",
  "narrator",
  "surah",
  "ayah",
];

const LAYER_ORDER: ProvenanceLayer[] = [
  "hadith",
  "narrative",
  "thematic",
  "linguistic",
  "crossref",
  "structural",
];

const AUTH_ORDER: AuthenticityFilter[] = ["all", "sahih", "muallak"];

export default function FilterPanel({
  locale,
  visibleTypes,
  onToggleType,
  activeLayers,
  onToggleLayer,
  revelationFilter,
  onRevelationChange,
  surahFilter,
  onSurahFilterChange,
  surahs,
  authenticityFilter,
  onAuthenticityChange,
  showIsnadChains,
  onToggleIsnadChains,
  narratorGenerationFilter,
  onNarratorGenerationChange,
  narratorGenerationCounts,
  narratorLod,
  booksIndex,
  bookFilter,
  onBookFilterChange,
  isolateBookLinks,
  onToggleIsolateBookLinks,
  bookIsolation,
  hadithNodes,
  bookChunks,
  bookLoading,
  bookErrors,
  onRequestBookChunk,
  onSelectHadith,
  showLabels,
  onToggleLabels,
  lowPowerMode,
  lowPowerSuggested,
  onToggleLowPower,
  onClose,
}: FilterPanelProps) {
  const t = TEXTS[locale];
  const narratorTotal = NARRATOR_GENERATION_ORDER.reduce(
    (sum, gen) => sum + narratorGenerationCounts[gen],
    0
  );
  const books = useMemo(() => {
    if (!booksIndex) return [];
    return Object.values(booksIndex).sort((a, b) => a.bookNo - b.bookNo);
  }, [booksIndex]);

  return (
    <div className="flex max-h-[calc(100vh-7.5rem)] w-72 flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/85 shadow-2xl backdrop-blur-xl sm:w-80">
      <div className="flex items-center justify-between border-b border-white/10 px-4 py-3">
        <div className="flex items-center gap-2 text-sm font-semibold text-slate-100">
          <Layers className="h-4 w-4 text-amber-300" />
          <span>{t.filters}</span>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
          aria-label="Close filters"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-5 overflow-y-auto p-4 text-xs">
        {/* Labels Toggle */}
        <section>
          <button
            type="button"
            onClick={onToggleLabels}
            aria-pressed={showLabels}
            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
              showLabels
                ? "border-amber-300/50 bg-amber-400/15 text-amber-100"
                : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            <span className="flex items-center gap-2 font-medium">
              <Tag className="h-3.5 w-3.5" />
              <span>{t.hideLabels}</span>
            </span>
            <span
              className={`relative h-4 w-7 shrink-0 rounded-full transition ${
                showLabels ? "bg-amber-400/80" : "bg-slate-700"
              }`}
            >
              <span
                className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${
                  showLabels ? "left-3.5" : "left-0.5"
                }`}
              />
            </span>
          </button>
        </section>

        {/* Phase 31 — Mobile / Low-Power Mode */}
        <section className="space-y-1.5 rounded-xl border border-cyan-300/20 bg-cyan-500/[0.05] p-2.5">
          <button
            type="button"
            onClick={onToggleLowPower}
            aria-pressed={lowPowerMode}
            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
              lowPowerMode
                ? "border-cyan-300/55 bg-cyan-400/15 text-cyan-100"
                : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            <span className="flex items-center gap-2 font-medium">
              <Zap className="h-3.5 w-3.5" />
              <span>{t.lowPower}</span>
            </span>
            <span className="flex items-center gap-1.5">
              {lowPowerSuggested && (
                <span className="rounded-full border border-amber-300/35 bg-amber-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide text-amber-200">
                  {t.lowPowerRecommended}
                </span>
              )}
              <span
                className={`relative h-4 w-7 shrink-0 rounded-full transition ${
                  lowPowerMode ? "bg-cyan-400/80" : "bg-slate-700"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${
                    lowPowerMode ? "left-3.5" : "left-0.5"
                  }`}
                />
              </span>
            </span>
          </button>
          <p className="text-[10px] leading-snug text-slate-400">
            {t.lowPowerHint}
          </p>
        </section>

        {/* Provenance / Evidence Layers */}
        <section>
          <h3 className="mb-2 font-semibold uppercase tracking-wider text-slate-400">
            {t.provenanceTitle}
          </h3>
          <div className="space-y-1.5">
            {LAYER_ORDER.map((layer) => {
              const active = activeLayers.has(layer);
              return (
                <button
                  key={layer}
                  type="button"
                  onClick={() => onToggleLayer(layer)}
                  className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-left transition ${
                    active
                      ? "border-white/20 bg-white/10 text-slate-100"
                      : "border-white/5 bg-white/[0.02] text-slate-500"
                  }`}
                >
                  <div className="flex items-center gap-2.5">
                    <span
                      className="h-2.5 w-2.5 rounded-full"
                      style={{
                        backgroundColor: LAYER_COLORS[layer],
                        opacity: active ? 1 : 0.25,
                      }}
                    />
                    <span>{t.provenance[layer]}</span>
                  </div>
                  <span
                    className={`h-2 w-2 rounded-full ${
                      active ? "bg-emerald-400" : "bg-slate-700"
                    }`}
                  />
                </button>
              );
            })}
          </div>
        </section>

        {/* Hadith & Isnad controls */}
        <section className="space-y-2.5 rounded-xl border border-emerald-400/20 bg-emerald-950/15 p-3">
          <h3 className="font-semibold uppercase tracking-wider text-emerald-200/90">
            {t.hadithFiltersTitle}
          </h3>
          <div>
            <div className="mb-1.5 text-[11px] font-medium text-slate-400">
              {t.authenticityTitle}
            </div>
            <div className="grid grid-cols-3 gap-1">
              {AUTH_ORDER.map((auth) => (
                <button
                  key={auth}
                  type="button"
                  onClick={() => onAuthenticityChange(auth)}
                  className={`rounded-lg border px-2 py-1.5 text-center text-[11px] font-medium transition ${
                    authenticityFilter === auth
                      ? auth === "muallak"
                        ? "border-amber-300/60 bg-amber-400/20 text-amber-100"
                        : auth === "sahih"
                          ? "border-emerald-300/60 bg-emerald-400/20 text-emerald-100"
                          : "border-cyan-300/60 bg-cyan-400/15 text-cyan-100"
                      : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {t.authenticity[auth]}
                </button>
              ))}
            </div>
          </div>

          {/* Phase 16 — Book Filter & 3D Book Isolation */}
          <div className="space-y-2 rounded-xl border border-emerald-300/20 bg-emerald-500/[0.05] p-2.5">
            <label
              htmlFor="hadith-book-filter"
              className="block text-[11px] font-medium text-emerald-100"
            >
              {t.bookFilterLabel}
            </label>
            <select
              id="hadith-book-filter"
              aria-label={t.bookFilterLabel}
              value={bookFilter ?? ""}
              onChange={(e) =>
                onBookFilterChange(e.target.value ? Number(e.target.value) : null)
              }
              className="w-full rounded-xl border border-white/15 bg-slate-900 px-2.5 py-2 text-[11px] text-slate-100 outline-none focus:border-emerald-300/60"
            >
              <option value="">{t.allBooks}</option>
              {books.map((book) => (
                <option key={book.bookNo} value={book.bookNo}>
                  {formatBookOptionLabel(book, locale)}
                </option>
              ))}
            </select>
            <p className="text-[10px] leading-snug text-slate-400">
              {t.bookFilterHint}
            </p>

            <button
              type="button"
              onClick={onToggleIsolateBookLinks}
              disabled={bookFilter == null}
              aria-pressed={isolateBookLinks}
              className={`flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-1.5 text-left text-[10px] font-medium transition ${
                bookFilter == null
                  ? "cursor-not-allowed border-white/5 bg-white/[0.02] text-slate-600"
                  : isolateBookLinks
                    ? "border-cyan-300/55 bg-cyan-400/15 text-cyan-100"
                    : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
              }`}
            >
              <span>{t.isolateLinkedVerses}</span>
              <span
                className={`relative h-4 w-7 shrink-0 rounded-full transition ${
                  isolateBookLinks && bookFilter != null
                    ? "bg-cyan-400/80"
                    : "bg-slate-700"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${
                    isolateBookLinks && bookFilter != null
                      ? "left-3.5"
                      : "left-0.5"
                  }`}
                />
              </span>
            </button>
            {bookFilter != null && (
              <p className="text-[10px] leading-snug text-slate-400">
                {t.isolateLinkedHint}
              </p>
            )}
            {bookFilter != null && bookIsolation && (
              <div className="flex flex-wrap items-center justify-between gap-1 rounded-lg border border-emerald-300/25 bg-emerald-400/[0.08] px-2 py-1.5 text-[10px]">
                <span className="font-medium text-emerald-100">
                  {t.bookIsolationBadge}
                </span>
                <span className="font-mono text-[9px] text-emerald-200/80">
                  {bookIsolation.hadithIds.size} {t.hadithNumberLabel} ·{" "}
                  {bookIsolation.linkedIds.size}{" "}
                  {locale === "tr" ? "bağlı düğüm" : "linked"}
                </span>
              </div>
            )}

            <BookExplorer
              locale={locale}
              booksIndex={booksIndex}
              hadithNodes={hadithNodes}
              bookFilter={bookFilter}
              onBookFilterChange={onBookFilterChange}
              bookChunks={bookChunks}
              bookLoading={bookLoading}
              bookErrors={bookErrors}
              onRequestBookChunk={onRequestBookChunk}
              onSelectHadith={onSelectHadith}
            />
          </div>

          <button
            type="button"
            onClick={onToggleIsnadChains}
            aria-pressed={showIsnadChains}
            className={`flex w-full items-center justify-between gap-2 rounded-xl border px-3 py-2 text-left transition ${
              showIsnadChains
                ? "border-violet-300/55 bg-violet-400/15 text-violet-100"
                : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
            }`}
          >
            <span className="flex items-center gap-2">
              <span
                className={`relative h-4 w-7 rounded-full transition ${
                  showIsnadChains ? "bg-violet-400/80" : "bg-slate-700"
                }`}
              >
                <span
                  className={`absolute top-0.5 h-3 w-3 rounded-full bg-white shadow transition-all ${
                    showIsnadChains ? "left-3.5" : "left-0.5"
                  }`}
                />
              </span>
              <span className="font-medium">{t.showIsnad}</span>
            </span>
          </button>
          <p className="text-[10px] leading-snug text-slate-400">{t.showIsnadHint}</p>

          {showIsnadChains && (
            <div className="space-y-2 rounded-xl border border-violet-300/25 bg-violet-500/[0.07] p-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[11px] font-medium text-violet-100">
                  {t.narratorGenerationFilterTitle}
                </span>
                <span className="rounded-full border border-violet-300/25 bg-violet-400/10 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-violet-200/90">
                  {t.isnadLodTitle}
                </span>
              </div>
              <div className="grid grid-cols-2 gap-1">
                <button
                  type="button"
                  onClick={() => onNarratorGenerationChange("all")}
                  className={`flex items-center justify-between gap-1 rounded-lg border px-2 py-1.5 text-left text-[10px] font-medium transition ${
                    narratorGenerationFilter === "all"
                      ? "border-violet-300/60 bg-violet-400/20 text-violet-100"
                      : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                  }`}
                >
                  <span>{t.narratorGenerationAll}</span>
                  <span className="font-mono text-[9px] opacity-70">
                    {narratorTotal}
                  </span>
                </button>
                {NARRATOR_GENERATION_ORDER.map((gen) => {
                  const active = narratorGenerationFilter === gen;
                  return (
                    <button
                      key={gen}
                      type="button"
                      onClick={() => onNarratorGenerationChange(gen)}
                      className={`flex items-center justify-between gap-1 rounded-lg border px-2 py-1.5 text-left text-[10px] font-medium leading-tight transition ${
                        active
                          ? "border-violet-300/60 bg-violet-400/20 text-violet-100"
                          : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      <span className="flex min-w-0 items-center gap-1.5">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{
                            backgroundColor: NARRATOR_GENERATION_COLORS[gen],
                          }}
                        />
                        <span className="min-w-0 leading-tight">
                          {t.generations[gen]}
                        </span>
                      </span>
                      <span className="shrink-0 font-mono text-[9px] opacity-70">
                        {narratorGenerationCounts[gen]}
                      </span>
                    </button>
                  );
                })}
              </div>
              <div className="flex items-center justify-between gap-2 rounded-lg border border-white/10 bg-slate-950/45 px-2 py-1 text-[10px] text-slate-300">
                <span className="truncate">{t.isnadLodModes[narratorLod.mode]}</span>
                <span className="shrink-0 font-mono text-[9px] text-violet-200">
                  {narratorLod.shownCount}/{narratorLod.eligibleCount}
                  {narratorLod.truncated ? " · LOD" : ""}
                </span>
              </div>
              <p className="text-[10px] leading-snug text-slate-400">
                {t.showIsnadLodHint}
              </p>
            </div>
          )}
        </section>

        {/* Entity Types */}
        <section>
          <h3 className="mb-2 font-semibold uppercase tracking-wider text-slate-400">
            {t.nodeTypesTitle}
          </h3>
          <div className="grid grid-cols-1 gap-1.5">
            {NODE_TYPE_ORDER.map((nt) => {
              const active = visibleTypes.has(nt);
              return (
                <button
                  key={nt}
                  type="button"
                  onClick={() => onToggleType(nt)}
                  className={`flex items-center justify-between rounded-xl border px-3 py-1.5 text-left transition ${
                    active
                      ? "border-white/15 bg-white/[0.07] text-slate-100"
                      : "border-white/5 bg-transparent text-slate-500"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="inline-flex shrink-0 items-center justify-center"
                      style={{ opacity: active ? 1 : 0.25 }}
                    >
                      <NodeMarker
                        shape={markerShapeForNodeType(nt)}
                        color={NODE_COLORS[nt]}
                      />
                    </span>
                    <span>{t.nodeTypes[nt]}</span>
                  </div>
                  <span className="text-[10px] text-slate-400">
                    {active ? "ON" : "OFF"}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Revelation Filter & Surah Dropdown */}
        <section className="space-y-2.5">
          <h3 className="font-semibold uppercase tracking-wider text-slate-400">
            {t.revelationTitle}
          </h3>
          <div className="grid grid-cols-3 gap-1">
            {(["all", "meccan", "medinan"] as RevelationFilter[]).map((rv) => (
              <button
                key={rv}
                type="button"
                onClick={() => onRevelationChange(rv)}
                className={`rounded-lg border px-2 py-1.5 text-center text-[11px] font-medium transition ${
                  revelationFilter === rv
                    ? "border-cyan-300/60 bg-cyan-400/15 text-cyan-100"
                    : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                }`}
              >
                {rv === "all" ? t.showAll : rv === "meccan" ? t.meccan : t.medinan}
              </button>
            ))}
          </div>

          <div>
            <label className="mb-1 block text-[11px] font-medium text-slate-400">
              {t.surahFilterLabel}
            </label>
            <select
              value={surahFilter ?? ""}
              onChange={(e) =>
                onSurahFilterChange(e.target.value ? Number(e.target.value) : null)
              }
              className="w-full rounded-xl border border-white/15 bg-slate-900 px-3 py-2 text-xs text-slate-100 outline-none focus:border-amber-300/60"
            >
              <option value="">{t.allSurahs}</option>
              {surahs.map((s) => (
                <option key={s.number} value={s.number}>
                  {s.number}. {locale === "tr" ? s.nameTr : s.nameEn} ({s.ayahCount})
                </option>
              ))}
            </select>
          </div>
        </section>
      </div>
    </div>
  );
}
