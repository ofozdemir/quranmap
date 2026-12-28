"use client";

import React, { useDeferredValue, useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Layers,
  Library,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  Sparkles,
  X,
} from "lucide-react";
import type {
  FirmamentGraphData,
  GraphNode,
  HadithBookChunk,
  HadithBooksIndex,
  Locale,
  RevelationFilter,
  SurahMeta,
  VersesMap,
} from "@/types/firmament";
import {
  collectAsbabNuzulEntries,
  type AsbabNuzulEntry,
} from "@/lib/graphUtils";
import {
  AUTHENTICITY_COLORS,
  formatBookNumber,
  formatBookOptionLabel,
  getBookShortName,
  normalizeHadithQuery,
} from "@/lib/hadith";
import { NODE_COLORS, TEXTS } from "@/lib/i18n";
import VerificationBadge from "./VerificationBadge";

type ListTab = "surahs" | "bukhari" | "concepts" | "asbab";
type ConceptCategory = "all" | "concept" | "root" | "figure";

interface AyahRow {
  id: string;
  key: string;
  s: number;
  n: number;
  ar: string;
  tr: string;
  en: string;
}

interface ListViewProps {
  graph: FirmamentGraphData;
  verses: VersesMap | null;
  booksIndex: HadithBooksIndex | null;
  hadithNodes: GraphNode[];
  bookChunks: Record<number, HadithBookChunk>;
  bookLoading: Record<number, boolean>;
  bookErrors: Record<number, string | null>;
  onRequestBookChunk: (bookNo: number, forceRetry?: boolean) => void;
  locale: Locale;
  revelationFilter: RevelationFilter;
  onRevelationChange: (rev: RevelationFilter) => void;
  surahFilter: number | null;
  onSurahFilterChange: (surah: number | null) => void;
  selectedNodeId: string | null;
  onSelectNode: (id: string) => void;
}

const FIGURE_TYPES = new Set(["person", "nation", "place", "story"]);
const CONCEPT_TYPES = new Set(["concept", "root", "person", "nation", "place", "story"]);

const TYPE_LABELS: Record<string, { tr: string; en: string }> = {
  concept: { tr: "Kavram", en: "Concept" },
  root: { tr: "Kök", en: "Root" },
  person: { tr: "Şahıs", en: "Figure" },
  nation: { tr: "Kavim", en: "Nation" },
  place: { tr: "Mekân", en: "Place" },
  story: { tr: "Kıssa", en: "Story" },
};

const BUKHARI_PAGE_SIZE = 14;
const CONCEPT_PAGE_SIZE = 60;
const AYAH_SEARCH_PAGE_SIZE = 120;

function surahHaystack(s: SurahMeta): string {
  return normalizeHadithQuery(
    `${s.number} ${s.nameTr} ${s.nameEn} ${s.nameAr} ${s.meaningTr} ${s.meaningEn}`
  );
}

export default function ListView({
  graph,
  verses,
  booksIndex,
  hadithNodes,
  bookChunks,
  bookLoading,
  bookErrors,
  onRequestBookChunk,
  locale,
  revelationFilter,
  onRevelationChange,
  surahFilter,
  onSurahFilterChange,
  selectedNodeId,
  onSelectNode,
}: ListViewProps) {
  const t = TEXTS[locale];
  const [tab, setTab] = useState<ListTab>("surahs");
  const [query, setQuery] = useState("");
  const deferredQuery = useDeferredValue(query);
  const normalizedQuery = useMemo(
    () => normalizeHadithQuery(deferredQuery),
    [deferredQuery]
  );

  const [expandedSurahs, setExpandedSurahs] = useState<Set<number>>(
    () => new Set(surahFilter != null ? [surahFilter] : [])
  );
  const [ayahLimit, setAyahLimit] = useState(AYAH_SEARCH_PAGE_SIZE);
  const [openBookNo, setOpenBookNo] = useState<number | null>(null);
  const [bookPages, setBookPages] = useState<Record<number, number>>({});
  const [conceptCategory, setConceptCategory] =
    useState<ConceptCategory>("all");
  const [conceptLimit, setConceptLimit] = useState(CONCEPT_PAGE_SIZE);

  useEffect(() => {
    if (surahFilter != null) {
      setExpandedSurahs((prev) => {
        if (prev.has(surahFilter)) return prev;
        const next = new Set(prev);
        next.add(surahFilter);
        return next;
      });
    }
  }, [surahFilter]);

  useEffect(() => {
    setAyahLimit(AYAH_SEARCH_PAGE_SIZE);
  }, [normalizedQuery, revelationFilter, surahFilter]);

  useEffect(() => {
    setConceptLimit(CONCEPT_PAGE_SIZE);
  }, [normalizedQuery, conceptCategory]);

  // ── Surahs & Ayahs ──────────────────────────────────────────────────────
  const ayahRowsBySurah = useMemo(() => {
    const map = new Map<number, AyahRow[]>();
    if (verses) {
      for (const key of Object.keys(verses)) {
        const v = verses[key];
        let list = map.get(v.s);
        if (!list) {
          list = [];
          map.set(v.s, list);
        }
        list.push({
          id: `a:${v.s}:${v.n}`,
          key,
          s: v.s,
          n: v.n,
          ar: v.ar,
          tr: v.tr,
          en: v.en,
        });
      }
    } else {
      for (const node of graph.nodes) {
        if (node.type !== "ayah") continue;
        const s = node.surah ?? Number(node.id.split(":")[1]);
        const n = node.ayah ?? Number(node.id.split(":")[2]);
        if (!Number.isFinite(s) || !Number.isFinite(n)) continue;
        let list = map.get(s);
        if (!list) {
          list = [];
          map.set(s, list);
        }
        list.push({
          id: node.id,
          key: node.key ?? `${s}:${n}`,
          s,
          n,
          ar: node.nameAr,
          tr: node.descTr ?? "",
          en: node.descEn ?? "",
        });
      }
    }
    for (const list of map.values()) list.sort((a, b) => a.n - b.n);
    return map;
  }, [verses, graph.nodes]);

  const filteredSurahs = useMemo(() => {
    return graph.surahs
      .filter((s) => {
        if (revelationFilter !== "all" && s.rev !== revelationFilter)
          return false;
        if (surahFilter != null && s.number !== surahFilter) return false;
        return true;
      })
      .sort((a, b) => a.number - b.number);
  }, [graph.surahs, revelationFilter, surahFilter]);

  const surahSearchGroups = useMemo(() => {
    if (!normalizedQuery) return null;
    const metaMatches = new Set<number>();
    for (const s of filteredSurahs) {
      if (surahHaystack(s).includes(normalizedQuery)) metaMatches.add(s.number);
    }
    const matchedAyahsBySurah = new Map<number, AyahRow[]>();
    for (const s of filteredSurahs) {
      const rows = ayahRowsBySurah.get(s.number);
      if (!rows) continue;
      for (const row of rows) {
        const hay = normalizeHadithQuery(
          `${row.s}:${row.n} ${row.ar} ${row.tr} ${row.en}`
        );
        if (!hay.includes(normalizedQuery)) continue;
        let list = matchedAyahsBySurah.get(s.number);
        if (!list) {
          list = [];
          matchedAyahsBySurah.set(s.number, list);
        }
        list.push(row);
      }
    }

    let remaining = ayahLimit;
    let truncated = false;
    const groups: {
      surah: SurahMeta;
      ayahs: AyahRow[];
      metaMatchOnly: boolean;
    }[] = [];

    for (const s of filteredSurahs) {
      const matched = matchedAyahsBySurah.get(s.number) ?? [];
      const metaMatch = metaMatches.has(s.number);
      if (!metaMatch && matched.length === 0) continue;
      if (remaining <= 0) {
        truncated = true;
        break;
      }
      let shown = matched;
      const metaMatchOnly = metaMatch && matched.length === 0;
      if (metaMatchOnly) {
        shown = ayahRowsBySurah.get(s.number) ?? [];
      }
      if (shown.length > remaining) {
        shown = shown.slice(0, remaining);
        truncated = true;
      }
      remaining -= shown.length;
      groups.push({ surah: s, ayahs: shown, metaMatchOnly });
    }
    return { groups, truncated };
  }, [normalizedQuery, filteredSurahs, ayahRowsBySurah, ayahLimit]);

  const toggleSurah = (surahNo: number) => {
    setExpandedSurahs((prev) => {
      const next = new Set(prev);
      if (next.has(surahNo)) next.delete(surahNo);
      else next.add(surahNo);
      return next;
    });
  };

  // ── Sahih al-Bukhari ────────────────────────────────────────────────────
  const books = useMemo(() => {
    if (!booksIndex) return [];
    const all = Object.values(booksIndex).sort((a, b) => a.bookNo - b.bookNo);
    if (!normalizedQuery) return all;
    return all.filter((b) => {
      const hay = normalizeHadithQuery(
        `${b.bookNo} ${b.bookNameTr} ${b.bookNameEn} ${getBookShortName(b, locale)}`
      );
      return hay.includes(normalizedQuery);
    });
  }, [booksIndex, normalizedQuery, locale]);

  const openBookHadiths = useMemo(() => {
    if (openBookNo == null) return [];
    let list = hadithNodes
      .filter((n) => n.type === "hadith" && n.hadithRef?.bookNo === openBookNo)
      .sort(
        (a, b) =>
          (a.hadithRef?.hadithNo ?? 0) - (b.hadithRef?.hadithNo ?? 0)
      );
    if (normalizedQuery) {
      const chunk = bookChunks[openBookNo] ?? null;
      list = list.filter((n) => {
        const ref = n.hadithRef;
        const text = chunk?.texts[n.id];
        const hay = normalizeHadithQuery(
          `${ref?.reference ?? ""} ${ref?.hadithNo ?? ""} ${n.nameTr} ${n.nameEn} ${
            text?.turkishText ?? ""
          } ${text?.englishText ?? ""}`
        );
        return hay.includes(normalizedQuery);
      });
    }
    return list;
  }, [openBookNo, hadithNodes, normalizedQuery, bookChunks]);

  const openBookPage = openBookNo != null ? bookPages[openBookNo] ?? 0 : 0;
  const openBookTotalPages = Math.max(
    1,
    Math.ceil(openBookHadiths.length / BUKHARI_PAGE_SIZE)
  );
  const safeBookPage = Math.min(openBookPage, openBookTotalPages - 1);
  const openBookPageHadiths = openBookHadiths.slice(
    safeBookPage * BUKHARI_PAGE_SIZE,
    safeBookPage * BUKHARI_PAGE_SIZE + BUKHARI_PAGE_SIZE
  );
  const openBookChunk = openBookNo != null ? bookChunks[openBookNo] ?? null : null;
  const openBookLoading =
    openBookNo != null && Boolean(bookLoading[openBookNo]);
  const openBookError =
    openBookNo != null ? bookErrors[openBookNo] ?? null : null;

  const toggleBook = (bookNo: number) => {
    const next = openBookNo === bookNo ? null : bookNo;
    setOpenBookNo(next);
    if (
      next != null &&
      !bookChunks[next] &&
      !bookLoading[next] &&
      !bookErrors[next]
    ) {
      onRequestBookChunk(next);
    }
  };

  const changeBookPage = (bookNo: number, page: number) => {
    setBookPages((prev) => ({ ...prev, [bookNo]: page }));
  };

  // ── Concepts, Roots & Figures ───────────────────────────────────────────
  // Grouped sections keep the three different frequency/connection metrics
  // legible: concepts & figures by graph connections, roots by ayah frequency.
  const conceptSections = useMemo(() => {
    const seen = new Set<string>();
    const matched: GraphNode[] = [];
    for (const node of graph.nodes) {
      if (!CONCEPT_TYPES.has(node.type) || seen.has(node.id)) continue;
      seen.add(node.id);
      if (normalizedQuery) {
        const hay = normalizeHadithQuery(
          `${node.nameTr} ${node.nameEn} ${node.nameAr} ${node.descTr ?? ""} ${
            node.descEn ?? ""
          } ${(node.aliases ?? []).join(" ")}`
        );
        if (!hay.includes(normalizedQuery)) continue;
      }
      matched.push(node);
    }
    const byConnections = (a: GraphNode, b: GraphNode) => {
      if (b.deg !== a.deg) return b.deg - a.deg;
      const occ = (b.occCount ?? 0) - (a.occCount ?? 0);
      if (occ !== 0) return occ;
      return a.id.localeCompare(b.id);
    };
    const byFrequency = (a: GraphNode, b: GraphNode) => {
      const occ = (b.occCount ?? 0) - (a.occCount ?? 0);
      if (occ !== 0) return occ;
      if (b.deg !== a.deg) return b.deg - a.deg;
      return a.id.localeCompare(b.id);
    };
    const defs = [
      {
        id: "concept" as const,
        label: t.listConcepts,
        items: matched
          .filter((n) => n.type === "concept")
          .sort(byConnections),
      },
      {
        id: "root" as const,
        label: t.listRoots,
        items: matched.filter((n) => n.type === "root").sort(byFrequency),
      },
      {
        id: "figure" as const,
        label: t.listFigures,
        items: matched
          .filter((n) => FIGURE_TYPES.has(n.type))
          .sort(byConnections),
      },
    ];
    return defs
      .filter((s) => conceptCategory === "all" || conceptCategory === s.id)
      .filter((s) => s.items.length > 0);
  }, [graph.nodes, conceptCategory, normalizedQuery, t.listConcepts, t.listRoots, t.listFigures]);

  const conceptTotal = useMemo(
    () => conceptSections.reduce((sum, s) => sum + s.items.length, 0),
    [conceptSections]
  );

  // ── Asbab al-Nuzul ──────────────────────────────────────────────────────
  const asbabEntries = useMemo(() => {
    const entries = collectAsbabNuzulEntries(
      graph.nodes,
      graph.edges,
      locale
    );
    if (!normalizedQuery) return entries;
    return entries.filter((entry) => {
      const verse = verses?.[entry.ayah.key ?? ""];
      const hay = normalizeHadithQuery(
        `${entry.ayahLabel} ${entry.hadithLabel} ${entry.edge.tr} ${
          entry.edge.en
        } ${entry.hadith.hadithRef?.reference ?? ""} ${
          verse?.ar ?? ""
        } ${verse?.tr ?? ""} ${verse?.en ?? ""}`
      );
      return hay.includes(normalizedQuery);
    });
  }, [graph.nodes, graph.edges, locale, normalizedQuery, verses]);

  const bookCount = booksIndex ? Object.keys(booksIndex).length : 22;

  const renderAyahRow = (row: AyahRow) => {
    const selected = selectedNodeId === row.id;
    const translation = locale === "tr" ? row.tr : row.en;
    return (
      <button
        key={row.id}
        type="button"
        onClick={() => onSelectNode(row.id)}
        className={`w-full rounded-lg border px-3 py-2 text-left transition ${
          selected
            ? "border-amber-300/70 bg-amber-400/15"
            : "border-white/8 bg-white/[0.025] hover:border-amber-300/40 hover:bg-amber-400/[0.08]"
        }`}
      >
        <div className="flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold text-amber-200/90">
            <span className="rounded border border-amber-300/25 bg-amber-400/10 px-1.5 py-0.5">
              {row.s}:{row.n}
            </span>
          </span>
          <ChevronRight className="h-3 w-3 shrink-0 text-slate-500" />
        </div>
        {row.ar && (
          <p
            dir="rtl"
            className="font-arabic mt-1.5 text-right text-[17px] leading-relaxed text-amber-50/90"
          >
            {row.ar}
          </p>
        )}
        {translation && (
          <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-300">
            {translation}
          </p>
        )}
      </button>
    );
  };

  const renderSurahHeader = (s: SurahMeta, expanded: boolean, queryMode: boolean) => {
    const selectedSurah = selectedNodeId === `s:${s.number}`;
    return (
      <div key={s.number} className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={() => {
            if (!queryMode) toggleSurah(s.number);
          }}
          aria-expanded={queryMode ? true : expanded}
          className={`flex min-w-0 flex-1 items-center gap-2.5 rounded-xl px-2.5 py-2 text-left transition ${
            selectedSurah
              ? "bg-amber-400/10"
              : "hover:bg-white/[0.045]"
          }`}
        >
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-amber-300/25 bg-amber-400/10 font-mono text-xs font-bold text-amber-200">
            {s.number}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-1.5">
              <span className="truncate text-[13px] font-semibold text-slate-100">
                {locale === "tr" ? s.nameTr : s.nameEn}
              </span>
              <span
                className={`shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wide ${
                  s.rev === "meccan"
                    ? "border-amber-300/35 bg-amber-400/10 text-amber-200"
                    : "border-cyan-300/35 bg-cyan-400/10 text-cyan-200"
                }`}
              >
                {s.rev === "meccan" ? t.meccan : t.medinan}
              </span>
              <span className="shrink-0 rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[9px] text-slate-300">
                {t.nuzulOrder} #{s.nuzul}
              </span>
            </span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[10px] text-slate-400">
              <span className="font-arabic text-[13px] text-amber-200/70" dir="rtl">
                {s.nameAr}
              </span>
              <span className="truncate">
                • {locale === "tr" ? s.meaningTr : s.meaningEn}
              </span>
              <span>
                • {s.ayahCount} {t.listAyahCount}
              </span>
            </span>
          </span>
          {!queryMode && (
            <span className="shrink-0 text-slate-400">
              {expanded ? (
                <ChevronDown className="h-3.5 w-3.5" />
              ) : (
                <ChevronRight className="h-3.5 w-3.5" />
              )}
            </span>
          )}
        </button>
        <button
          type="button"
          onClick={() => onSelectNode(`s:${s.number}`)}
          title={t.listInspectSurah}
          aria-label={`${t.listInspectSurah}: ${locale === "tr" ? s.nameTr : s.nameEn}`}
          className="shrink-0 rounded-lg border border-white/10 bg-white/5 p-1.5 text-slate-300 transition hover:border-amber-300/50 hover:bg-amber-400/10 hover:text-amber-100"
        >
          <BookOpen className="h-3.5 w-3.5" />
        </button>
      </div>
    );
  };

  const renderConceptCard = (node: GraphNode) => {
    const selected = selectedNodeId === node.id;
    const color = NODE_COLORS[node.type];
    const typeLabel =
      TYPE_LABELS[node.type]?.[locale] ?? t.nodeTypes[node.type];
    const metric =
      node.type === "root"
        ? `${node.occCount ?? 0} ${t.listOccurrences}`
        : `${node.deg} ${t.listConnections}`;
    const desc = locale === "tr" ? node.descTr : node.descEn;
    return (
      <button
        key={node.id}
        type="button"
        onClick={() => onSelectNode(node.id)}
        className={`flex w-full items-start gap-2.5 rounded-xl border px-3 py-2 text-left transition ${
          selected
            ? "border-amber-300/60 bg-amber-400/12"
            : "border-white/8 bg-slate-950/50 hover:border-white/20 hover:bg-white/[0.055]"
        }`}
      >
        <span
          className="mt-1 h-2.5 w-2.5 shrink-0 rounded-full"
          style={{
            backgroundColor: color,
            boxShadow: `0 0 8px ${color}66`,
          }}
        />
        <span className="min-w-0 flex-1">
          <span className="flex flex-wrap items-center gap-1.5">
            <span className="truncate text-[12px] font-semibold text-slate-100">
              {locale === "tr" ? node.nameTr : node.nameEn}
            </span>
            <span
              className="shrink-0 rounded-full border px-1.5 py-0.5 text-[9px] font-medium"
              style={{
                borderColor: `${color}44`,
                backgroundColor: `${color}14`,
                color,
              }}
            >
              {typeLabel}
            </span>
          </span>
          {node.nameAr && node.type !== "root" && (
            <span
              className="font-arabic mt-0.5 block text-[13px] text-amber-200/65"
              dir="rtl"
            >
              {node.nameAr}
            </span>
          )}
          {desc && (
            <span className="mt-0.5 line-clamp-1 block text-[10px] leading-snug text-slate-400">
              {desc}
            </span>
          )}
          <span className="mt-1 flex items-center gap-1 font-mono text-[9px] text-slate-500">
            <Link2 className="h-2.5 w-2.5" />
            {metric}
          </span>
        </span>
        <ExternalLink className="mt-0.5 h-3 w-3 shrink-0 text-slate-600" />
      </button>
    );
  };

  return (
    <div className="relative z-10 flex min-h-0 w-full flex-1 flex-col bg-[#040711] text-slate-100">
      <div className="mx-auto flex min-h-0 w-full max-w-5xl flex-1 flex-col px-3 pb-2 pt-3">
        {/* Local list search */}
        <div className="relative shrink-0">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.listSearchPlaceholder}
            aria-label={t.listSearchPlaceholder}
            className="w-full rounded-xl border border-white/12 bg-white/[0.045] py-2.5 pl-9 pr-9 text-base text-slate-100 outline-none placeholder:text-slate-500 focus:border-amber-300/55 sm:text-sm"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              aria-label={locale === "tr" ? "Aramayı temizle" : "Clear search"}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-slate-400 hover:bg-white/10 hover:text-white"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>

        {/* Tabs */}
        <div
          role="tablist"
          aria-label={t.viewList}
          className="no-scrollbar mt-2.5 flex shrink-0 items-center gap-1.5 overflow-x-auto pb-1"
        >
          {(
            [
              { id: "surahs", label: t.listTabSurahs, Icon: BookOpen },
              {
                id: "bukhari",
                label: `${t.listTabBukhari} (${bookCount} ${t.listBooksSuffix})`,
                Icon: Library,
              },
              { id: "concepts", label: t.listTabConcepts, Icon: Layers },
              { id: "asbab", label: t.listTabAsbab, Icon: Sparkles },
            ] as { id: ListTab; label: string; Icon: typeof BookOpen }[]
          ).map(({ id, label, Icon }) => {
            const active = tab === id;
            return (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => setTab(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 text-[11px] font-semibold transition ${
                  active
                    ? "border-amber-300/60 bg-amber-400/20 text-amber-100"
                    : "border-white/10 bg-white/[0.035] text-slate-300 hover:border-white/20 hover:bg-white/[0.07]"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            );
          })}
        </div>

        {/* Scrollable content */}
        <div className="mt-2 min-h-0 flex-1 overflow-y-auto pb-40 pr-0.5">
          {/* ── Tab 1: Surahs & Ayahs ───────────────────────────────────── */}
          {tab === "surahs" && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(["all", "meccan", "medinan"] as RevelationFilter[]).map(
                  (rv) => (
                    <button
                      key={rv}
                      type="button"
                      onClick={() => onRevelationChange(rv)}
                      className={`rounded-full border px-2.5 py-1 text-[10px] font-medium transition ${
                        revelationFilter === rv
                          ? "border-cyan-300/60 bg-cyan-400/15 text-cyan-100"
                          : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10"
                      }`}
                    >
                      {rv === "all"
                        ? t.showAll
                        : rv === "meccan"
                          ? t.meccan
                          : t.medinan}
                    </button>
                  )
                )}
                {surahFilter != null && (
                  <button
                    type="button"
                    onClick={() => onSurahFilterChange(null)}
                    className="rounded-full border border-amber-300/40 bg-amber-400/10 px-2.5 py-1 text-[10px] font-medium text-amber-100 transition hover:bg-amber-400/20"
                  >
                    {locale === "tr"
                      ? `Sure ${surahFilter} filtresi`
                      : `Surah ${surahFilter} filter`}{" "}
                    <span aria-hidden>×</span>
                  </button>
                )}
                <span className="ml-auto text-[10px] text-slate-500">
                  {normalizedQuery
                    ? `${surahSearchGroups?.groups.length ?? 0} ${
                        locale === "tr" ? "sure" : "surahs"
                      }`
                    : `${filteredSurahs.length} ${
                        locale === "tr" ? "sure" : "surahs"
                      }`}
                </span>
              </div>

              {surahSearchGroups ? (
                surahSearchGroups.groups.length === 0 ? (
                  <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-6 text-center text-xs text-slate-400">
                    {t.listNoMatches}
                  </div>
                ) : (
                  <>
                    {surahSearchGroups.groups.map(({ surah, ayahs }) => (
                      <div
                        key={`q-${surah.number}`}
                        className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/60"
                      >
                        {renderSurahHeader(surah, true, true)}
                        <div className="space-y-1.5 border-t border-white/8 p-2">
                          {ayahs.length > 0 ? (
                            ayahs.map(renderAyahRow)
                          ) : (
                            <p className="px-2 py-1 text-[10px] text-slate-500">
                              {locale === "tr"
                                ? "Bu surede eşleşen ayet yok — sure başlığı eşleşti."
                                : "No matching ayah in this surah — the surah title matched."}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                    {surahSearchGroups.truncated && (
                      <button
                        type="button"
                        onClick={() =>
                          setAyahLimit((n) => n + AYAH_SEARCH_PAGE_SIZE)
                        }
                        className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-amber-200 transition hover:bg-white/10"
                      >
                        {t.listShowMore}
                      </button>
                    )}
                  </>
                )
              ) : filteredSurahs.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-6 text-center text-xs text-slate-400">
                  {t.listNoMatches}
                </div>
              ) : (
                filteredSurahs.map((s) => {
                  const expanded = expandedSurahs.has(s.number);
                  const rows = expanded
                    ? ayahRowsBySurah.get(s.number) ?? []
                    : [];
                  return (
                    <div
                      key={s.number}
                      className="overflow-hidden rounded-2xl border border-white/8 bg-slate-950/50"
                    >
                      {renderSurahHeader(s, expanded, false)}
                      {expanded && (
                        <div className="space-y-1.5 border-t border-white/8 p-2">
                          {rows.length > 0 ? (
                            rows.map(renderAyahRow)
                          ) : (
                            <p className="px-2 py-2 text-[11px] text-slate-500">
                              {t.loadingVerses}
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ── Tab 2: Sahih al-Bukhari ─────────────────────────────────── */}
          {tab === "bukhari" && (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2 px-1 text-[10px] text-slate-400">
                <span>
                  {locale === "tr"
                    ? `${bookCount} kitap • ${hadithNodes.length.toLocaleString(
                        "tr-TR"
                      )} rivayet`
                    : `${bookCount} books • ${hadithNodes.length.toLocaleString(
                        "en-US"
                      )} narrations`}
                </span>
                <span className="hidden sm:inline">
                  {locale === "tr"
                    ? "Metinler yalnızca açılan kitap için yüklenir"
                    : "Texts load only for the opened book"}
                </span>
              </div>

              {!booksIndex ? (
                <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-4 py-4 text-xs text-slate-400">
                  <Loader2 className="h-4 w-4 animate-spin text-emerald-300" />
                  <span>{t.hadithLoadingIndex}</span>
                </div>
              ) : books.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-6 text-center text-xs text-slate-400">
                  {t.listNoMatches}
                </div>
              ) : (
                books.map((book) => {
                  const open = openBookNo === book.bookNo;
                  const chunk = bookChunks[book.bookNo] ?? null;
                  const loading =
                    open && Boolean(bookLoading[book.bookNo]);
                  const error = open
                    ? bookErrors[book.bookNo] ?? null
                    : null;
                  const label = formatBookOptionLabel(book, locale);
                  const page =
                    bookPages[book.bookNo] != null
                      ? Math.min(
                          bookPages[book.bookNo],
                          Math.max(
                            1,
                            Math.ceil(
                              (open ? openBookHadiths.length : 0) /
                                BUKHARI_PAGE_SIZE
                            )
                          ) - 1
                        )
                      : 0;
                  const totalPages = Math.max(
                    1,
                    Math.ceil(
                      (open ? openBookHadiths.length : 0) / BUKHARI_PAGE_SIZE
                    )
                  );
                  const rows = open
                    ? openBookHadiths.slice(
                        page * BUKHARI_PAGE_SIZE,
                        page * BUKHARI_PAGE_SIZE + BUKHARI_PAGE_SIZE
                      )
                    : [];
                  return (
                    <div
                      key={book.bookNo}
                      className={`overflow-hidden rounded-2xl border transition ${
                        open
                          ? "border-emerald-300/35 bg-emerald-950/20"
                          : "border-white/8 bg-slate-950/50"
                      }`}
                    >
                      <button
                        type="button"
                        onClick={() => toggleBook(book.bookNo)}
                        aria-expanded={open}
                        title={label}
                        className="flex w-full items-center gap-2.5 px-3 py-2.5 text-left transition hover:bg-white/[0.04]"
                      >
                        <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-emerald-300/25 bg-emerald-400/10 font-mono text-[11px] font-bold text-emerald-200">
                          {formatBookNumber(book.bookNo)}
                        </span>
                        <span className="min-w-0 flex-1">
                          <span className="block truncate text-[13px] font-semibold text-slate-100">
                            {getBookShortName(book, locale)}
                          </span>
                          <span className="block truncate text-[10px] text-slate-400">
                            {locale === "tr"
                              ? book.bookNameTr
                              : book.bookNameEn}
                          </span>
                        </span>
                        <span className="shrink-0 rounded-full border border-emerald-300/25 bg-emerald-400/10 px-2 py-0.5 font-mono text-[10px] text-emerald-200">
                          {book.hadithCount}
                        </span>
                        <span className="shrink-0 text-slate-400">
                          {open ? (
                            <ChevronDown className="h-3.5 w-3.5" />
                          ) : (
                            <ChevronRight className="h-3.5 w-3.5" />
                          )}
                        </span>
                      </button>

                      {open && (
                        <div className="space-y-2 border-t border-white/8 p-2.5">
                          {(loading || error) && (
                            <div
                              className={`flex items-center justify-between gap-2 rounded-lg border px-2.5 py-2 text-[10px] ${
                                error
                                  ? "border-rose-400/30 bg-rose-500/10 text-rose-200"
                                  : "border-white/10 bg-white/[0.03] text-slate-300"
                              }`}
                            >
                              <span className="flex items-center gap-1.5">
                                {error ? (
                                  <AlertTriangle className="h-3 w-3 shrink-0 text-rose-300" />
                                ) : (
                                  <Loader2 className="h-3 w-3 shrink-0 animate-spin text-emerald-300" />
                                )}
                                <span>
                                  {error
                                    ? t.bookExplorerError
                                    : t.bookExplorerLoading}
                                </span>
                              </span>
                              {error && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    onRequestBookChunk(book.bookNo, true)
                                  }
                                  className="inline-flex shrink-0 items-center gap-1 rounded-md border border-rose-300/40 bg-rose-400/10 px-1.5 py-0.5 font-medium text-rose-100 transition hover:bg-rose-400/20"
                                >
                                  <RefreshCw className="h-2.5 w-2.5" />
                                  {t.retry}
                                </button>
                              )}
                            </div>
                          )}

                          {rows.length === 0 && !loading && !error ? (
                            <p className="px-1 py-1 text-[11px] text-slate-400">
                              {t.bookExplorerEmpty}
                            </p>
                          ) : (
                            rows.map((hadith) => {
                              const ref = hadith.hadithRef;
                              if (!ref) return null;
                              const textEntry = chunk?.texts[hadith.id] ?? null;
                              const snippet = textEntry
                                ? locale === "tr"
                                  ? textEntry.turkishText
                                  : textEntry.englishText
                                : "";
                              const authColor =
                                AUTHENTICITY_COLORS[ref.authenticity];
                              const selected = selectedNodeId === hadith.id;
                              return (
                                <button
                                  key={hadith.id}
                                  type="button"
                                  onClick={() => onSelectNode(hadith.id)}
                                  className={`w-full rounded-lg border px-2.5 py-2 text-left transition ${
                                    selected
                                      ? "border-emerald-300/60 bg-emerald-400/15"
                                      : "border-white/8 bg-white/[0.03] hover:border-emerald-300/45 hover:bg-emerald-400/[0.08]"
                                  }`}
                                >
                                  <div className="flex items-center justify-between gap-2">
                                    <span className="flex min-w-0 items-center gap-1.5">
                                      <span
                                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                                        style={{ backgroundColor: authColor }}
                                      />
                                      <span className="shrink-0 font-mono text-[10px] font-semibold text-emerald-200">
                                        #{ref.hadithNo}
                                      </span>
                                      <span className="truncate text-[9px] text-slate-500">
                                        {ref.reference}
                                      </span>
                                    </span>
                                    <ChevronRight className="h-3 w-3 shrink-0 text-slate-500" />
                                  </div>
                                  {snippet ? (
                                    <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-slate-300">
                                      {snippet}
                                    </p>
                                  ) : (
                                    <p className="mt-1 flex items-center gap-1 text-[10px] text-slate-500">
                                      {loading ? (
                                        <>
                                          <Loader2 className="h-2.5 w-2.5 animate-spin" />
                                          {t.hadithLoading}
                                        </>
                                      ) : (
                                        locale === "tr"
                                          ? "Metni incelemek için tıklayın"
                                          : "Click to inspect the text"
                                      )}
                                    </p>
                                  )}
                                </button>
                              );
                            })
                          )}

                          {openBookHadiths.length > 0 && totalPages > 1 && (
                            <div className="flex items-center justify-between gap-2 pt-0.5">
                              <button
                                type="button"
                                disabled={page <= 0}
                                onClick={() =>
                                  changeBookPage(book.bookNo, Math.max(0, page - 1))
                                }
                                className="inline-flex items-center gap-0.5 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-medium text-slate-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
                              >
                                <ChevronLeft className="h-3 w-3" />
                                {t.bookExplorerPrev}
                              </button>
                              <span className="font-mono text-[9px] text-slate-400">
                                {t.bookExplorerPage} {page + 1}/{totalPages}
                              </span>
                              <button
                                type="button"
                                disabled={page >= totalPages - 1}
                                onClick={() =>
                                  changeBookPage(
                                    book.bookNo,
                                    Math.min(totalPages - 1, page + 1)
                                  )
                                }
                                className="inline-flex items-center gap-0.5 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-medium text-slate-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
                              >
                                {t.bookExplorerNext}
                                <ChevronRight className="h-3 w-3" />
                              </button>
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          )}

          {/* ── Tab 3: Concepts, Roots & Figures ────────────────────────── */}
          {tab === "concepts" && (
            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-1.5">
                {(
                  [
                    { id: "all", label: t.listAll },
                    { id: "concept", label: t.listConcepts },
                    { id: "root", label: t.listRoots },
                    { id: "figure", label: t.listFigures },
                  ] as { id: ConceptCategory; label: string }[]
                ).map(({ id, label }) => (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setConceptCategory(id)}
                    className={`rounded-full border px-2.5 py-1 text-[10px] font-medium transition ${
                      conceptCategory === id
                        ? "border-amber-300/60 bg-amber-400/20 text-amber-100"
                        : "border-white/10 bg-white/[0.03] text-slate-300 hover:bg-white/10"
                    }`}
                  >
                    {label}
                  </button>
                ))}
                <span className="ml-auto text-[10px] text-slate-500">
                  {conceptTotal}
                </span>
              </div>

              {conceptSections.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-6 text-center text-xs text-slate-400">
                  {t.listNoMatches}
                </div>
              ) : (
                conceptSections.map((section) => {
                  const visible = section.items.slice(0, conceptLimit);
                  const hidden = section.items.length - visible.length;
                  return (
                    <section key={section.id} className="space-y-1.5 pt-1">
                      <div className="flex items-center justify-between px-1">
                        <h3 className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                          {section.label}
                        </h3>
                        <span className="rounded-full border border-white/10 bg-white/5 px-1.5 py-0.5 font-mono text-[9px] text-slate-400">
                          {section.items.length}
                        </span>
                      </div>
                      <div className="grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                        {visible.map(renderConceptCard)}
                      </div>
                      {hidden > 0 && (
                        <button
                          type="button"
                          onClick={() =>
                            setConceptLimit((n) => n + CONCEPT_PAGE_SIZE)
                          }
                          className="w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-xs font-medium text-amber-200 transition hover:bg-white/10"
                        >
                          {t.listShowMore} ({hidden})
                        </button>
                      )}
                    </section>
                  );
                })
              )}
            </div>
          )}

          {/* ── Tab 4: Asbab al-Nuzul ───────────────────────────────────── */}
          {tab === "asbab" && (
            <div className="space-y-2">
              <p className="rounded-xl border border-amber-300/20 bg-amber-400/[0.05] px-3 py-2 text-[10px] leading-snug text-amber-100/75">
                {t.listAsbabHint}
              </p>
              {asbabEntries.length === 0 ? (
                <div className="rounded-xl border border-white/10 bg-white/[0.03] px-4 py-6 text-center text-xs text-slate-400">
                  {normalizedQuery ? t.listNoMatches : t.listAsbabEmpty}
                </div>
              ) : (
                <>
                  <div className="hidden grid-cols-2 gap-2 px-1 text-[10px] font-semibold uppercase tracking-wider text-slate-500 sm:grid">
                    <span>{locale === "tr" ? "Ayet" : "Ayah"}</span>
                    <span>{locale === "tr" ? "Rivayet" : "Narration"}</span>
                  </div>
                  {asbabEntries.map((entry: AsbabNuzulEntry) => {
                    const verse = verses?.[entry.ayah.key ?? ""];
                    const ayahSelected = selectedNodeId === entry.ayah.id;
                    const hadithSelected = selectedNodeId === entry.hadith.id;
                    const hadithRef = entry.hadith.hadithRef;
                    return (
                      <div
                        key={`${entry.edge.s}-${entry.edge.t}-${entry.edge.kind}`}
                        className="grid grid-cols-1 gap-2 rounded-2xl border border-white/8 bg-slate-950/50 p-2 sm:grid-cols-2"
                      >
                        <button
                          type="button"
                          onClick={() => onSelectNode(entry.ayah.id)}
                          className={`rounded-xl border p-2.5 text-left transition ${
                            ayahSelected
                              ? "border-amber-300/60 bg-amber-400/12"
                              : "border-white/8 bg-white/[0.025] hover:border-amber-300/40 hover:bg-amber-400/[0.07]"
                          }`}
                        >
                          <span className="flex items-center justify-between gap-2">
                            <span className="rounded border border-amber-300/25 bg-amber-400/10 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-amber-200">
                              {entry.ayahLabel}
                            </span>
                            <ChevronRight className="h-3 w-3 shrink-0 text-slate-500" />
                          </span>
                          {entry.ayah.nameAr && (
                            <p
                              dir="rtl"
                              className="font-arabic mt-1.5 text-right text-[15px] leading-relaxed text-amber-50/85"
                            >
                              {entry.ayah.nameAr}
                            </p>
                          )}
                          {verse && (
                            <p className="mt-1 line-clamp-2 text-[10px] leading-snug text-slate-300">
                              {locale === "tr" ? verse.tr : verse.en}
                            </p>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={() => onSelectNode(entry.hadith.id)}
                          className={`rounded-xl border p-2.5 text-left transition ${
                            hadithSelected
                              ? "border-emerald-300/60 bg-emerald-400/12"
                              : "border-white/8 bg-white/[0.025] hover:border-emerald-300/45 hover:bg-emerald-400/[0.07]"
                          }`}
                        >
                          <span className="flex flex-wrap items-center justify-between gap-1.5">
                            <span className="inline-flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-emerald-100">
                              <Library className="h-3 w-3 shrink-0 text-emerald-300" />
                              <span className="truncate">
                                {hadithRef?.reference ?? entry.hadithLabel}
                              </span>
                            </span>
                            <VerificationBadge
                              status={entry.edge.verificationStatus}
                              locale={locale}
                            />
                          </span>
                          <p className="mt-1.5 text-[10px] leading-snug text-slate-300">
                            {locale === "tr" ? entry.edge.tr : entry.edge.en}
                          </p>
                          {hadithRef && (
                            <p className="mt-1 text-[9px] text-slate-500">
                              {locale === "tr" ? "Kitap" : "Book"}{" "}
                              {formatBookNumber(hadithRef.bookNo)} ·{" "}
                              {locale === "tr"
                                ? hadithRef.bookNameTr
                                : hadithRef.bookNameEn}{" "}
                              · #{hadithRef.hadithNo}
                            </p>
                          )}
                        </button>
                      </div>
                    );
                  })}
                </>
              )}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
