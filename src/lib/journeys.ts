import type {
  GraphEdge,
  GraphNode,
  Locale,
  SupplementaryHadith,
} from "@/types/firmament";
import { EDGE_KIND_PRIORITY } from "./hadith";

export type JourneyEra = "meccan" | "medinan";

export interface SiretMilestoneDef {
  id: string;
  year: number;
  era: JourneyEra;
  placeTr: string;
  placeEn: string;
  titleTr: string;
  titleEn: string;
  descTr: string;
  descEn: string;
  /**
   * Candidate `a:surah:ayah` anchors. The resolver picks the strongest node
   * actually present in the merged graph (most directly linked hadiths, then
   * most Quranic connections), preserving candidate order on ties.
   */
  ayahCandidates: string[];
  /** Maximum supplementary hadiths shown for this milestone (default 6). */
  maxHadiths?: number;
}

export interface SiretJourneyDef {
  id: string;
  shortLabelTr: string;
  shortLabelEn: string;
  titleTr: string;
  titleEn: string;
  descTr: string;
  descEn: string;
  milestones: SiretMilestoneDef[];
}

/**
 * Phase 25 — flagship chronological Guided Journey ("Sîret & Nübüvvet Yolu").
 * Seven verified milestone anchors trace the 23-year prophetic mission from
 * the First Revelation (610, Mecca) to the Completion of the Religion (632,
 * Farewell Pilgrimage), bridging the Meccan gold ring and the Medinan blue
 * ring of the 3D Firmament.
 */
export const SIRET_JOURNEY: SiretJourneyDef = {
  id: "j:siret_yolu",
  shortLabelTr: "Sîret Yolu (610–632)",
  shortLabelEn: "Prophetic Journey (610–632)",
  titleTr: "Sîret Yolu: İlk Vahiyden Kemâle (23 Yıl)",
  titleEn: "Prophetic Journey: From First Revelation to Completion",
  descTr:
    "İlk vahiyden Vedâ Haccı'na uzanan 23 yıllık nübüvvet hattı: Mekkî altın halkadan Medenî mavi halkaya yedi doğrulanmış Kur'an durağı ve onlara bağlı Sahih-i Buhârî rivayetleri.",
  descEn:
    "The 23-year prophetic mission from the First Revelation to the Farewell Pilgrimage: seven verified Quranic stations and their supporting Sahih al-Bukhari narrations, bridging the Meccan gold ring to the Medinan blue ring.",
  milestones: [
    {
      id: "first_revelation",
      year: 610,
      era: "meccan",
      placeTr: "Mekke · Hira",
      placeEn: "Mecca · Hira",
      titleTr: "İlk Vahiy",
      titleEn: "First Revelation",
      descTr:
        "Hira Mağarası'nda inen ilk ayetlerle vahiy başladı: «Yaratan Rabbinin adıyla oku!»",
      descEn:
        "The revelation begins in the Cave of Hira: “Recite in the name of your Lord who created.”",
      ayahCandidates: ["a:96:1"],
    },
    {
      id: "open_proclamation",
      year: 613,
      era: "meccan",
      placeTr: "Mekke",
      placeEn: "Mecca",
      titleTr: "Açıktan Tebliğ",
      titleEn: "Open Proclamation",
      descTr:
        "Üç yıllık gizli davetin ardından tebliğ açığa çıktı; en yakın akrabalar uyarıldı.",
      descEn:
        "After three years of quiet invitation, the call became public and the closest kin were warned.",
      ayahCandidates: ["a:26:214", "a:15:94"],
    },
    {
      id: "isra_mirac",
      year: 620,
      era: "meccan",
      placeTr: "Mekke · Kudüs",
      placeEn: "Mecca · Jerusalem",
      titleTr: "İsrâ ve Mi'râc",
      titleEn: "Night Journey & Ascension",
      descTr:
        "Hz. Peygamber bir gece Mescid-i Harâm'dan Mescid-i Aksâ'ya yürütüldü ve göklere yükseltildi.",
      descEn:
        "The Prophet was taken by night from al-Masjid al-Haram to al-Masjid al-Aqsa and ascended.",
      ayahCandidates: ["a:17:1"],
    },
    {
      id: "hijra",
      year: 622,
      era: "medinan",
      placeTr: "Sevr → Medine",
      placeEn: "Thawr → Madinah",
      titleTr: "Hicret",
      titleEn: "Migration to Madinah",
      descTr:
        "Sevr Mağarası'ndaki üç günün ardından Mekke'den Medine'ye hicret; Mekkî dönemden Medenî döneme dönüm noktası.",
      descEn:
        "After three days in the Cave of Thawr, the migration from Mecca to Madinah marks the Meccan-to-Medinan turning point.",
      ayahCandidates: ["a:9:40"],
    },
    {
      id: "qiblah",
      year: 623,
      era: "medinan",
      placeTr: "Medine",
      placeEn: "Madinah",
      titleTr: "Kıble Değişikliği",
      titleEn: "Change of Qiblah",
      descTr:
        "Kıble Mescid-i Aksâ'dan Mescid-i Harâm'a, Kâbe'ye çevrildi.",
      descEn:
        "The qiblah was turned from al-Masjid al-Aqsa to the Sacred Mosque, the Ka'bah.",
      ayahCandidates: ["a:2:144"],
    },
    {
      id: "badr",
      year: 624,
      era: "medinan",
      placeTr: "Medine · Bedir",
      placeEn: "Madinah · Badr",
      titleTr: "Bedir ve Furkân",
      titleEn: "Battle of Badr",
      descTr:
        "Bedir'de mü'minler az sayıda iken meleklerle desteklendi; hak ile bâtıl birbirinden ayrıldı.",
      descEn:
        "At Badr the believers, though few, were reinforced with angels; truth was distinguished from falsehood.",
      ayahCandidates: ["a:8:9", "a:3:123"],
    },
    {
      id: "completion",
      year: 632,
      era: "medinan",
      placeTr: "Vedâ Haccı · Arafat",
      placeEn: "Farewell Pilgrimage · Arafat",
      titleTr: "Dinin Kemâli",
      titleEn: "Completion of the Religion",
      descTr:
        "Vedâ Haccı'nda Arafat'ta inen ayetle din kemâle erdirildi ve nimet tamamlandı.",
      descEn:
        "At Arafat during the Farewell Pilgrimage, the verse declared the religion perfected and the favor completed.",
      ayahCandidates: ["a:5:3"],
    },
  ],
};

export interface ResolvedJourneyStep {
  order: number;
  milestone: SiretMilestoneDef;
  node: GraphNode;
  supplementaryHadiths: SupplementaryHadith[];
}

export interface JourneyCanvasMilestone {
  nodeId: string;
  order: number;
  titleTr: string;
  titleEn: string;
  era: JourneyEra;
}

/** Minimal journey state consumed by the 3D Firmament canvas. */
export interface JourneyCanvasState {
  activeNodeId: string;
  /** Supporting hadith node ids for the active milestone only. */
  supportIds: string[];
  /** All resolved milestones in chronological order. */
  milestones: JourneyCanvasMilestone[];
}

export function getJourneyEraLabel(era: JourneyEra, locale: Locale): string {
  if (locale === "tr") return era === "meccan" ? "Mekkî" : "Medenî";
  return era === "meccan" ? "Meccan" : "Medinan";
}

export function formatJourneyBadge(
  milestone: Pick<SiretMilestoneDef, "year" | "era">,
  locale: Locale
): string {
  return `${milestone.year} · ${getJourneyEraLabel(milestone.era, locale)}`;
}

const JOURNEY_EDGE_KINDS = new Set(["asbab_nuzul", "explains", "confirms"]);

function isJourneyHadithEdge(edge: GraphEdge): boolean {
  return Boolean(
    edge.kind && edge.l === "hadith" && JOURNEY_EDGE_KINDS.has(edge.kind)
  );
}

/**
 * Choose the strongest available `a:surah:ayah` node among a milestone's
 * candidates. Directly linked hadiths weigh most (they power the journey's
 * supporting evidence cards and 3D arcs), followed by Quranic connections.
 */
function pickStrongestAyah(
  candidates: string[],
  nodesById: Map<string, GraphNode>,
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>
): GraphNode | null {
  let best: GraphNode | null = null;
  let bestScore = -1;

  for (const candidateId of candidates) {
    const node = nodesById.get(candidateId);
    if (!node || node.type !== "ayah") continue;
    let hadithLinks = 0;
    let quranLinks = 0;
    for (const { neighbor, edge } of adjacency.get(candidateId) ?? []) {
      if (isJourneyHadithEdge(edge)) {
        const hadith = nodesById.get(neighbor);
        if (hadith?.type === "hadith") hadithLinks++;
      } else if (edge.l !== "hadith") {
        const other = nodesById.get(neighbor);
        if (other && other.type !== "hadith" && other.type !== "narrator") {
          quranLinks++;
        }
      }
    }
    // asbab_nuzul is the strongest kind of evidence, so give it an extra nudge.
    let asbabBonus = 0;
    for (const { neighbor, edge } of adjacency.get(candidateId) ?? []) {
      if (edge.kind === "asbab_nuzul" && nodesById.get(neighbor)?.type === "hadith") {
        asbabBonus += 1;
      }
    }
    const score = hadithLinks * 3 + asbabBonus * 2 + quranLinks;
    if (score > bestScore) {
      best = node;
      bestScore = score;
    }
  }
  return best;
}

const VERIFICATION_RANK: Record<string, number> = {
  curated: 0,
  cross_verified: 1,
  machine_linked: 2,
};

/**
 * Collect the supplementary Sahih al-Bukhari narrations directly attached to
 * an ayah via `asbab_nuzul` → `explains` → `confirms`, preserving that
 * evidence order. Within a kind, curated / cross-verified links come first,
 * then hadith number for a stable reading order.
 */
function collectJourneyHadiths(
  ayahId: string,
  nodesById: Map<string, GraphNode>,
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>,
  maxHadiths: number
): SupplementaryHadith[] {
  const out: SupplementaryHadith[] = [];
  const seen = new Set<string>();

  for (const { neighbor, edge } of adjacency.get(ayahId) ?? []) {
    if (!isJourneyHadithEdge(edge)) continue;
    const hadithNode = nodesById.get(neighbor);
    if (!hadithNode || hadithNode.type !== "hadith") continue;
    if (seen.has(hadithNode.id)) continue;
    seen.add(hadithNode.id);
    out.push({ node: hadithNode, edge });
  }

  out.sort((a, b) => {
    const kindA = a.edge.kind ?? "explains";
    const kindB = b.edge.kind ?? "explains";
    const priorityA = EDGE_KIND_PRIORITY[kindA] ?? 9;
    const priorityB = EDGE_KIND_PRIORITY[kindB] ?? 9;
    if (priorityA !== priorityB) return priorityA - priorityB;

    const verifyA = VERIFICATION_RANK[a.edge.verificationStatus ?? ""] ?? 3;
    const verifyB = VERIFICATION_RANK[b.edge.verificationStatus ?? ""] ?? 3;
    if (verifyA !== verifyB) return verifyA - verifyB;

    const numA = a.node.hadithRef?.hadithNo ?? Number.MAX_SAFE_INTEGER;
    const numB = b.node.hadithRef?.hadithNo ?? Number.MAX_SAFE_INTEGER;
    if (numA !== numB) return numA - numB;
    return a.node.id.localeCompare(b.node.id);
  });

  return out.slice(0, maxHadiths);
}

/**
 * Resolve the Sîret journey against the merged runtime graph. Missing
 * candidate nodes are skipped gracefully; every other milestone resolves to
 * its strongest `a:surah:ayah` node with its supporting hadiths attached.
 */
export function resolveSiretJourney(
  nodesById: Map<string, GraphNode>,
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>
): ResolvedJourneyStep[] {
  const steps: ResolvedJourneyStep[] = [];
  for (const milestone of SIRET_JOURNEY.milestones) {
    const node = pickStrongestAyah(
      milestone.ayahCandidates,
      nodesById,
      adjacency
    );
    if (!node) continue;
    steps.push({
      order: steps.length + 1,
      milestone,
      node,
      supplementaryHadiths: collectJourneyHadiths(
        node.id,
        nodesById,
        adjacency,
        milestone.maxHadiths ?? 6
      ),
    });
  }
  return steps;
}
