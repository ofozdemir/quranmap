"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, Sparkles, Wand2, X } from "lucide-react";
import type {
  FirmamentGraphData,
  HadithSearchIndex,
  Locale,
  VersesMap,
} from "@/types/firmament";
import { isAsbabNuzulQuery, searchFirmament } from "@/lib/graphUtils";
import { getNodeColorHex } from "@/lib/hadith";
import { parseAndRunSmartQuery, type SmartQueryResult } from "@/lib/smartQuery";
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
  const inputRef = useRef<HTMLInputElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const t = TEXTS[locale];

  const smartPreview = useMemo(() => {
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
      graph.edges
    );
  }, [query, graph.nodes, graph.edges, verses, locale, hadithSearch, isAsbabQuery]);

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
    if (smartPreview) {
      onRunSmartQuery(smartPreview);
      setOpen(false);
    } else if (results.length > 0) {
      onSelect(results[0].node.id);
      setOpen(false);
    }
  };

  const examples = locale === "tr" ? SMART_EXAMPLES_TR : SMART_EXAMPLES_EN;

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

      {open && query.trim().length === 0 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 rounded-xl border border-white/15 bg-slate-950/95 p-3 shadow-2xl backdrop-blur-xl">
          <div className="mb-2 flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wider text-amber-300/90">
            <Wand2 className="h-3.5 w-3.5" />
            <span>
              {locale === "tr" ? "Akıllı Keşif Örnekleri" : "Smart Discovery Prompts"}
            </span>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {examples.map((ex) => (
              <button
                key={ex}
                type="button"
                onClick={() => {
                  setQuery(ex);
                  onRequestHadithSearch();
                  const res = parseAndRunSmartQuery(
                    ex,
                    graph,
                    verses,
                    rootVerseIndex,
                    locale,
                    hadithSearch
                  );
                  if (res) {
                    onRunSmartQuery(res);
                    setOpen(false);
                  }
                }}
                className="rounded-full border border-white/15 bg-white/5 px-2.5 py-1 text-[11px] text-slate-200 transition hover:border-amber-300/50 hover:bg-amber-400/15 hover:text-amber-100"
              >
                {ex}
              </button>
            ))}
          </div>
        </div>
      )}

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-xl border border-white/15 bg-slate-950/95 p-1.5 shadow-2xl backdrop-blur-xl">
          {smartPreview && (
            <button
              type="button"
              onClick={() => {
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
              {t.noResults}
            </div>
          ) : (
            results.map((hit) => {
              const n = hit.node;
              const dotColor = getNodeColorHex(n);
              const nodeName = locale === "tr" ? n.nameTr : n.nameEn;
              const isSpecial = Boolean(hit.badge || hit.pairLabel);
              return (
                <button
                  key={`${n.id}-${hit.pairLabel ?? ""}`}
                  type="button"
                  onClick={() => {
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
        </div>
      )}
    </div>
  );
}
