import type {
  Authenticity,
  EdgeKind,
  FirmamentGraphData,
  GraphEdge,
  GraphNode,
  HadithBookChunk,
  HadithBooksIndex,
  HadithMetaData,
  HadithNarratorsData,
  HadithSearchData,
  HadithSearchIndex,
  Locale,
  NarratorGeneration,
  NarratorRef,
  VerificationStatus,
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

export const VERIFICATION_COLORS: Record<VerificationStatus, string> = {
  curated: "#34d399",
  cross_verified: "#38bdf8",
  machine_linked: "#94a3b8",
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

/**
 * Condense the full classical reliability note into a short grade label
 * (Thiqah, Saduq, Sahabi, ...). The full note stays available separately.
 */
export function getNarratorReliabilityGrade(
  ref: NarratorRef | undefined,
  locale: Locale
): string {
  const raw =
    locale === "tr"
      ? ref?.reliabilityTr ?? ref?.reliability ?? ""
      : ref?.reliability ?? "";
  if (!raw.trim()) return "";
  const normalized = raw
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
  if (normalized.includes("thiqah") || normalized.includes("sika")) {
    return locale === "tr" ? "Sika" : "Thiqah";
  }
  if (normalized.includes("saduq") || normalized.includes("saduk")) {
    return locale === "tr" ? "Sadûk" : "Saduq";
  }
  if (
    normalized.includes("companion") ||
    normalized.includes("sahab")
  ) {
    return locale === "tr" ? "Sahabî" : "Sahabi";
  }
  if (
    normalized.includes("amir") ||
    normalized.includes("emir") ||
    normalized.includes("emin")
  ) {
    return locale === "tr" ? "Emîrü’l-mü’minîn" : "Amir al-Mu'minin";
  }
  // Fallback: keep the leading label before any explanatory parenthesis/dash.
  return raw.split(/[(\u2014;]/)[0].trim();
}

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

let booksIndexPromise: Promise<HadithBooksIndex> | null = null;

/** Lazy, deduplicated loader for the tiny bookNo -> chunkPath index. */
export function loadHadithBooksIndex(
  forceRetry = false
): Promise<HadithBooksIndex> {
  if (forceRetry) booksIndexPromise = null;
  if (!booksIndexPromise) {
    booksIndexPromise = fetchJson<HadithBooksIndex>(
      "/data/hadith/books-index.json"
    ).catch((err) => {
      booksIndexPromise = null;
      throw err;
    });
  }
  return booksIndexPromise;
}

const bookChunkPromises = new Map<number, Promise<HadithBookChunk>>();

/**
 * Lazy, per-book and deduplicated text loader. Only the chunk for the requested
 * book is fetched; resolved/in-flight promises are cached so a book is fetched
 * at most once (unless an explicit retry is requested after an error).
 */
export function loadHadithBookTexts(
  bookNo: number,
  forceRetry = false
): Promise<HadithBookChunk> {
  if (forceRetry) bookChunkPromises.delete(bookNo);
  const cached = bookChunkPromises.get(bookNo);
  if (cached) return cached;

  const promise = loadHadithBooksIndex()
    .then((index) => {
      const entry = index[String(bookNo)];
      if (!entry) {
        throw new Error(`No hadith chunk registered for book ${bookNo}`);
      }
      const url = entry.chunkPath.startsWith("/")
        ? entry.chunkPath
        : `/data/hadith/${entry.chunkPath}`;
      return fetchJson<HadithBookChunk>(url);
    })
    .catch((err) => {
      bookChunkPromises.delete(bookNo);
      throw err;
    });
  bookChunkPromises.set(bookNo, promise);
  return promise;
}

/** Alias with a chunk-oriented name for callers that prefer it. */
export const loadHadithBookChunk = loadHadithBookTexts;

let narratorsPromise: Promise<HadithNarratorsData> | null = null;

/** Lazy, deduplicated loader for narrator biographies (separate from book chunks). */
export function loadHadithNarrators(
  forceRetry = false
): Promise<HadithNarratorsData> {
  if (forceRetry) narratorsPromise = null;
  if (!narratorsPromise) {
    narratorsPromise = fetchJson<HadithNarratorsData>(
      "/data/hadith/bukhari-narrators.json"
    ).catch((err) => {
      narratorsPromise = null;
      throw err;
    });
  }
  return narratorsPromise;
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
