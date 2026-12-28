import type { GraphNode, Locale } from "@/types/firmament";
import { GITHUB_REPO_URL } from "./links";

export const DATA_CORRECTION_TEMPLATE = "data-link-correction.yml";

/**
 * Build a pre-filled GitHub issue-form URL for the Data / Link Correction
 * template. Supports ayah and hadith nodes and includes the exact reference,
 * graph node id, current label, and a note inviting link / translation /
 * asbab_nuzul feedback.
 */
export function buildDataCorrectionIssueUrl(
  node: GraphNode,
  locale: Locale
): string | null {
  if (node.type !== "ayah" && node.type !== "hadith") return null;

  const isAyah = node.type === "ayah";
  const ayahRef = node.key ?? (node.surah && node.ayah ? `${node.surah}:${node.ayah}` : "");
  const hadithNo = node.hadithRef?.hadithNo;

  let titleLabel: string;
  let reference: string;
  if (isAyah) {
    titleLabel =
      locale === "tr"
        ? node.nameTr || ayahRef
        : node.nameEn || ayahRef;
    reference = ayahRef;
  } else {
    if (hadithNo == null) return null;
    titleLabel = `Sahih al-Bukhari ${hadithNo}`;
    reference = `Bukhari ${hadithNo}`;
  }

  const currentLabel = locale === "tr" ? node.nameTr : node.nameEn;
  const body =
    locale === "tr"
      ? [
          `Referans: ${reference}`,
          `Düğüm Kimliği: ${node.id}`,
          `Mevcut Etiket: ${currentLabel}`,
          "",
          "Düzeltme türü: [ ] Bağlantı (link)  [ ] Tercüme (translation)  [ ] Sebeb-i Nüzul (asbab_nuzul)",
          "",
          "Lütfen bağlantı, tercüme veya asbab_nuzul ile ilgili düzeltme önerinizi ve varsa kaynağınızı yazın:",
        ].join("\n")
      : [
          `Reference: ${reference}`,
          `Node ID: ${node.id}`,
          `Current label: ${currentLabel}`,
          "",
          "Correction type: [ ] Link  [ ] Translation  [ ] Asbab al-Nuzul",
          "",
          "Please describe your correction for the link, translation, or asbab_nuzul, with a source if possible:",
        ].join("\n");

  const params = new URLSearchParams();
  params.set("template", DATA_CORRECTION_TEMPLATE);
  params.set("title", `[Düzeltme] ${titleLabel}`);
  if (isAyah) {
    params.set("ayah-ref", reference);
  } else {
    params.set("hadith-ref", reference);
  }
  params.set("node-id", node.id);
  params.set("current", body);
  params.set("body", body);

  return `${GITHUB_REPO_URL}/issues/new?${params.toString()}`;
}
