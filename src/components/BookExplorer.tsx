"use client";

import React, { useMemo, useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Library,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type {
  GraphNode,
  HadithBookChunk,
  HadithBooksIndex,
  Locale,
} from "@/types/firmament";
import {
  AUTHENTICITY_COLORS,
  formatBookNumber,
  formatBookOptionLabel,
  getBookShortName,
} from "@/lib/hadith";
import { TEXTS } from "@/lib/i18n";

interface BookExplorerProps {
  locale: Locale;
  booksIndex: HadithBooksIndex | null;
  hadithNodes: GraphNode[];
  bookFilter: number | null;
  onBookFilterChange: (bookNo: number | null) => void;
  bookChunks: Record<number, HadithBookChunk>;
  bookLoading: Record<number, boolean>;
  bookErrors: Record<number, string | null>;
  onRequestBookChunk: (bookNo: number, forceRetry?: boolean) => void;
  onSelectHadith: (id: string) => void;
}

const PAGE_SIZE = 12;

export default function BookExplorer({
  locale,
  booksIndex,
  hadithNodes,
  bookFilter,
  onBookFilterChange,
  bookChunks,
  bookLoading,
  bookErrors,
  onRequestBookChunk,
  onSelectHadith,
}: BookExplorerProps) {
  const t = TEXTS[locale];
  const [open, setOpen] = useState(false);
  const [browseBookNo, setBrowseBookNo] = useState<number | null>(null);
  const [page, setPage] = useState(0);

  const books = useMemo(() => {
    if (!booksIndex) return [];
    return Object.values(booksIndex).sort((a, b) => a.bookNo - b.bookNo);
  }, [booksIndex]);

  const browseBook = useMemo(
    () =>
      browseBookNo != null
        ? books.find((b) => b.bookNo === browseBookNo) ?? null
        : null,
    [books, browseBookNo]
  );

  const bookHadiths = useMemo(() => {
    if (browseBookNo == null) return [];
    return hadithNodes
      .filter(
        (n) => n.type === "hadith" && n.hadithRef?.bookNo === browseBookNo
      )
      .sort(
        (a, b) =>
          (a.hadithRef?.hadithNo ?? 0) - (b.hadithRef?.hadithNo ?? 0)
      );
  }, [browseBookNo, hadithNodes]);

  const totalPages = Math.max(1, Math.ceil(bookHadiths.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const pageHadiths = bookHadiths.slice(
    safePage * PAGE_SIZE,
    safePage * PAGE_SIZE + PAGE_SIZE
  );

  const chunk = browseBookNo != null ? bookChunks[browseBookNo] ?? null : null;
  const loading = browseBookNo != null && Boolean(bookLoading[browseBookNo]);
  const error = browseBookNo != null ? bookErrors[browseBookNo] ?? null : null;

  const openBook = (bookNo: number) => {
    setBrowseBookNo(bookNo);
    setPage(0);
    if (bookFilter !== bookNo) onBookFilterChange(bookNo);
    if (!bookChunks[bookNo] && !bookLoading[bookNo]) {
      onRequestBookChunk(bookNo);
    }
  };

  return (
    <div className="rounded-xl border border-emerald-300/20 bg-emerald-950/20">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-2 px-2.5 py-2 text-left"
      >
        <span className="flex min-w-0 items-center gap-1.5 text-[11px] font-semibold text-emerald-100">
          <Library className="h-3.5 w-3.5 shrink-0 text-emerald-300" />
          <span className="truncate">{t.bookExplorerTitle}</span>
          {browseBook != null && (
            <span className="shrink-0 rounded-full border border-emerald-300/30 bg-emerald-400/10 px-1.5 py-0.5 font-mono text-[9px] text-emerald-200">
              {formatBookNumber(browseBook.bookNo)}
            </span>
          )}
        </span>
        {open ? (
          <ChevronUp className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        ) : (
          <ChevronDown className="h-3.5 w-3.5 shrink-0 text-slate-400" />
        )}
      </button>

      {open && (
        <div className="space-y-2 border-t border-white/10 p-2.5">
          <p className="text-[10px] leading-snug text-slate-400">
            {t.bookExplorerHint}
          </p>

          {books.length === 0 ? (
            <div className="flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1.5 text-[10px] text-slate-400">
              <Loader2 className="h-3 w-3 animate-spin text-emerald-300" />
              <span>{t.hadithLoadingIndex}</span>
            </div>
          ) : browseBook == null ? (
            <div className="grid grid-cols-2 gap-1">
              {books.map((book) => {
                const active = bookFilter === book.bookNo;
                const label = formatBookOptionLabel(book, locale);
                return (
                  <button
                    key={book.bookNo}
                    type="button"
                    onClick={() => openBook(book.bookNo)}
                    title={label}
                    className={`flex items-center justify-between gap-1 rounded-lg border px-2 py-1.5 text-left text-[10px] font-medium transition ${
                      active
                        ? "border-emerald-300/60 bg-emerald-400/20 text-emerald-50"
                        : "border-white/10 bg-white/5 text-slate-200 hover:border-emerald-300/40 hover:bg-emerald-400/10"
                    }`}
                  >
                    <span className="truncate">
                      {formatBookNumber(book.bookNo)} ·{" "}
                      {getBookShortName(book, locale)}
                    </span>
                    <span className="shrink-0 font-mono text-[9px] text-slate-400">
                      {book.hadithCount}
                    </span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setBrowseBookNo(null);
                    setPage(0);
                  }}
                  className="flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-medium text-slate-300 transition hover:bg-white/10"
                >
                  <ChevronLeft className="h-3 w-3" />
                  <span>{t.bookExplorerBackToBooks}</span>
                </button>
                <div className="min-w-0 text-right">
                  <div className="truncate text-[11px] font-semibold text-emerald-100">
                    {formatBookNumber(browseBook.bookNo)} ·{" "}
                    {getBookShortName(browseBook, locale)}
                  </div>
                  <div className="text-[9px] text-slate-400">
                    {browseBook.hadithCount} {t.hadithNumberLabel}
                  </div>
                </div>
              </div>

              <p className="rounded-lg border border-emerald-300/20 bg-emerald-400/[0.06] px-2 py-1.5 text-[10px] leading-snug text-emerald-100/75">
                {t.bookExplorerFlyHint}
              </p>

              {(loading || error) && (
                <div
                  className={`flex items-center justify-between gap-2 rounded-lg border px-2 py-1.5 text-[10px] ${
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
                    <span>{error ? t.bookExplorerError : t.bookExplorerLoading}</span>
                  </span>
                  {error && (
                    <button
                      type="button"
                      onClick={() =>
                        onRequestBookChunk(browseBook.bookNo, true)
                      }
                      className="inline-flex shrink-0 items-center gap-1 rounded-md border border-rose-300/40 bg-rose-400/10 px-1.5 py-0.5 font-medium text-rose-100 transition hover:bg-rose-400/20"
                    >
                      <RefreshCw className="h-2.5 w-2.5" />
                      {t.retry}
                    </button>
                  )}
                </div>
              )}

              {bookHadiths.length === 0 ? (
                <div className="rounded-lg border border-white/10 bg-white/[0.03] px-2 py-2 text-[10px] text-slate-400">
                  {t.bookExplorerEmpty}
                </div>
              ) : (
                <>
                  <div className="space-y-1">
                    {pageHadiths.map((hadith) => {
                      const ref = hadith.hadithRef;
                      if (!ref) return null;
                      const textEntry = chunk?.texts[hadith.id] ?? null;
                      const snippet = textEntry
                        ? locale === "tr"
                          ? textEntry.turkishText
                          : textEntry.englishText
                        : "";
                      const authColor = AUTHENTICITY_COLORS[ref.authenticity];
                      return (
                        <button
                          key={hadith.id}
                          type="button"
                          onClick={() => onSelectHadith(hadith.id)}
                          className="group w-full rounded-lg border border-white/10 bg-white/[0.03] px-2 py-1.5 text-left transition hover:border-emerald-300/45 hover:bg-emerald-400/10"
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
                                {t.bookExplorerInBook} {ref.inBookNo}
                              </span>
                            </span>
                            <ChevronRight className="h-3 w-3 shrink-0 text-slate-500 transition group-hover:text-emerald-200" />
                          </div>
                          {snippet ? (
                            <p className="mt-0.5 line-clamp-2 text-[10px] leading-snug text-slate-300">
                              {snippet}
                            </p>
                          ) : (
                            <p className="mt-0.5 flex items-center gap-1 text-[9px] text-slate-500">
                              <Loader2 className="h-2.5 w-2.5 animate-spin" />
                              {t.hadithLoading}
                            </p>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {totalPages > 1 && (
                    <div className="flex items-center justify-between gap-2 pt-0.5">
                      <button
                        type="button"
                        disabled={safePage <= 0}
                        onClick={() => setPage(Math.max(0, safePage - 1))}
                        className="inline-flex items-center gap-0.5 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-medium text-slate-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        <ChevronLeft className="h-3 w-3" />
                        {t.bookExplorerPrev}
                      </button>
                      <span className="font-mono text-[9px] text-slate-400">
                        {t.bookExplorerPage} {safePage + 1}/{totalPages}
                      </span>
                      <button
                        type="button"
                        disabled={safePage >= totalPages - 1}
                        onClick={() =>
                          setPage(Math.min(totalPages - 1, safePage + 1))
                        }
                        className="inline-flex items-center gap-0.5 rounded-lg border border-white/10 bg-white/5 px-2 py-1 text-[10px] font-medium text-slate-300 transition hover:bg-white/10 disabled:cursor-not-allowed disabled:opacity-35"
                      >
                        {t.bookExplorerNext}
                        <ChevronRight className="h-3 w-3" />
                      </button>
                    </div>
                  )}
                </>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
