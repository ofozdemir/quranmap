import type {
  Authenticity,
  CompactHadithMetaData,
  CompactNodeRef,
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
  IsnadChain,
  LayoutMode,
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
  ref: { reliability?: string; reliabilityTr?: string } | undefined,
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

async function fetchJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, init);
  if (!res.ok) throw new Error(`HTTP ${res.status} while loading ${url}`);
  return (await res.json()) as T;
}

const COMPACT_EDGE_KINDS: EdgeKind[] = [
  "asbab_nuzul",
  "explains",
  "confirms",
  "transmitted_to",
  "related_concept",
];

const COMPACT_EDGE_DEFAULT_WEIGHTS = [1.08, 1.05, 1.0, 1.15, 1.0];

const roundCoord = (value: number): number => {
  const rounded = Math.round(value * 100) / 100;
  return rounded === 0 ? 0 : rounded;
};

function decodeCompactPos(
  compact: number[],
  layouts: LayoutMode[]
): GraphNode["pos"] {
  if (!Array.isArray(compact)) {
    throw new Error("Compact hadith meta node is missing pos");
  }
  const values = compact.map((v) => {
    if (typeof v !== "number" || !Number.isFinite(v)) {
      throw new Error(`Compact hadith meta has invalid position value ${String(v)}`);
    }
    return roundCoord(v);
  });
  const pos: GraphNode["pos"] = {
    firmament: [0, 0, 0],
    spiral: [0, 0, 0],
    sphere: [0, 0, 0],
  };
  if (values.length === 3) {
    for (const layout of layouts) {
      pos[layout] = [...values] as [number, number, number];
    }
    return pos;
  }
  if (values.length !== layouts.length * 3) {
    throw new Error(
      `Compact hadith meta pos must contain 3 or ${layouts.length * 3} values, got ${values.length}`
    );
  }
  layouts.forEach((layout, i) => {
    pos[layout] = values.slice(i * 3, i * 3 + 3) as [number, number, number];
  });
  return pos;
}

/**
 * Expand the Phase 15 compact startup wire format into runtime GraphNode /
 * GraphEdge / IsnadChain objects. Derived values (degrees, chain ids, book
 * names, references) are reconstructed here so the startup payload only ships
 * each repeated string once.
 */
export function decodeCompactHadithMeta(
  compact: CompactHadithMetaData,
  booksIndex: HadithBooksIndex
): HadithMetaData {
  if (compact.schemaVersion !== 2) {
    throw new Error(
      `Unsupported compact hadith meta schemaVersion: ${String(compact.schemaVersion)}`
    );
  }
  const layouts = compact.layouts ?? [];
  const notes = compact.notes ?? [];
  const nodeIds = compact.nodes.map((n) => n.id);

  const resolveRef = (ref: CompactNodeRef): string => {
    if (typeof ref === "number") {
      const id = nodeIds[ref];
      if (id === undefined) {
        throw new Error(`Compact hadith meta has dangling node index ${ref}`);
      }
      return id;
    }
    return ref;
  };
  const resolveNote = (index: number): [string, string] => {
    const pair = notes[index];
    if (!Array.isArray(pair) || pair.length !== 2) {
      throw new Error(`Compact hadith meta has dangling note index ${index}`);
    }
    return pair;
  };

  const chainIdsByHadith = new Map<string, string[]>();
  const curatedHadithIds = new Set<string>();
  const chains: IsnadChain[] = compact.chains.map((row) => {
    const hadithId = resolveRef(row[0]);
    const num = hadithId.startsWith("h:bukhari:")
      ? hadithId.slice("h:bukhari:".length)
      : hadithId;
    const complete = row[2] === 1;
    const chain: IsnadChain = {
      id: `isnad:bukhari:${num}`,
      hadithId,
      narratorIds: row[1].map(resolveRef),
      complete,
    };
    if (!complete && row[3] !== null && row[3] !== undefined) {
      chain.gapAfterNarratorId = resolveRef(row[3]);
    }
    if (row[4] !== null && row[4] !== undefined) {
      const [noteTr, noteEn] = resolveNote(row[4]);
      if (noteTr || noteEn) {
        chain.noteTr = noteTr;
        chain.noteEn = noteEn;
      }
    }
    if (row[5] === 1) chain.automated = true;
    else curatedHadithIds.add(hadithId);
    const list = chainIdsByHadith.get(hadithId);
    if (list) list.push(chain.id);
    else chainIdsByHadith.set(hadithId, [chain.id]);
    return chain;
  });

  const degree = new Map<string, number>();
  const incDegree = (id: string) => {
    degree.set(id, (degree.get(id) ?? 0) + 1);
  };
  const edges: GraphEdge[] = compact.edges.map((row) => {
    const s = resolveRef(row[0]);
    const t = resolveRef(row[1]);
    incDegree(s);
    incDegree(t);
    const kind = COMPACT_EDGE_KINDS[row[2]];
    if (!kind) {
      throw new Error(`Compact hadith meta has invalid edge kind code ${row[2]}`);
    }
    const [tr, en] = resolveNote(row[3]);
    const weightOverride = row[4];
    const weight =
      typeof weightOverride === "number"
        ? weightOverride
        : COMPACT_EDGE_DEFAULT_WEIGHTS[row[2]];
    const edge: GraphEdge = {
      s,
      t,
      l: "hadith",
      kind,
      tr,
      en,
      w: weight,
    };
    const status = row[5];
    if (typeof status === "string" && status.length > 0) {
      edge.verificationStatus = status as VerificationStatus;
    }
    return edge;
  });

  const nodes: GraphNode[] = compact.nodes.map((n) => {
    const pos = decodeCompactPos(n.pos, layouts);
    if (n.type === "hadith") {
      const num = Number(
        n.id.startsWith("h:bukhari:") ? n.id.slice("h:bukhari:".length) : NaN
      );
      const bookNo = n.hadithRef.bookNo;
      const book = booksIndex[String(bookNo)];
      return {
        id: n.id,
        type: "hadith",
        nameTr: n.nameTr,
        nameEn: n.nameEn,
        nameAr: n.nameAr,
        deg: degree.get(n.id) ?? 0,
        pos,
        hadithRef: {
          reference: n.nameEn || `Sahih al-Bukhari ${num}`,
          bookNo,
          bookNameTr: book?.bookNameTr ?? "",
          bookNameEn: book?.bookNameEn ?? "",
          hadithNo: num,
          inBookNo: n.hadithRef.inBookNo,
          authenticity: n.hadithRef.authenticity,
          chainIds: chainIdsByHadith.get(n.id) ?? [],
          curated: curatedHadithIds.has(n.id),
        },
      };
    }
    return {
      id: n.id,
      type: "narrator",
      nameTr: n.nameTr,
      nameEn: n.nameEn,
      nameAr: n.nameAr,
      deg: degree.get(n.id) ?? 0,
      pos,
      narratorRef: { generation: n.narratorRef.generation },
    };
  });

  return {
    schemaVersion: compact.schemaVersion,
    meta: compact.meta,
    nodes,
    edges,
    chains,
  };
}

let metaPromise: Promise<HadithMetaData> | null = null;

/**
 * Load, decode and memoize the compact startup metadata. The tiny
 * books-index.json is fetched alongside it to reconstruct book names without
 * repeating them on every hadith node. No book text chunks or narrator
 * biographies are fetched here.
 */
export function loadHadithMeta(forceRetry = false): Promise<HadithMetaData> {
  if (forceRetry) metaPromise = null;
  if (!metaPromise) {
    metaPromise = Promise.all([
      fetchJson<CompactHadithMetaData>("/data/hadith/bukhari-meta.json", {
        cache: "no-cache",
      }),
      // Book names are cosmetic during startup; a books-index hiccup must never
      // discard the entire hadith graph (ayah links, isnads, search) with it.
      loadHadithBooksIndex().catch((err) => {
        console.error("Hadith books index load failed:", err);
        return {} as HadithBooksIndex;
      }),
    ])
      .then(([compact, booksIndex]) =>
        decodeCompactHadithMeta(compact, booksIndex)
      )
      .catch((err) => {
        metaPromise = null;
        throw err;
      });
  }
  return metaPromise;
}

let booksIndexPromise: Promise<HadithBooksIndex> | null = null;

/** Lazy, deduplicated loader for the tiny bookNo -> chunkPath index. */
export function loadHadithBooksIndex(
  forceRetry = false
): Promise<HadithBooksIndex> {
  if (forceRetry) booksIndexPromise = null;
  if (!booksIndexPromise) {
    booksIndexPromise = fetchJson<HadithBooksIndex>(
      "/data/hadith/books-index.json",
      { cache: "no-cache" }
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

/**
 * Compact, human-friendly book labels used by the Book Filter and Book
 * Explorer. Unknown/future books fall back to a cleaned version of the source
 * book name from books-index.json.
 */
const BOOK_SHORT_NAMES: Record<number, { tr: string; en: string }> = {
  1: { tr: "Vahiy", en: "Revelation" },
  2: { tr: "Îmân", en: "Belief" },
  3: { tr: "İlim", en: "Knowledge" },
  8: { tr: "Namaz", en: "Prayer" },
  24: { tr: "Zekât", en: "Zakah" },
  25: { tr: "Hac", en: "Hajj" },
  30: { tr: "Oruç", en: "Fasting" },
  60: { tr: "Peygamberler", en: "Prophets" },
  65: { tr: "Tefsir", en: "Tafsir" },
  66: { tr: "Kur'an'ın Faziletleri", en: "Virtues of Qur'an" },
  78: { tr: "Edep", en: "Good Manners" },
  80: { tr: "Dualar", en: "Invocations" },
  81: { tr: "Rikâk", en: "Riqaq" },
  92: { tr: "Fitneler", en: "Afflictions" },
  96: { tr: "Kur'an ve Sünnet", en: "Qur'an & Sunnah" },
  97: { tr: "Tevhid", en: "Tawhid" },
};

export function getBookShortName(
  book: { bookNo: number; bookNameTr: string; bookNameEn: string },
  locale: Locale
): string {
  const mapped = BOOK_SHORT_NAMES[book.bookNo];
  if (mapped) return locale === "tr" ? mapped.tr : mapped.en;
  const raw = locale === "tr" ? book.bookNameTr : book.bookNameEn;
  const cleaned = raw
    .replace(/^Book of\s+/i, "")
    .replace(/\s*\(.*\)\s*$/, "")
    .replace(/\s+Kitabı$/i, "")
    .trim();
  return cleaned || `${locale === "tr" ? "Kitap" : "Book"} ${book.bookNo}`;
}

export function formatBookNumber(bookNo: number): string {
  return String(bookNo).padStart(2, "0");
}

export function formatBookOptionLabel(
  book: { bookNo: number; bookNameTr: string; bookNameEn: string; hadithCount: number },
  locale: Locale
): string {
  return `${formatBookNumber(book.bookNo)} · ${getBookShortName(book, locale)} (${book.hadithCount})`;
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
