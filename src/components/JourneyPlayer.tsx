"use client";

import React, { useEffect, useMemo, useRef } from "react";
import {
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Sparkles,
  X,
} from "lucide-react";
import type {
  HadithBookChunk,
  Locale,
  VersesMap,
} from "@/types/firmament";
import {
  formatJourneyBadge,
  getJourneyTimelineLabel,
  type ResolvedJourneyStep,
  type SiretJourneyDef,
} from "@/lib/journeys";
import { getEdgeColor } from "@/lib/hadith";
import { TEXTS } from "@/lib/i18n";
import VerificationBadge from "./VerificationBadge";

interface JourneyPlayerProps {
  journey: SiretJourneyDef;
  steps: ResolvedJourneyStep[];
  stepIndex: number;
  locale: Locale;
  verses: VersesMap | null;
  bookChunks: Record<number, HadithBookChunk>;
  bookLoading: Record<number, boolean>;
  bookErrors: Record<number, string | null>;
  onRequestBook: (bookNo: number) => void;
  onSelectStep: (index: number) => void;
  onPrev: () => void;
  onNext: () => void;
  onClose: () => void;
  onInspectNode: (nodeId: string) => void;
}

const MECCAN_COLOR = "#f0c15a";
const MEDINAN_COLOR = "#5bc0f8";

export default function JourneyPlayer({
  journey,
  steps,
  stepIndex,
  locale,
  verses,
  bookChunks,
  bookLoading,
  bookErrors,
  onRequestBook,
  onSelectStep,
  onPrev,
  onNext,
  onClose,
  onInspectNode,
}: JourneyPlayerProps) {
  const t = TEXTS[locale];
  const bodyRef = useRef<HTMLDivElement | null>(null);
  const safeIndex = Math.max(
    0,
    Math.min(stepIndex, Math.max(steps.length - 1, 0))
  );
  const step = steps[safeIndex] ?? null;

  // Lazy-load only the book chunk(s) needed by the active step's hadiths.
  useEffect(() => {
    if (!step) return;
    const requested = new Set<number>();
    for (const sup of step.supplementaryHadiths) {
      const bookNo = sup.node.hadithRef?.bookNo;
      if (bookNo == null || requested.has(bookNo)) continue;
      requested.add(bookNo);
      if (bookChunks[bookNo] || bookLoading[bookNo] || bookErrors[bookNo]) {
        continue;
      }
      onRequestBook(bookNo);
    }
  }, [
    step,
    bookChunks,
    bookLoading,
    bookErrors,
    onRequestBook,
  ]);

  // Reset the scrollable body whenever the active milestone changes.
  useEffect(() => {
    if (bodyRef.current) bodyRef.current.scrollTop = 0;
  }, [step?.node.id]);

  const verse = useMemo(
    () => (step?.node.key ? verses?.[step.node.key] : undefined),
    [step, verses]
  );

  if (!step) return null;

  const { milestone } = step;
  const eraColor = milestone.era === "meccan" ? MECCAN_COLOR : MEDINAN_COLOR;
  const title = locale === "tr" ? milestone.titleTr : milestone.titleEn;
  const desc = locale === "tr" ? milestone.descTr : milestone.descEn;
  const place = locale === "tr" ? milestone.placeTr : milestone.placeEn;
  const verseText = verse
    ? locale === "tr"
      ? verse.tr
      : verse.en
    : locale === "tr"
      ? step.node.descTr ?? step.node.nameTr
      : step.node.descEn ?? step.node.nameEn;

  return (
    <div
      className="pointer-events-auto flex max-h-[calc(100vh-9rem)] w-[min(88vw,380px)] flex-col overflow-hidden rounded-2xl border border-white/15 bg-slate-950/92 shadow-2xl backdrop-blur-xl sm:w-[380px]"
      role="region"
      aria-label={locale === "tr" ? journey.titleTr : journey.titleEn}
    >
      {/* Meccan gold → Medinan blue accent line */}
      <div className="h-[3px] w-full shrink-0 bg-gradient-to-r from-amber-300 via-emerald-300/70 to-sky-400" />

      {/* Header */}
      <div className="flex shrink-0 items-center justify-between gap-2 px-3.5 pt-2.5">
        <div className="flex min-w-0 items-center gap-2">
          <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-gradient-to-br from-amber-300/25 to-sky-400/20 text-amber-200 ring-1 ring-amber-300/40">
            <Compass className="h-3.5 w-3.5" />
          </span>
          <div className="min-w-0">
            <div className="line-clamp-2 text-xs font-semibold leading-snug text-slate-50">
              {locale === "tr" ? journey.titleTr : journey.titleEn}
            </div>
            <div className="truncate text-[10px] text-slate-500">
              {t.journeyKeysHint}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          title={t.journeyCloseHint}
          aria-label={t.journeyClose}
          className="flex shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-medium text-slate-300 transition hover:border-rose-300/40 hover:bg-rose-400/10 hover:text-rose-100"
        >
          <X className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{t.journeyClose}</span>
        </button>
      </div>

      {/* Clickable curated journey timeline */}
      <div className="relative mt-2 flex shrink-0 items-start justify-between gap-1 px-3.5 pb-1">
        <div className="pointer-events-none absolute left-8 right-8 top-3 h-px bg-gradient-to-r from-amber-300/60 via-emerald-200/20 to-sky-400/65" />
        {steps.map((s, i) => {
          const m = s.milestone;
          const color = m.era === "meccan" ? MECCAN_COLOR : MEDINAN_COLOR;
          const active = i === safeIndex;
          const stepTitle = locale === "tr" ? m.titleTr : m.titleEn;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => onSelectStep(i)}
              title={`${i + 1}. ${stepTitle} · ${formatJourneyBadge(m, locale)}`}
              aria-label={`${i + 1}. ${stepTitle} (${formatJourneyBadge(m, locale)})`}
              aria-current={active ? "step" : undefined}
              className="group relative z-10 flex flex-1 flex-col items-center gap-0.5"
            >
              <span
                className="flex h-6 w-6 items-center justify-center rounded-full border text-[10px] font-bold transition-transform group-hover:scale-110"
                style={
                  active
                    ? {
                        backgroundColor: color,
                        borderColor: color,
                        color: "#040711",
                        boxShadow: `0 0 14px ${color}cc`,
                      }
                    : {
                        backgroundColor: "#0b1220",
                        borderColor: `${color}66`,
                        color,
                      }
                }
              >
                {i + 1}
              </span>
              <span
                className={`max-w-full truncate font-mono text-[9px] transition ${
                  active
                    ? "text-amber-100"
                    : "text-slate-500 group-hover:text-slate-300"
                }`}
              >
                {getJourneyTimelineLabel(m, locale)}
              </span>
            </button>
          );
        })}
      </div>

      {/* Scrollable step content */}
      <div
        ref={bodyRef}
        className="min-h-0 flex-1 overflow-y-auto px-3.5 pb-2 pt-1"
      >
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="rounded-full border border-white/15 bg-white/5 px-2 py-0.5 font-mono text-[10px] font-semibold text-slate-200">
            {safeIndex + 1}/{steps.length}
          </span>
          <span
            className="rounded-full border px-2 py-0.5 text-[10px] font-semibold"
            style={{
              borderColor: `${eraColor}66`,
              backgroundColor: `${eraColor}16`,
              color: eraColor,
            }}
          >
            {formatJourneyBadge(milestone, locale)}
          </span>
          <span className="rounded-full border border-white/10 bg-white/[0.04] px-2 py-0.5 text-[10px] text-slate-300">
            {place}
          </span>
        </div>

        <h2 className="mt-1.5 text-sm font-bold text-slate-50 sm:text-base">
          {title}
        </h2>
        <p className="mt-0.5 text-[11px] leading-snug text-slate-400">
          {desc}
        </p>

        {/* Linked Quranic ayah */}
        <div
          className="mt-2 rounded-xl border border-white/10 bg-slate-900/65 p-2.5"
          style={{ borderLeft: `2px solid ${eraColor}` }}
        >
          <div className="flex items-center justify-between gap-2">
            <div
              className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider"
              style={{ color: eraColor }}
            >
              <Sparkles className="h-3 w-3" />
              <span>{t.journeyAyahLabel}</span>
            </div>
            <button
              type="button"
              onClick={() => onInspectNode(step.node.id)}
              title={t.journeyInspectAyah}
              className="flex items-center gap-1 rounded-md border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-slate-200 transition hover:border-amber-300/50 hover:text-amber-100"
            >
              <span>{locale === "tr" ? step.node.nameTr : step.node.nameEn}</span>
              <ExternalLink className="h-2.5 w-2.5" />
            </button>
          </div>
          {verse?.ar && (
            <p
              dir="rtl"
              lang="ar"
              className="font-arabic mt-1.5 text-right text-[15px] leading-[1.9] text-amber-50/95"
            >
              {verse.ar}
            </p>
          )}
          {verseText && (
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300">
              {verseText}
            </p>
          )}
        </div>

        {/* Supplementary Sahih al-Bukhari hadiths */}
        <div className="mt-2.5">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-emerald-300/90">
              <BookOpen className="h-3 w-3" />
              <span>{t.journeySupportingHadiths}</span>
            </div>
            <span className="rounded-full border border-emerald-300/25 bg-emerald-400/10 px-1.5 py-0.5 text-[9px] font-semibold text-emerald-200">
              {step.supplementaryHadiths.length}
            </span>
          </div>

          {step.supplementaryHadiths.length === 0 ? (
            <div className="mt-1.5 rounded-lg border border-dashed border-white/12 bg-white/[0.02] px-2.5 py-2 text-[10px] text-slate-500">
              {t.journeyNoSupportingHadiths}
            </div>
          ) : (
            <div className="mt-1.5 space-y-1.5">
              {step.supplementaryHadiths.map((sup) => {
                const hadithLabel =
                  locale === "tr" ? sup.node.nameTr : sup.node.nameEn;
                const kindLabel = sup.edge.kind
                  ? t.supplementaryHadithLabels[sup.edge.kind] ?? ""
                  : "";
                const color = getEdgeColor(sup.edge);
                const bookNo = sup.node.hadithRef?.bookNo;
                const chunk =
                  bookNo != null ? bookChunks[bookNo] : undefined;
                const textEntry = chunk?.texts[sup.node.id];
                const rawText = textEntry
                  ? locale === "tr"
                    ? textEntry.turkishText?.trim() ||
                      textEntry.translationTr?.trim() ||
                      ""
                    : textEntry.englishText?.trim() ||
                      textEntry.translationEn?.trim() ||
                      ""
                  : "";
                const loading =
                  bookNo != null && !chunk && Boolean(bookLoading[bookNo]);
                const edgeNote =
                  locale === "tr" ? sup.edge.tr : sup.edge.en;
                const snippet =
                  rawText ||
                  (loading ? t.journeyHadithLoading : edgeNote);
                return (
                  <div
                    key={`${sup.node.id}-${sup.edge.kind ?? "link"}`}
                    className="rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5"
                  >
                    <div className="flex flex-wrap items-center gap-1.5">
                      {kindLabel && (
                        <span
                          className="rounded border px-1.5 py-0.5 text-[9px] font-semibold"
                          style={{
                            borderColor: `${color}55`,
                            backgroundColor: `${color}1a`,
                            color,
                          }}
                        >
                          {kindLabel}
                        </span>
                      )}
                      <span className="text-[11px] font-semibold text-slate-100">
                        {hadithLabel}
                      </span>
                      <VerificationBadge
                        status={sup.edge.verificationStatus}
                        locale={locale}
                      />
                      <button
                        type="button"
                        onClick={() => onInspectNode(sup.node.id)}
                        title={t.journeyInspectHadith}
                        aria-label={t.journeyInspectHadith}
                        className="ml-auto rounded p-0.5 text-slate-400 transition hover:bg-white/10 hover:text-white"
                      >
                        <ExternalLink className="h-3 w-3" />
                      </button>
                    </div>
                    <p
                      className={`mt-1 line-clamp-2 text-[10px] leading-snug ${
                        rawText ? "text-slate-400" : "text-slate-500"
                      }`}
                      title={rawText || edgeNote}
                    >
                      {snippet}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Prev / Next navigation */}
      <div className="flex shrink-0 items-center justify-between gap-2 border-t border-white/10 bg-slate-950/70 px-3.5 py-2">
        <button
          type="button"
          onClick={onPrev}
          disabled={safeIndex === 0}
          className="flex items-center gap-1 rounded-xl border border-white/15 bg-white/5 px-2.5 py-1.5 text-[11px] font-semibold text-slate-200 transition hover:border-amber-300/50 hover:bg-amber-400/10 disabled:cursor-not-allowed disabled:opacity-35"
        >
          <ChevronLeft className="h-3.5 w-3.5" />
          <span>{t.journeyPrev}</span>
        </button>
        <div className="min-w-0 truncate text-center text-[10px] text-slate-500">
          {locale === "tr" ? journey.startLabelTr : journey.startLabelEn}
          <span className="mx-1 text-amber-300/70">→</span>
          <span className="text-sky-300/80">
            {locale === "tr" ? journey.endLabelTr : journey.endLabelEn}
          </span>
        </div>
        <button
          type="button"
          onClick={onNext}
          disabled={safeIndex === steps.length - 1}
          className="flex items-center gap-1 rounded-xl bg-gradient-to-r from-amber-300 to-sky-300 px-3 py-1.5 text-[11px] font-bold text-slate-950 shadow-[0_0_18px_rgba(246,196,83,0.25)] transition hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-35 disabled:shadow-none"
        >
          <span>{t.journeyNext}</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
