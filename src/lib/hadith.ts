import type {
  Authenticity,
  EdgeKind,
  FirmamentGraphData,
  GraphEdge,
  GraphNode,
  HadithMetaData,
  HadithSearchData,
  HadithSearchIndex,
  HadithTextsData,
  NarratorGeneration,
} from "@/types/firmament";
import { AYAH_MEDINAN_COLOR, LAYER_COLORS, NODE_COLORS } from "./i18n";

export const AUTHENTICITY_COLORS: Record<Authenticity, string> = {
  sahih: "#34d399",
  muallak: "#fbbf24",
};

export const NARRATOR_COLOR = "#c4b5fd";

export const EDGE_KIND_COLORS: Record<EdgeKind, string> = {
  asbab_nuzul: "#f59e0b",
  explains: "#38bdf8",
  confirms: "#34d399",
  transmitted_to: "#c084fc",
  related_concept: "#93c5fd",
};

/** Display / ranking order for hadith edges attached to an ayah. */
export const EDGE_KIND_PRIORITY: Record<EdgeKind, number> = {
  asbab_nuzul: 0,
  explains: 1,
  confirms: 2,
  related_concept: 3,
  transmitted_to: 4,
};

export interface EdgeKindStyle {
  color: string;
  opacity: number;
  arcLift: number;
  dashed: boolean;
  dashSize: number;
  gapSize: number;
  /** Draw a wider, dimmer companion arc for a subtle glow. */
  glow: boolean;
  /** Optional companion color for the glow arc (defaults to cool white-blue). */
  glowColor?: string;
}

export const EDGE_KIND_STYLES: Record<EdgeKind, EdgeKindStyle> = {
  asbab_nuzul: {
    color: EDGE_KIND_COLORS.asbab_nuzul,
    opacity: 0.96,
    arcLift: 0.24,
    dashed: false,
    dashSize: 0,
    gapSize: 0,
    glow: true,
    glowColor: "#fb7185",
  },
  explains: {
    color: EDGE_KIND_COLORS.explains,
    opacity: 0.9,
    arcLift: 0.2,
    dashed: false,
    dashSize: 0,
    gapSize: 0,
    glow: true,
  },
  confirms: {
    color: EDGE_KIND_COLORS.confirms,
    opacity: 0.92,
    arcLift: 0.18,
    dashed: true,
    dashSize: 2.2,
    gapSize: 1.5,
    glow: false,
  },
  transmitted_to: {
    color: EDGE_KIND_COLORS.transmitted_to,
    opacity: 0.72,
    arcLift: 0.13,
    dashed: true,
    dashSize: 0.9,
    gapSize: 1.5,
    glow: false,
  },
  related_concept: {
    color: EDGE_KIND_COLORS.related_concept,
    opacity: 0.62,
    arcLift: 0.15,
    dashed: false,
    dashSize: 0,
    gapSize: 0,
    glow: false,
  },
};

export const NARRATOR_GENERATION_ORDER: NarratorGeneration[] = [
  "sahabe",
  "tabiin",
  "etbaut-tabiin",
  "other",
];

export const NARRATOR_GENERATION_COLORS: Record<NarratorGeneration, string> = {
  sahabe: "#fbbf24",
  tabiin: "#c4b5fd",
  "etbaut-tabiin": "#93c5fd",
  other: "#94a3b8",
};

export function getNodeColorHex(node: GraphNode): string {
  if (node.type === "ayah") {
    return node.rev === "medinan" ? AYAH_MEDINAN_COLOR : NODE_COLORS.ayah;
  }
  if (node.type === "hadith") {
    const auth = node.hadithRef?.authenticity;
    return auth ? AUTHENTICITY_COLORS[auth] : NODE_COLORS.hadith;
  }
  if (node.type === "narrator") {
    return NARRATOR_COLOR;
  }
  return NODE_COLORS[node.type] || "#ffffff";
}

export function getEdgeColor(edge: GraphEdge): string {
  if (edge.kind) return EDGE_KIND_COLORS[edge.kind];
  return LAYER_COLORS[edge.l];
}

export function mergeHadithMeta(
  base: FirmamentGraphData,
  meta: HadithMetaData | null
): FirmamentGraphData {
  if (!meta || meta.nodes.length === 0) return base;
  return {
    ...base,
    meta: {
      ...base.meta,
      totalNodes: base.nodes.length + meta.nodes.length,
      totalEdges: base.edges.length + meta.edges.length,
    },
    nodes: [...base.nodes, ...meta.nodes],
    edges: [...base.edges, ...meta.edges],
  };
}

async function fetchJson<T>(url: string): Promise<T> {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status} while loading ${url}`);
  return (await res.json()) as T;
}

export function loadHadithMeta(): Promise<HadithMetaData> {
  return fetchJson<HadithMetaData>("/data/hadith/bukhari-meta.json");
}

let textsPromise: Promise<HadithTextsData> | null = null;

/** Lazy, deduplicated loader for the full hadith texts + narrator biographies. */
export function loadHadithTexts(forceRetry = false): Promise<HadithTextsData> {
  if (forceRetry) textsPromise = null;
  if (!textsPromise) {
    textsPromise = fetchJson<HadithTextsData>("/data/hadith/bukhari-texts.json").catch(
      (err) => {
        textsPromise = null;
        throw err;
      }
    );
  }
  return textsPromise;
}

let searchPromise: Promise<HadithSearchIndex> | null = null;

/** Lazy search index loader; invoked when the omni-search gains focus. */
export function loadHadithSearchIndex(): Promise<HadithSearchIndex> {
  if (!searchPromise) {
    searchPromise = fetchJson<HadithSearchData>("/data/hadith/bukhari-search.json")
      .then((data) => ({
        entries: data.entries.map((e) => ({ ...e, nodeId: e.id })),
        aliases: data.aliases ?? [],
      }))
      .catch((err) => {
        searchPromise = null;
        throw err;
      });
  }
  return searchPromise;
}

/**
 * Normalize a query fragment the same way the build script normalized the
 * hadith search index. Kept local so searchFirmament can tokenize topics.
 */
export function normalizeHadithQuery(input: string): string {
  return input
    .toLowerCase()
    .replace(/\u0307/g, "")
    .replace(/[âä]/g, "a")
    .replace(/[îïı]/g, "i")
    .replace(/[ûü]/g, "u")
    .replace(/[ôö]/g, "o")
    .replace(/ğ/g, "g")
    .replace(/ş/g, "s")
    .replace(/ç/g, "c")
    .replace(/['’`‘ʿʾ]/g, "")
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/\s+/g, " ")
    .trim();
}

/** Locate a hadith reference such as “Bukhari 8”, “Buhari 8” or “Sahih al-Bukhari 8”. */
export function parseHadithReference(raw: string): number | null {
  const norm = normalizeHadithQuery(raw);
  const match = norm.match(
    /^(?:sahih\s+)?(?:al\s+)?(?:bukhari|buhari)(?:\s+hadith)?[\s:#-]*(\d{1,4})$/
  );
  if (!match) return null;
  const num = parseInt(match[1], 10);
  return num >= 1 && num <= 7563 ? num : null;
}
