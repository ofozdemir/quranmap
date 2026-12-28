"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronDown,
  History,
  Search,
  SlidersHorizontal,
  Sparkles,
  Trash2,
  Wand2,
  X,
} from "lucide-react";
import type {
  FirmamentGraphData,
  HadithSearchIndex,
  Locale,
  SearchFilters,
  SearchNodeTypeFilter,
  SearchPeriodFilter,
  VersesMap,
} from "@/types/firmament";
import {
  isAsbabNuzulQuery,
  searchFirmament,
} from "@/lib/graphUtils";
import { getNodeColorHex } from "@/lib/hadith";
import {
  filterSmartQueryResult,
  parseAndRunSmartQuery,
  type SmartQueryResult,
} from "@/lib/smartQuery";
import { TEXTS } from "@/lib/i18n";

interface SearchBarProps {
  graph: FirmamentGraphData;
  verses: VersesMap | null;
  rootVerseIndex: Map<string, string[]> | null;
  hadithSearch: HadithSearchIndex | null;
  hadithSearchLoading: boolean;
  onRequestHadithSearch: () => void;
  locale: Locale;
  onSelect: (nodeId: string) => void;
  onRunSmartQuery: (result: SmartQueryResult) => void;
  onClearHighlight: () => void;
}

const RECENT_SEARCHES_KEY = "quran_firmament_recent_searches";
const MAX_RECENT_SEARCHES = 6;

const SMART_EXAMPLES_TR = [
  "Namazı açıklayan hadisler",
  "Buhârî'nin 2:255 ile bağlantısı",
  "Sabır ve şükür",
  "Secde ayetleri",
  "30. cüz",
  "Âdem'den Muhammed'e bağ kur",
];

const SMART_EXAMPLES_EN = [
  "Hadiths explaining prayer",
  "Bukhari links to 2:255",
  "Patience and gratitude",
  "Prostration verses",
  "Juz 30",
  "Connect Adam to Muhammad",
];

const EMPTY_FILTERS: SearchFilters = {
  period: "all",
  nodeType: "all",
  surah: null,
};

export default function SearchBar({
  graph,
  verses,
  rootVerseIndex,
  hadithSearch,
  hadithSearchLoading,
  onRequestHadithSearch,
  locale,
  onSelect,
  onRunSmartQuery,
  onClearHighlight,
}: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [filters, setFilters] = useState<SearchFilters>(EMPTY_FILTERS);
  const [recentSearches, setRecentSearches] = useState<string[]>([]);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const t = TEXTS[locale];

  const nodesById = useMemo(
    () => new Map(graph.nodes.map((n) => [n.id, n])),
    [graph.nodes]
  );

  // Restore recent searches from localStorage after mount (SSR-safe).
  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
      if (!raw) return;
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        const cleaned = parsed
          .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
          .map((v) => v.trim().slice(0, 120))
          .slice(0, MAX_RECENT_SEARCHES);
        setRecentSearches(cleaned);
      }
    } catch {
      // Ignore storage/parse failures (private mode, corrupted value).
    }
  }, []);

  const rememberSearch = (raw: string) => {
    const term = raw.trim().replace(/\s+/g, " ");
    if (!term) return;
    setRecentSearches((prev) => {
      const lower = term.toLocaleLowerCase(locale);
      const next = [
        term,
        ...prev.filter((item) => item.toLocaleLowerCase(locale) !== lower),
      ].slice(0, MAX_RECENT_SEARCHES);
      try {
        window.localStorage.setItem(
          RECENT_SEARCHES_KEY,
          JSON.stringify(next)
        );
      } catch {
        // Storage can be unavailable; keep in-memory history anyway.
      }
      return next;
    });
  };

  const clearRecentSearches = () => {
    setRecentSearches([]);
    try {
      window.localStorage.removeItem(RECENT_SEARCHES_KEY);
    } catch {
      // Ignore storage failures.
    }
  };

  const rawSmartPreview = useMemo(() => {
    if (query.trim().length < 3) return null;
    return parseAndRunSmartQuery(
      query,
      graph,
      verses,
      rootVerseIndex,
      locale,
      hadithSearch
    );
  }, [query, graph, verses, rootVerseIndex, locale, hadithSearch]);

  const smartPreview = useMemo(
    () =>
      filterSmartQueryResult(rawSmartPreview, nodesById, filters, locale),
    [rawSmartPreview, nodesById, filters, locale]
  );

  const isAsbabQuery = useMemo(
    () => isAsbabNuzulQuery(query),
    [query]
  );

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return searchFirmament(
      query,
      graph.nodes,
      verses,
      locale,
      isAsbabQuery ? 64 : 16,
      hadithSearch,
      graph.edges,
      filters
    );
  }, [
    query,
    graph.nodes,
    graph.edges,
    verses,
    locale,
    hadithSearch,
    isAsbabQuery,
    filters,
  ]);

  // '/' shortcut to focus search, Esc to close
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (
        e.key === "/" &&
        document.activeElement?.tagName !== "INPUT" &&
        document.activeElement?.tagName !== "TEXTAREA"
      ) {
        e.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
        onRequestHadithSearch();
      } else if (e.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onRequestHadithSearch]);

  // Outside click closes dropdown
  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (boxRef.current && !boxRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    rememberSearch(trimmed);
    if (smartPreview) {
      onRunSmartQuery(smartPreview);
      setOpen(false);
    } else if (results.length > 0) {
      onSelect(results[0].node.id);
      setOpen(false);
    }
  };

  const examples = locale === "tr" ? SMART_EXAMPLES_TR : SMART_EXAMPLES_EN;

  const periodOptions: { value: SearchPeriodFilter; label: string }[] = [
    { value: "all", label: locale === "tr" ? "Tümü" : "All" },
    { value: "meccan", label: locale === "tr" ? "Mekkî" : "Meccan" },
    { value: "medinan", label: locale === "tr" ? "Medenî" : "Medinan" },
  ];

  const nodeTypeOptions: { value: SearchNodeTypeFilter; label: string }[] = [
    { value: "all", label: locale === "tr" ? "Tümü" : "All" },
    { value: "ayah", label: locale === "tr" ? "Ayet" : "Verse" },
    { value: "hadith", label: locale === "tr" ? "Hadis" : "Hadith" },
    { value: "concept", label: locale === "tr" ? "Kavram" : "Concept" },
    { value: "root", label: locale === "tr" ? "Kök" : "Root" },
    {
      value: "figure",
      label: locale === "tr" ? "Şahsiyet / Kıssa" : "Figure / Story",
    },
  ];

  const selectedSurah =
    filters.surah != null
      ? graph.surahs.find((s) => s.number === filters.surah) ?? null
      : null;

  const activeFilterCount =
    (filters.period !== "all" ? 1 : 0) +
    (filters.nodeType !== "all" ? 1 : 0) +
    (filters.surah != null ? 1 : 0);

  const filterSummaryParts: string[] = [];
  if (filters.period !== "all") {
    filterSummaryParts.push(
      filters.period === "meccan"
        ? locale === "tr"
          ? "Mekkî"
          : "Meccan"
        : locale === "tr"
          ? "Medenî"
          : "Medinan"
    );
  }
  if (filters.nodeType !== "all") {
    filterSummaryParts.push(
      nodeTypeOptions.find((o) => o.value === filters.nodeType)?.label ??
        filters.nodeType
    );
  }
  if (selectedSurah) {
    filterSummaryParts.push(
      `${selectedSurah.number}. ${
        locale === "tr" ? selectedSurah.nameTr : selectedSurah.nameEn
      }`
    );
  }

  const resetFilters = () => setFilters(EMPTY_FILTERS);

  const runExample = (ex: string) => {
    setQuery(ex);
    rememberSearch(ex);
    onRequestHadithSearch();
    const raw = parseAndRunSmartQuery(
      ex,
      graph,
      verses,
      rootVerseIndex,
      locale,
      hadithSearch
    );
    const res = filterSmartQueryResult(raw, nodesById, filters, locale);
    if (res) {
      onRunSmartQuery(res);
      setOpen(false);
    }
  };

  return (
    <div ref={boxRef} className="relative w-full max-w-md">
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 shadow-lg backdrop-blur-xl transition focus-within:border-amber-300/60 focus-within:bg-slate-950/90"
      >
        <Search className="h-4 w-4 shrink-0 text-amber-300/80" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => {
            setOpen(true);
            onRequestHadithSearch();
          }}
          onChange={(e) => {
            const next = e.target.value;
            setQuery(next);
            if (next === "") onClearHighlight();
            setOpen(true);
            onRequestHadithSearch();
          }}
          placeholder={t.searchPlaceholder}
          className="w-full bg-transparent text-xs text-slate-100 placeholder-slate-400 outline-none sm:text-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              onClearHighlight();
              inputRef.current?.focus();
            }}
            className="rounded-md p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </form>

      {open && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-xl border border-white/15 bg-slate-950/95 shadow-2xl backdrop-blur-xl">
          {/* Collapsible advanced filter chip bar */}
          <div className="border-b border-white/10">
            <button
              type="button"
              onClick={() => setFiltersOpen((v) => !v)}
              aria-expanded={filtersOpen}
              aria-controls="omni-search-filter-panel"
              className="flex w-full items-center gap-2 px-3 py-2 text-left transition hover:bg-white/[0.04]"
            >
              <SlidersHorizontal className="h-3.5 w-3.5 shrink-0 text-amber-300/80" />
              <span className="shrink-0 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                {locale === "tr" ? "Filtreler" : "Filters"}
              </span>
              {activeFilterCount > 0 && (
                <span className="shrink-0 rounded-full border border-amber-300/40 bg-amber-400/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-amber-200">
                  {activeFilterCount}
                </span>
              )}
              {filterSummaryParts.length > 0 && (
                <span className="min-w-0 flex-1 truncate text-[10px] text-slate-400">
                  {filterSummaryParts.join(" · ")}
                </span>
              )}
              <ChevronDown
                className={`ml-auto h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
                  filtersOpen ? "rotate-180" : ""
                }`}
              />
            </button>

            {filtersOpen && (
              <div
                id="omni-search-filter-panel"
                className="space-y-2 border-t border-white/10 px-3 py-2.5"
              >
                <div className="flex items-start gap-2">
                  <span className="w-14 shrink-0 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {locale === "tr" ? "Dönem" : "Period"}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {periodOptions.map((opt) => {
                      const active = filters.period === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setFilters((prev) => ({
                              ...prev,
                              period: opt.value,
                            }))
                          }
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                            active
                              ? "border-amber-300/60 bg-amber-400/20 text-amber-100"
                              : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-start gap-2">
                  <span className="w-14 shrink-0 pt-1 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                    {locale === "tr" ? "Tür" : "Type"}
                  </span>
                  <div className="flex flex-wrap gap-1">
                    {nodeTypeOptions.map((opt) => {
                      const active = filters.nodeType === opt.value;
                      return (
                        <button
                          key={opt.value}
                          type="button"
                          aria-pressed={active}
                          onClick={() =>
                            setFilters((prev) => ({
                              ...prev,
                              nodeType: opt.value,
                            }))
                          }
                          className={`rounded-full border px-2 py-0.5 text-[10px] font-medium transition ${
                            active
                              ? "border-cyan-300/60 bg-cyan-400/20 text-cyan-100"
                              : "border-white/10 bg-white/5 text-slate-300 hover:bg-white/10"
                          }`}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <label
                    htmlFor="omni-search-surah-filter"
                    className="w-14 shrink-0 text-[10px] font-semibold uppercase tracking-wider text-slate-400"
                  >
                    {locale === "tr" ? "Sure" : "Surah"}
                  </label>
                  <select
                    id="omni-search-surah-filter"
                    aria-label={
                      locale === "tr" ? "Sureye göre filtrele" : "Filter by surah"
                    }
                    value={filters.surah ?? ""}
                    onChange={(e) =>
                      setFilters((prev) => ({
                        ...prev,
                        surah: e.target.value ? Number(e.target.value) : null,
                      }))
                    }
                    className="min-w-0 flex-1 rounded-lg border border-white/15 bg-slate-900 px-2 py-1 text-[11px] text-slate-100 outline-none focus:border-amber-300/60"
                  >
                    <option value="">
                      {locale === "tr" ? "Tüm Sureler" : "All Surahs"}
                    </option>
                    {graph.surahs.map((s) => (
                      <option key={s.number} value={s.number}>
                        {s.number}. {locale === "tr" ? s.nameTr : s.nameEn}
                      </option>
                    ))}
                  </select>
                  {activeFilterCount > 0 && (
                    <button
                      type="button"
                      onClick={resetFilters}
                      className="shrink-0 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-medium text-slate-300 transition hover:bg-white/10 hover:text-white"
                    >
                      {locale === "tr" ? "Temizle" : "Clear"}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="max-h-96 overflow-y-auto p-1.5">
            {query.trim().length === 0 ? (
              <>
                {recentSearches.length > 0 && (
                  <div className="mb-3">
                    <div className="mb-1.5 flex items-center justify-between gap-2 px-1">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-slate-300">
                        <History className="h-3.5 w-3.5 text-cyan-300/80" />
                        <span>
                          {locale === "tr" ? "Son Aramalar" : "Recent Searches"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={clearRecentSearches}
                        className="inline-flex items-center gap-1 rounded-md px-1.5 py-0.5 text-[10px] text-slate-400 transition hover:bg-white/10 hover:text-slate-200"
                      >
                        <Trash2 className="h-3 w-3" />
                        <span>{locale === "tr" ? "Temizle" : "Clear"}</span>
                      </button>
                    </div>
                    <div className="flex flex-wrap gap-1.5">
                      {recentSearches.map((term) => (
                        <button
                          key={term}
                          type="button"
                          onClick={() => {
                            setQuery(term);
                            onRequestHadithSearch();
                            setOpen(true);
                            inputRef.current?.focus();
                          }}
                          className="max-w-full truncate rounded-full border border-cyan-300/20 bg-cyan-400/[0.07] px-2.5 py-1 text-[11px] text-cyan-100 transition hover:border-cyan-300/50 hover:bg-cyan-400/15"
                        >
                          {term}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="mb-2 flex items-center gap-1.5 px-1 text-[11px] font-semibold uppercase tracking-wider text-amber-300/90">
                  <Wand2 className="h-3.5 w-3.5" />
                  <span>
                    {locale === "tr"
                      ? "Akıllı Keşif Örnekleri"
                      : "Smart Discovery Prompts"}
                  </span>
                </div>
                <div className="flex flex-wrap gap-1.5 px-1 pb-1">
                  {examples.map((ex) => (
                    <button
                      key={ex}
                      type="button"
                      onClick={() => runExample(ex)}
                      className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 transition hover:border-amber-300/50 hover:bg-amber-400/15 hover:text-amber-100"
                    >
                      {ex}
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <>
                {smartPreview && (
                  <button
                    type="button"
                    onClick={() => {
                      rememberSearch(query);
                      onRunSmartQuery(smartPreview);
                      setOpen(false);
                    }}
                    className="mb-1.5 flex w-full items-center gap-2.5 rounded-lg border border-cyan-400/40 bg-gradient-to-r from-cyan-500/15 to-amber-500/10 px-3 py-2 text-left transition hover:brightness-110"
                  >
                    <Sparkles className="h-4 w-4 shrink-0 text-cyan-300" />
                    <div className="min-w-0 flex-1">
                      <div className="text-xs font-semibold text-cyan-100">
                        {isAsbabQuery
                          ? locale === "tr"
                            ? "Tüm Sebeb-i Nüzulleri 3D'de Vurgula"
                            : "Highlight all Asbab al-Nuzul in 3D"
                          : `${locale === "tr" ? "Akıllı Keşif:" : "Smart Query:"} ${smartPreview.title}`}
                      </div>
                      <div className="text-[11px] text-slate-300">
                        {smartPreview.kind === "connect"
                          ? locale === "tr"
                            ? "3D uzayda bağlantı yolunu çiz (Enter)"
                            : "Trace 3D connection path (Enter)"
                          : smartPreview.subtitle}
                      </div>
                    </div>
                  </button>
                )}

                {hadithSearchLoading && (
                  <div className="px-3 pb-1.5 pt-1 text-[10px] text-amber-200/80">
                    {t.hadithLoadingIndex}
                  </div>
                )}

                {results.length === 0 && !smartPreview ? (
                  <div className="px-3 py-4 text-center text-xs text-slate-400">
                    <div>{t.noResults}</div>
                    {activeFilterCount > 0 && (
                      <div className="mt-1 text-[10px] text-slate-500">
                        {locale === "tr"
                          ? "Etkin filtreler sonuçları daraltıyor olabilir."
                          : "Active filters may be narrowing the results."}
                      </div>
                    )}
                  </div>
                ) : (
                  results.map((hit) => {
                    const n = hit.node;
                    const dotColor = getNodeColorHex(n);
                    const nodeName =
                      locale === "tr" ? n.nameTr : n.nameEn;
                    const isSpecial = Boolean(hit.badge || hit.pairLabel);
                    return (
                      <button
                        key={`${n.id}-${hit.pairLabel ?? ""}`}
                        type="button"
                        onClick={() => {
                          rememberSearch(query);
                          onSelect(n.id);
                          setOpen(false);
                        }}
                        className="flex w-full items-start gap-2.5 rounded-lg px-2.5 py-2 text-left transition hover:bg-white/10"
                      >
                        <span
                          className="mt-1.5 h-2.5 w-2.5 shrink-0 rounded-full shadow-sm"
                          style={{ backgroundColor: dotColor }}
                        />
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="truncate text-xs font-semibold text-slate-100 sm:text-sm">
                              {hit.pairLabel ?? nodeName}
                            </span>
                            {isSpecial && hit.badge ? (
                              <span className="shrink-0 rounded border border-amber-300/35 bg-amber-400/15 px-1.5 py-0.5 text-[10px] font-semibold text-amber-200">
                                {hit.badge}
                              </span>
                            ) : (
                              <span className="shrink-0 rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-300">
                                {t.nodeTypes[n.type]}
                              </span>
                            )}
                          </div>
                          {isSpecial && (
                            <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-300">
                              <span className="truncate">{nodeName}</span>
                              <span className="shrink-0 rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-400">
                                {t.nodeTypes[n.type]}
                              </span>
                            </div>
                          )}
                          {hit.snippet && (
                            <p className="mt-0.5 line-clamp-1 text-[11px] text-slate-400">
                              {hit.snippet}
                            </p>
                          )}
                        </div>
                      </button>
                    );
                  })
                )}
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
