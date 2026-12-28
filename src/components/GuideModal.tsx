"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BadgeCheck,
  BookOpen,
  Bot,
  Check,
  CircleCheck,
  CircleHelp,
  Compass,
  Copy,
  Database,
  ExternalLink,
  GitCompare,
  Github,
  Info,
  Mail,
  Keyboard,
  Layers,
  Move,
  MousePointerClick,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
  ZoomIn,
} from "lucide-react";
import type { Locale, VerificationStatus } from "@/types/firmament";
import { GUIDE_CONTENT, type GuideTabId } from "@/lib/guideContent";
import {
  AUTHENTICITY_COLORS,
  NARRATOR_COLOR,
  VERIFICATION_COLORS,
} from "@/lib/hadith";
import { AYAH_MEDINAN_COLOR, NODE_COLORS } from "@/lib/i18n";
import {
  CONTACT_URL,
  GITHUB_ISSUES_CHOOSER_URL,
  GITHUB_WIKI_URL,
} from "@/lib/links";
import NodeMarker from "./NodeMarker";
import VerificationBadge from "./VerificationBadge";

export interface GuideStats {
  totalNodes: number;
  totalEdges: number;
  hadithCount: number;
  bookCount: number;
  narratorCount: number;
}

interface GuideModalProps {
  open: boolean;
  locale: Locale;
  stats: GuideStats;
  onClose: () => void;
  onRunSearch: (query: string) => void;
  onRunConnect: (fromId: string, toId: string) => void;
}

const TAB_ORDER: GuideTabId[] = [
  "overview",
  "methodology",
  "verification",
  "search",
  "sources",
];

const TAB_ICONS: Record<
  GuideTabId,
  React.ComponentType<{ className?: string }>
> = {
  overview: Compass,
  methodology: Layers,
  verification: ShieldCheck,
  search: Search,
  sources: Database,
};

const VERIFICATION_ICONS: Record<
  VerificationStatus,
  React.ComponentType<{ className?: string }>
> = {
  curated: ShieldCheck,
  cross_verified: BadgeCheck,
  machine_linked: Bot,
};

function formatCount(value: number, locale: Locale): string {
  return value.toLocaleString(locale === "tr" ? "tr-TR" : "en-US");
}

function hasArabic(text: string): boolean {
  return /[\u0600-\u06FF]/.test(text);
}

export default function GuideModal({
  open,
  locale,
  stats,
  onClose,
  onRunSearch,
  onRunConnect,
}: GuideModalProps) {
  const content = GUIDE_CONTENT[locale];
  const [activeTab, setActiveTab] = useState<GuideTabId>("overview");
  const [copiedQuery, setCopiedQuery] = useState<string | null>(null);
  const bodyRef = useRef<HTMLDivElement>(null);

  // Reset to the overview tab whenever the guide is reopened.
  useEffect(() => {
    if (open) {
      setActiveTab("overview");
      setCopiedQuery(null);
    }
  }, [open]);

  // Esc closes the guide before any underlying shortcut (journey / search).
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown, true);
    return () => window.removeEventListener("keydown", onKeyDown, true);
  }, [open, onClose]);

  // Keep each tab opening at the top of the scrollable body.
  useEffect(() => {
    if (open) bodyRef.current?.scrollTo({ top: 0, behavior: "instant" });
  }, [activeTab, open]);

  if (!open) return null;

  const copyQuery = async (query: string) => {
    try {
      if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(query);
      } else {
        const ta = document.createElement("textarea");
        ta.value = query;
        ta.style.position = "fixed";
        ta.style.opacity = "0";
        document.body.appendChild(ta);
        ta.select();
        document.execCommand("copy");
        document.body.removeChild(ta);
      }
      setCopiedQuery(query);
      window.setTimeout(() => {
        setCopiedQuery((cur) => (cur === query ? null : cur));
      }, 1500);
    } catch {
      // Clipboard may be unavailable in restricted contexts; the chip remains clickable.
    }
  };

  const runSearchChip = (query: string) => {
    onClose();
    onRunSearch(query);
  };

  const runConnectChip = (fromId: string, toId: string) => {
    onClose();
    onRunConnect(fromId, toId);
  };

  const statValue = {
    stars: stats.totalNodes,
    edges: stats.totalEdges,
    hadiths: stats.hadithCount,
    books: stats.bookCount,
    narrators: stats.narratorCount,
  } as const;

  const markerForLegend = (
    key: "meccan" | "medinan" | "sahih" | "muallaq" | "narrator"
  ) => {
    switch (key) {
      case "meccan":
        return <NodeMarker shape="star" color={NODE_COLORS.ayah} className="h-4 w-4" />;
      case "medinan":
        return (
          <NodeMarker shape="star" color={AYAH_MEDINAN_COLOR} className="h-4 w-4" />
        );
      case "sahih":
        return (
          <NodeMarker
            shape="dot"
            color={AUTHENTICITY_COLORS.sahih}
            className="h-4 w-4"
          />
        );
      case "muallaq":
        return (
          <NodeMarker
            shape="dot"
            color={AUTHENTICITY_COLORS.muallak}
            className="h-4 w-4"
          />
        );
      case "narrator":
        return (
          <NodeMarker shape="ring" color={NARRATOR_COLOR} className="h-4 w-4" />
        );
    }
  };

  const controlIcon = (index: number) => {
    const icons = [RotateCcw, ZoomIn, Move, MousePointerClick, Keyboard];
    const Icon = icons[index] ?? Keyboard;
    return <Icon className="h-3.5 w-3.5 shrink-0 text-cyan-300/90" />;
  };

  const renderOverview = () => (
    <div className="space-y-5">
      <section className="rounded-2xl border border-amber-300/20 bg-gradient-to-br from-amber-400/[0.08] via-slate-900/60 to-sky-400/[0.06] p-4 sm:p-5">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-100 sm:text-base">
          <Compass className="h-4 w-4 shrink-0 text-amber-300" />
          {content.overview.heading}
        </h3>
        <div className="mt-2.5 space-y-2.5 text-[13px] leading-relaxed text-slate-300 sm:text-sm">
          {content.overview.introParagraphs.map((p, i) => (
            <p key={i}>{p}</p>
          ))}
        </div>
      </section>

      <section>
        <div className="mb-2 flex flex-wrap items-baseline justify-between gap-1.5">
          <h3 className="text-sm font-semibold text-slate-100">
            {content.overview.legendTitle}
          </h3>
          <span className="text-[10px] text-slate-500">
            {content.overview.legendNote}
          </span>
        </div>
        <div className="grid gap-2 sm:grid-cols-2">
          {content.overview.legend.map((item) => (
            <div
              key={item.key}
              className="flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2.5"
            >
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-white/10 bg-slate-950/70">
                {markerForLegend(item.key)}
              </span>
              <span className="min-w-0">
                <span className="block text-xs font-semibold text-slate-100">
                  {item.label}
                </span>
                <span className="block text-[11px] leading-snug text-slate-400">
                  {item.description}
                </span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="mb-2 text-sm font-semibold text-slate-100">
          {content.overview.controlsTitle}
        </h3>
        <div className="grid gap-2 sm:grid-cols-2">
          {content.overview.controls.map((ctrl, i) => (
            <div
              key={ctrl.keys}
              className="flex items-center gap-2.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2"
            >
              {controlIcon(i)}
              <kbd className="shrink-0 rounded-lg border border-white/15 bg-slate-900/80 px-2 py-1 font-mono text-[10px] font-medium text-amber-100 shadow-sm">
                {ctrl.keys}
              </kbd>
              <span className="text-[11px] leading-snug text-slate-300 sm:text-xs">
                {ctrl.label}
              </span>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h3 className="text-sm font-semibold text-slate-100">
          {content.overview.layoutsTitle}
        </h3>
        <p className="mt-0.5 text-[11px] leading-snug text-slate-500">
          {content.overview.layoutsNote}
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-3">
          {content.overview.layouts.map((layout) => (
            <div
              key={layout.key}
              className="rounded-xl border border-white/10 bg-gradient-to-br from-white/[0.05] to-white/[0.02] p-3"
            >
              <div className="flex items-center gap-1.5">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-md bg-amber-400/15 text-[10px] font-bold text-amber-200">
                  {layout.key === "rings" ? "1" : layout.key === "spiral" ? "2" : "3"}
                </span>
                <span className="text-xs font-semibold text-amber-100">
                  {layout.label}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                {layout.description}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );

  const renderMethodology = () => (
    <div className="space-y-4">
      <div>
        <h3 className="text-sm font-semibold text-amber-100 sm:text-base">
          {content.methodology.heading}
        </h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-slate-300 sm:text-sm">
          {content.methodology.intro}
        </p>
      </div>
      <div className="space-y-3">
        {content.methodology.items.map((item, index) => (
          <section
            key={item.id}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-4"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-amber-300/30 bg-amber-400/10 text-[11px] font-bold text-amber-200">
                {index + 1}
              </span>
              <div className="min-w-0">
                <h4 className="text-xs font-semibold text-slate-100 sm:text-sm">
                  {item.title}
                </h4>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-300 sm:text-[13px]">
                  {item.body}
                </p>
              </div>
            </div>
            {item.bullets && item.bullets.length > 0 && (
              <ul className="mt-3 space-y-1.5 border-t border-white/10 pt-2.5 pl-9">
                {item.bullets.map((bullet, i) => (
                  <li
                    key={i}
                    className="flex items-start gap-2 text-[11px] leading-relaxed text-slate-400 sm:text-xs"
                  >
                    <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-300/80" />
                    <span>{bullet}</span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>
    </div>
  );

  const renderVerification = () => (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-semibold text-amber-100 sm:text-base">
          {content.verification.heading}
        </h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-slate-300 sm:text-sm">
          {content.verification.intro}
        </p>
      </div>

      <div className="space-y-2.5">
        {content.verification.badges.map((badge) => {
          const color = VERIFICATION_COLORS[badge.id];
          const Icon = VERIFICATION_ICONS[badge.id];
          return (
            <div
              key={badge.id}
              className="flex items-start gap-3 rounded-2xl border p-3.5"
              style={{
                borderColor: `${color}44`,
                background: `linear-gradient(135deg, ${color}14, rgba(2,6,23,0.35))`,
              }}
            >
              <span
                className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border"
                style={{
                  borderColor: `${color}55`,
                  backgroundColor: `${color}18`,
                  color,
                }}
              >
                <Icon className="h-4 w-4" />
              </span>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="text-sm font-semibold" style={{ color }}>
                    {badge.label}
                  </h4>
                  <VerificationBadge status={badge.id} locale={locale} />
                </div>
                <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-[13px]">
                  {badge.description}
                </p>
              </div>
            </div>
          );
        })}
      </div>

      <section className="rounded-2xl border border-amber-300/20 bg-amber-400/[0.04] p-4">
        <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-100">
          <ShieldCheck className="h-4 w-4 shrink-0 text-amber-300" />
          {content.verification.orderTitle}
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-[13px]">
          {content.verification.orderIntro}
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {content.verification.orderSteps.map((step, i) => (
            <div
              key={step.label}
              className="relative rounded-xl border border-white/10 bg-slate-950/55 p-3"
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex h-5 w-5 items-center justify-center rounded-full bg-amber-400/20 text-[10px] font-bold text-amber-100">
                  {i + 1}
                </span>
                <span className="text-xs font-semibold text-amber-100">
                  {step.label}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400">
                {step.description}
              </p>
              {i < content.verification.orderSteps.length - 1 && (
                <ArrowRight className="absolute -right-2 top-1/2 hidden h-3.5 w-3.5 -translate-y-1/2 text-amber-300/50 sm:block" />
              )}
            </div>
          ))}
        </div>
        <p className="mt-2.5 text-[11px] leading-snug text-slate-500">
          {content.verification.orderNote}
        </p>
      </section>
    </div>
  );

  const renderSearch = () => (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-semibold text-amber-100 sm:text-base">
          {content.search.heading}
        </h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-slate-300 sm:text-sm">
          {content.search.intro}
        </p>
      </div>

      <div className="space-y-2.5">
        {content.search.groups.map((group) => (
          <section
            key={group.id}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-1">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-cyan-200/90">
                {group.title}
              </h4>
              <span className="text-[10px] leading-snug text-slate-500">
                {group.hint}
              </span>
            </div>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {group.examples.map((example) => {
                const copied = copiedQuery === example;
                return (
                  <div
                    key={example}
                    className="inline-flex items-stretch overflow-hidden rounded-full border border-white/15 bg-slate-900/70 transition hover:border-amber-300/50 hover:bg-amber-400/10"
                  >
                    <button
                      type="button"
                      onClick={() => runSearchChip(example)}
                      title={`${content.search.clickHint}: ${example}`}
                      className="flex items-center gap-1.5 px-3 py-1.5 text-[11px] font-medium text-slate-100 transition hover:text-amber-100 sm:text-xs"
                      dir="ltr"
                    >
                      <Search className="h-3 w-3 shrink-0 text-amber-300/80" />
                      <span
                        dir="auto"
                        className={
                          hasArabic(example)
                            ? "font-arabic text-sm leading-none"
                            : ""
                        }
                      >
                        {example}
                      </span>
                      <ArrowRight className="h-3 w-3 shrink-0 text-slate-500" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void copyQuery(example)}
                      title={copied ? content.search.copiedLabel : content.search.copyLabel}
                      aria-label={`${copied ? content.search.copiedLabel : content.search.copyLabel}: ${example}`}
                      className="border-l border-white/10 px-2 text-slate-400 transition hover:bg-white/10 hover:text-amber-100"
                    >
                      {copied ? (
                        <Check className="h-3 w-3 text-emerald-300" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </section>
        ))}
      </div>

      <p className="flex items-center gap-1.5 text-[10px] text-slate-500">
        <Info className="h-3 w-3 shrink-0" />
        {content.search.clickHint}
      </p>

      <section className="space-y-2.5">
        <div>
          <h3 className="flex items-center gap-2 text-sm font-semibold text-amber-100">
            <GitCompare className="h-4 w-4 shrink-0 text-cyan-300" />
            {content.search.connectTitle}
          </h3>
          <p className="mt-1 text-xs leading-relaxed text-slate-300 sm:text-[13px]">
            {content.search.connectIntro}
          </p>
        </div>
        <div className="grid gap-2.5">
          {content.search.connectExamples.map((example) => (
            <button
              key={example.id}
              type="button"
              onClick={() => runConnectChip(example.from, example.to)}
              className="group w-full rounded-2xl border border-cyan-300/20 bg-gradient-to-br from-cyan-400/[0.07] via-slate-900/50 to-amber-400/[0.05] p-3.5 text-left transition hover:border-cyan-300/50 hover:brightness-110"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-xs font-semibold text-slate-100 group-hover:text-amber-100 sm:text-[13px]">
                  {example.title}
                </span>
                <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-cyan-300/35 bg-cyan-400/10 px-2 py-0.5 text-[10px] font-medium text-cyan-100">
                  <GitCompare className="h-3 w-3" />
                  {example.runLabel}
                </span>
              </div>
              <p className="mt-1.5 text-[11px] leading-relaxed text-slate-400 sm:text-xs">
                {example.description}
              </p>
            </button>
          ))}
        </div>
      </section>

      <section>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-cyan-200/90">
          {content.search.modesTitle}
        </h4>
        <div className="grid gap-2 sm:grid-cols-2">
          {content.search.modes.map((mode) => (
            <div
              key={mode.label}
              className="rounded-xl border border-white/10 bg-white/[0.03] p-3"
            >
              <div className="text-xs font-semibold text-amber-100">
                {mode.label}
              </div>
              <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
                {mode.description}
              </p>
            </div>
          ))}
        </div>
        <div className="mt-2 rounded-xl border border-amber-300/20 bg-amber-400/[0.04] p-3">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-amber-100">
            <BookOpen className="h-3.5 w-3.5 shrink-0 text-amber-300" />
            {content.search.evidenceTitle}
          </div>
          <p className="mt-1 text-[11px] leading-relaxed text-slate-400">
            {content.search.evidence}
          </p>
        </div>
      </section>
    </div>
  );

  const renderSources = () => (
    <div className="space-y-5">
      <div>
        <h3 className="text-sm font-semibold text-amber-100 sm:text-base">
          {content.sources.heading}
        </h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-slate-300 sm:text-sm">
          {content.sources.intro}
        </p>
      </div>

      <div className="grid gap-2.5 sm:grid-cols-2">
        {content.sources.items.map((item) => (
          <section
            key={item.id}
            className="rounded-2xl border border-white/10 bg-white/[0.03] p-3.5"
          >
            <h4 className="flex items-center gap-1.5 text-xs font-semibold text-slate-100 sm:text-[13px]">
              <BookOpen className="h-3.5 w-3.5 shrink-0 text-amber-300" />
              {item.title}
            </h4>
            <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300 sm:text-xs">
              {item.body}
            </p>
            {item.meta && (
              <code className="mt-2 block break-all rounded-lg border border-white/10 bg-slate-950/70 px-2 py-1.5 font-mono text-[10px] leading-relaxed text-amber-200/90">
                {item.meta}
              </code>
            )}
          </section>
        ))}
      </div>

      <section>
        <h4 className="mb-2 text-xs font-semibold uppercase tracking-wider text-cyan-200/90">
          {content.sources.statsTitle}
        </h4>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-5">
          {content.sources.stats.map((stat) => (
            <div
              key={stat.key}
              title={stat.hint}
              className="rounded-xl border border-white/10 bg-gradient-to-br from-white/[0.06] to-white/[0.02] px-3 py-2.5"
            >
              <div className="font-mono text-base font-bold tabular-nums text-amber-100 sm:text-lg">
                {formatCount(statValue[stat.key], locale)}
              </div>
              <div className="mt-0.5 text-[10px] font-medium leading-tight text-slate-300">
                {stat.label}
              </div>
            </div>
          ))}
        </div>
        <p className="mt-2 flex items-start gap-1.5 text-[10px] leading-snug text-slate-500">
          <CircleCheck className="mt-0.5 h-3 w-3 shrink-0 text-emerald-300/80" />
          {content.sources.statsNote}
        </p>
      </section>

      <section className="rounded-2xl border border-amber-300/25 bg-gradient-to-br from-amber-400/[0.08] to-rose-400/[0.04] p-4">
        <h4 className="flex items-center gap-2 text-xs font-semibold text-amber-100 sm:text-sm">
          <Info className="h-4 w-4 shrink-0 text-amber-300" />
          {content.sources.academicTitle}
        </h4>
        <p className="mt-1.5 text-[11px] leading-relaxed text-amber-50/80 sm:text-xs">
          {content.sources.academic}
        </p>
      </section>

      <section className="rounded-2xl border border-cyan-300/20 bg-gradient-to-br from-cyan-400/[0.06] via-slate-900/50 to-emerald-400/[0.04] p-4">
        <h4 className="flex items-center gap-2 text-xs font-semibold text-cyan-100 sm:text-sm">
          <Github className="h-4 w-4 shrink-0 text-cyan-300" />
          {content.sources.feedbackTitle}
        </h4>
        <p className="mt-1.5 text-[11px] leading-relaxed text-slate-300 sm:text-xs">
          {content.sources.feedbackBody}
        </p>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          <a
            href={GITHUB_ISSUES_CHOOSER_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={`${content.sources.issueHint} • ${content.sources.externalNote}`}
            className="group flex items-start gap-2.5 rounded-xl border border-amber-300/35 bg-amber-400/10 px-3 py-2.5 transition hover:border-amber-300/60 hover:bg-amber-400/15"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-amber-300/35 bg-amber-400/15 text-amber-200">
              <Github className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-amber-100">
                {content.sources.issueLabel}
                <ExternalLink className="h-3 w-3 shrink-0 text-amber-300/70" />
              </span>
              <span className="mt-0.5 block text-[10px] leading-snug text-slate-400">
                {content.sources.issueHint}
              </span>
            </span>
          </a>
          <a
            href={GITHUB_WIKI_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={`${content.sources.wikiHint} • ${content.sources.externalNote}`}
            className="group flex items-start gap-2.5 rounded-xl border border-cyan-300/35 bg-cyan-400/10 px-3 py-2.5 transition hover:border-cyan-300/60 hover:bg-cyan-400/15"
          >
            <span className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg border border-cyan-300/35 bg-cyan-400/15 text-cyan-200">
              <BookOpen className="h-3.5 w-3.5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="flex items-center gap-1.5 text-xs font-semibold text-cyan-100">
                {content.sources.wikiLabel}
                <ExternalLink className="h-3 w-3 shrink-0 text-cyan-300/70" />
              </span>
              <span className="mt-0.5 block text-[10px] leading-snug text-slate-400">
                {content.sources.wikiHint}
              </span>
            </span>
          </a>
        </div>
        <div className="mt-2.5 flex flex-wrap items-center justify-between gap-1.5 border-t border-white/10 pt-2.5">
          <a
            href={CONTACT_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={`${content.sources.contactHint} • ${content.sources.externalNote}`}
            className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-300 underline-offset-4 transition hover:text-amber-100 hover:underline"
          >
            <Mail className="h-3 w-3 shrink-0 text-slate-400" />
            {content.sources.contactLabel}
            <ExternalLink className="h-2.5 w-2.5 shrink-0 text-slate-500" />
          </a>
          <span className="text-[10px] text-slate-500">
            {content.sources.contactHint}
          </span>
        </div>
      </section>
    </div>
  );

  return (
    <div
      lang={locale}
      className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-950/75 p-2.5 backdrop-blur-sm sm:p-6"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="guide-modal-title"
        className="relative flex max-h-[90dvh] w-full max-w-3xl flex-col overflow-hidden rounded-3xl border border-white/15 bg-slate-950/95 text-slate-100 shadow-[0_24px_80px_rgba(2,6,23,0.75)] backdrop-blur-2xl sm:max-h-[88vh]"
      >
        {/* Header */}
        <div className="border-b border-white/10 bg-gradient-to-r from-amber-400/[0.09] via-slate-950/60 to-cyan-400/[0.07] px-4 pb-3 pt-4 sm:px-6">
          <div className="flex items-start justify-between gap-3">
            <div className="flex min-w-0 items-start gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-amber-300/35 bg-amber-400/15 text-amber-200 shadow-[0_0_18px_rgba(252,211,77,0.16)]">
                <CircleHelp className="h-5 w-5" />
              </span>
              <div className="min-w-0">
                <h2
                  id="guide-modal-title"
                  className="text-base font-bold tracking-tight text-slate-50 sm:text-lg"
                >
                  {content.ui.title}
                </h2>
                <p className="mt-0.5 text-[11px] leading-snug text-slate-400 sm:text-xs">
                  {content.ui.subtitle}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label={content.ui.closeLabel}
              title={content.ui.closeLabel}
              className="shrink-0 rounded-xl border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:bg-white/10 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label={content.ui.tabsLabel}
          className="flex shrink-0 items-center gap-1 overflow-x-auto border-b border-white/10 bg-slate-950/60 px-2.5 py-2 sm:px-4"
        >
          {TAB_ORDER.map((tab) => {
            const Icon = TAB_ICONS[tab];
            const selected = activeTab === tab;
            return (
              <button
                key={tab}
                type="button"
                role="tab"
                id={`guide-tab-${tab}`}
                aria-selected={selected}
                aria-controls={`guide-panel-${tab}`}
                onClick={() => setActiveTab(tab)}
                title={content.ui.tabs[tab]}
                className={`flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-[10px] font-medium transition ${
                  selected
                    ? "border-amber-300/50 bg-amber-400/15 text-amber-100 shadow-[inset_0_0_0_1px_rgba(252,211,77,0.18)]"
                    : "border-transparent text-slate-400 hover:bg-white/5 hover:text-slate-200"
                }`}
              >
                <Icon className="hidden h-3.5 w-3.5 shrink-0 sm:block" />
                <span className="sm:hidden">{content.ui.shortTabs[tab]}</span>
                <span className="hidden sm:inline">{content.ui.tabs[tab]}</span>
              </button>
            );
          })}
        </div>

        {/* Body */}
        <div
          ref={bodyRef}
          role="tabpanel"
          id={`guide-panel-${activeTab}`}
          aria-labelledby={`guide-tab-${activeTab}`}
          className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-4 sm:px-6 sm:py-5"
        >
          {activeTab === "overview" && renderOverview()}
          {activeTab === "methodology" && renderMethodology()}
          {activeTab === "verification" && renderVerification()}
          {activeTab === "search" && renderSearch()}
          {activeTab === "sources" && renderSources()}
        </div>
      </div>
    </div>
  );
}
