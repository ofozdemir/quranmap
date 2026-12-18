"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import { Search, X } from "lucide-react";
import type { GraphNode, Locale, VersesMap } from "@/types/firmament";
import { searchFirmament } from "@/lib/graphUtils";
import { AYAH_MEDINAN_COLOR, NODE_COLORS, TEXTS } from "@/lib/i18n";

interface SearchBarProps {
  nodes: GraphNode[];
  verses: VersesMap | null;
  locale: Locale;
  onSelect: (nodeId: string) => void;
}

export default function SearchBar({
  nodes,
  verses,
  locale,
  onSelect,
}: SearchBarProps) {
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const boxRef = useRef<HTMLDivElement | null>(null);
  const t = TEXTS[locale];

  const results = useMemo(() => {
    if (!query.trim()) return [];
    return searchFirmament(query, nodes, verses, locale, 18);
  }, [query, nodes, verses, locale]);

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
      } else if (e.key === "Escape") {
        setOpen(false);
        inputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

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

  return (
    <div ref={boxRef} className="relative w-full max-w-md">
      <div className="flex items-center gap-2 rounded-xl border border-white/15 bg-slate-950/75 px-3 py-2 shadow-lg backdrop-blur-xl transition focus-within:border-amber-300/60 focus-within:bg-slate-950/90">
        <Search className="h-4 w-4 shrink-0 text-amber-300/80" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onFocus={() => setOpen(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          placeholder={t.searchPlaceholder}
          className="w-full bg-transparent text-xs text-slate-100 placeholder-slate-400 outline-none sm:text-sm"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              inputRef.current?.focus();
            }}
            className="rounded-md p-0.5 text-slate-400 hover:bg-white/10 hover:text-white"
            aria-label="Clear search"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {open && query.trim().length > 0 && (
        <div className="absolute left-0 right-0 top-full z-50 mt-2 max-h-96 overflow-y-auto rounded-xl border border-white/15 bg-slate-950/95 p-1.5 shadow-2xl backdrop-blur-xl">
          {results.length === 0 ? (
            <div className="px-3 py-4 text-center text-xs text-slate-400">
              {t.noResults}
            </div>
          ) : (
            results.map((hit) => {
              const n = hit.node;
              const dotColor =
                n.type === "ayah" && n.rev === "medinan"
                  ? AYAH_MEDINAN_COLOR
                  : NODE_COLORS[n.type];
              return (
                <button
                  key={n.id}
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
                        {locale === "tr" ? n.nameTr : n.nameEn}
                      </span>
                      <span className="shrink-0 rounded bg-white/5 px-1.5 py-0.5 text-[10px] text-slate-300">
                        {t.nodeTypes[n.type]}
                      </span>
                    </div>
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
