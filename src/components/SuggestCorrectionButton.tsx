"use client";

import React from "react";
import { Flag } from "lucide-react";
import type { GraphNode, Locale } from "@/types/firmament";
import { buildDataCorrectionIssueUrl } from "@/lib/githubIssue";

interface SuggestCorrectionButtonProps {
  node: GraphNode;
  locale: Locale;
}

export default function SuggestCorrectionButton({
  node,
  locale,
}: SuggestCorrectionButtonProps) {
  const href = buildDataCorrectionIssueUrl(node, locale);
  if (!href) return null;

  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      title={
        locale === "tr"
          ? "GitHub üzerinde önceden doldurulmuş düzeltme formu aç (yeni sekme)"
          : "Open a pre-filled correction form on GitHub (new tab)"
      }
      className="inline-flex items-center gap-1.5 rounded-lg border border-white/10 bg-white/[0.03] px-2.5 py-1.5 text-[11px] font-medium text-slate-300 transition hover:border-amber-300/40 hover:bg-amber-400/10 hover:text-amber-100"
    >
      <Flag className="h-3 w-3 shrink-0" />
      <span>{locale === "tr" ? "Düzeltme Öner" : "Suggest Correction"}</span>
    </a>
  );
}
