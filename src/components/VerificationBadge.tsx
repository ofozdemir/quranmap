import React from "react";
import { BadgeCheck, Bot, ShieldCheck } from "lucide-react";
import type { Locale, VerificationStatus } from "@/types/firmament";
import { VERIFICATION_COLORS } from "@/lib/hadith";
import { TEXTS } from "@/lib/i18n";

const VERIFICATION_ICONS: Record<VerificationStatus, React.ComponentType<{ className?: string }>> = {
  curated: ShieldCheck,
  cross_verified: BadgeCheck,
  machine_linked: Bot,
};

interface VerificationBadgeProps {
  status?: VerificationStatus;
  locale: Locale;
  className?: string;
}

/**
 * Subtle indicator distinguishing classically verified references
 * (Fath al-Bari / Tecrid-i Sarih), cross-checked human links, and automated
 * machine links.
 */
export default function VerificationBadge({
  status,
  locale,
  className = "",
}: VerificationBadgeProps) {
  if (!status) return null;
  const t = TEXTS[locale];
  const color = VERIFICATION_COLORS[status];
  const Icon = VERIFICATION_ICONS[status];
  const label = t.verification[status];
  const hint = t.verificationHints[status];

  return (
    <span
      title={hint}
      aria-label={`${label}: ${hint}`}
      className={`inline-flex shrink-0 items-center gap-1 rounded-full border px-1.5 py-0.5 text-[9px] font-medium ${
        status === "machine_linked" ? "border-dashed" : ""
      } ${className}`}
      style={{
        borderColor: `${color}55`,
        backgroundColor: `${color}14`,
        color,
      }}
    >
      <Icon className="h-2.5 w-2.5" />
      <span>{label}</span>
    </span>
  );
}
