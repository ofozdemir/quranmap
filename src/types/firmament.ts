export type Locale = "tr" | "en";

/**
 * Connect pathfinding mode:
 *  - "concise": shortest concept backbone, with evidence verses expanded inline
 *    on direct non-ayah edges.
 *  - "verse-rich": penalizes direct non-ayah shortcuts so Dijkstra routes
 *    through Quranic ayah nodes and surfaces their linked hadiths.
 */
export type ConnectPathMode = "concise" | "verse-rich";

export type NodeType =
  | "ayah"
  | "surah"
  | "person"
  | "nation"
  | "place"
  | "story"
  | "concept"
  | "root"
  | "hadith"
  | "narrator";

export type ProvenanceLayer =
  | "structural"
  | "linguistic"
  | "narrative"
  | "thematic"
  | "crossref"
  | "hadith";

export type RevelationFilter = "all" | "meccan" | "medinan";

export type Authenticity = "sahih" | "muallak";
export type AuthenticityFilter = "all" | Authenticity;

export type SearchPeriodFilter = "all" | "meccan" | "medinan";
export type SearchNodeTypeFilter =
  | "all"
  | "ayah"
  | "hadith"
  | "concept"
  | "root"
  | "figure";

export interface SearchFilters {
  period: SearchPeriodFilter;
  nodeType: SearchNodeTypeFilter;
  /** Optional surah number restricting ayah results only. */
  surah: number | null;
}

/** How an asbab_nuzul / explains / confirms link was verified. */
export type VerificationStatus = "curated" | "cross_verified" | "machine_linked";

export type NarratorGeneration = "sahabe" | "tabiin" | "etbaut-tabiin" | "other";

/** UI filter value: all generations or one specific tabaqah. */
export type NarratorGenerationFilter = NarratorGeneration | "all";

export type EdgeKind =
  | "asbab_nuzul"
  | "explains"
  | "confirms"
  | "transmitted_to"
  | "related_concept";

export interface SurahMeta {
  number: number;
  nameAr: string;
  nameTr: string;
  nameEn: string;
  meaningTr: string;
  meaningEn: string;
  rev: "meccan" | "medinan";
  nuzul: number;
  ayahCount: number;
  juz: number[];
  dna?: [string, number, number][];
}

export interface HadithRef {
  reference: string;
  bookNo: number;
  bookNameTr: string;
  bookNameEn: string;
  hadithNo: number;
  inBookNo: number;
  authenticity: Authenticity;
  chainIds: string[];
  /**
   * True when the narration belongs to the hand-curated seed corpus (its isnad
   * chain was not produced by the automated ingestion pipeline). Derived by the
   * compact decoder so search can prioritize curated narrations offline.
   */
  curated?: boolean;
  /** Snippet used while the lazy text chunk has not loaded yet. */
  summaryTr?: string;
  summaryEn?: string;
}

export interface NarratorRef {
  generation: NarratorGeneration;
  /** Loaded lazily from bukhari-narrators.json; absent in the compact startup meta. */
  reliability?: string;
  reliabilityTr?: string;
  deathAh?: string;
}

export interface GraphNode {
  id: string;
  type: NodeType;
  nameTr: string;
  nameEn: string;
  nameAr: string;
  descTr?: string;
  descEn?: string;
  aliases?: string[];
  keyAyahs?: string[];
  occCount?: number;
  key?: string;
  surah?: number;
  ayah?: number;
  juz?: number;
  rev?: "meccan" | "medinan";
  nuzul?: number;
  sajda?: boolean;
  deg: number;
  /** [x, y, z] coordinates in the permanent Rings (Gök Kubbe Halkaları) layout. */
  pos: [number, number, number];
  hadithRef?: HadithRef;
  narratorRef?: NarratorRef;
  /** Arabic name forms that can appear inside an isnad text (validation only). */
  isnadMatchForms?: string[];
}

export interface GraphEdge {
  s: string;
  t: string;
  l: ProvenanceLayer;
  tr: string;
  en: string;
  w: number;
  /** Required for hadith-layer edges; omitted on legacy Quran-only edges. */
  kind?: EdgeKind;
  /** Present on hadith asbab_nuzul / explains / confirms edges. */
  verificationStatus?: VerificationStatus;
}

export interface GuidedJourney {
  id: string;
  titleTr: string;
  titleEn: string;
  descTr: string;
  descEn: string;
  from: string;
  to: string;
}

export interface FirmamentGraphData {
  meta: {
    totalSurahs: number;
    totalAyahs: number;
    totalNodes: number;
    totalEdges: number;
  };
  surahs: SurahMeta[];
  nodes: GraphNode[];
  edges: GraphEdge[];
  rootAyahs: Record<string, string[]>;
  allRoots?: Record<string, [number, number, number]>;
  journeys: GuidedJourney[];
}

export interface VerseEntry {
  k: string;
  s: number;
  n: number;
  j: number;
  p: number;
  ar: string;
  tr: string;
  en: string;
  r: string[];
  sj?: number;
}

export type VersesMap = Record<string, VerseEntry>;

/**
 * A hadith attached to an ayah on the primary Quranic path as supplementary
 * context (bayan / tatbik). It is never a step of the main path itself.
 */
export interface SupplementaryHadith {
  node: GraphNode;
  edge: GraphEdge;
}

/**
 * A Quranic verse surfaced inline on a direct non-ayah Connect step.
 * Evidence comes from explicit `surah:ayah` references in the edge label or
 * from ayahs directly connected to both endpoints in the graph.
 */
export interface EvidenceAyah {
  node: GraphNode;
  /** Direct graph edge linking the verse to either endpoint, when present. */
  viaEdge?: GraphEdge;
  /** True when a surah:ayah reference was parsed from the edge label. */
  fromLabel: boolean;
  /** True when the verse is directly connected to both edge endpoints. */
  shared: boolean;
  /**
   * Supplementary hadiths attached with the same `asbab_nuzul` → `explains`
   * → `confirms` ranking used for ayah path steps.
   */
  supplementaryHadiths?: SupplementaryHadith[];
}

export interface PathStep {
  node: GraphNode;
  viaEdge?: GraphEdge;
  /**
   * Populated only on ayah nodes of the main path: directly linked hadiths
   * (via `asbab_nuzul` / `explains` / `confirms`) shown as leading context
   * (`asbab_nuzul`) or nested practical-application cards.
   */
  supplementaryHadiths?: SupplementaryHadith[];
  /**
   * Populated on steps whose viaEdge connects two non-ayah nodes (for example
   * concept → concept): inline evidence verses expanded between the cards.
   */
  evidenceAyahs?: EvidenceAyah[];
}

/* ───────────────────────── Phase 9: Hadith provenance layer ───────────────────────── */

export interface IsnadChain {
  id: string;
  hadithId: string;
  /**
   * Chronological transmission order: companion first, collector (al-Bukhari)
   * last. The inspector renders the reverse, from the Prophet ﷺ down.
   */
  narratorIds: string[];
  complete: boolean;
  /**
   * For muʿallaq chains: the gap sits immediately after this narrator and
   * before the next id in `narratorIds` (normally Imam al-Bukhari).
   */
  gapAfterNarratorId?: string;
  noteTr?: string;
  noteEn?: string;
  /** True for chains produced by the automated Wave 1 ingestion pipeline. */
  automated?: boolean;
}

export interface HadithTextEntry {
  id: string;
  bookNo?: number;
  arabicText: string;
  turkishText: string;
  englishText: string;
  translationTr?: string;
  translationEn?: string;
}

export interface NarratorBio {
  id: string;
  bioTr: string;
  bioEn: string;
  deathAh?: string;
  reliability?: string;
  reliabilityTr?: string;
  aliases?: string[];
  isnadMatchForms?: string[];
}

export interface HadithMetaData {
  schemaVersion?: number;
  meta: {
    seedCount: number;
    totalHadiths?: number;
    curatedCount?: number;
    automatedCount?: number;
    narratorCount: number;
    bookCount?: number;
    edgeCount: number;
    chainCount?: number;
    incompleteChainCount?: number;
    sourceName: string;
    sourceCommit: string;
  };
  nodes: GraphNode[];
  edges: GraphEdge[];
  chains: IsnadChain[];
}

/* ───────────────────────── Phase 15: compact startup meta wire format ───────────────────────── */

export type CompactNodeRef = number | string;

export interface CompactHadithNode {
  id: string;
  type: "hadith";
  nameTr: string;
  nameEn: string;
  nameAr: string;
  /** [x, y, z] coordinates in the Rings layout. */
  pos: number[];
  hadithRef: {
    bookNo: number;
    inBookNo: number;
    authenticity: Authenticity;
  };
}

export interface CompactNarratorNode {
  id: string;
  type: "narrator";
  nameTr: string;
  nameEn: string;
  nameAr: string;
  pos: number[];
  narratorRef: {
    generation: NarratorGeneration;
  };
}

export type CompactMetaNode = CompactHadithNode | CompactNarratorNode;

/** [sourceRef, targetRef, edgeKindCode, noteIndex, weightOverride?, verificationStatus?] */
export type CompactEdgeRow = [
  CompactNodeRef,
  CompactNodeRef,
  number,
  number,
  ...(number | null | VerificationStatus)[]
];

/** [hadithRef, narratorRefs, completeFlag, gapRef|null, noteIndex|null, automatedFlag] */
export type CompactChainRow = [
  CompactNodeRef,
  CompactNodeRef[],
  0 | 1,
  CompactNodeRef | null,
  number | null,
  0 | 1
];

export interface CompactHadithMetaData {
  schemaVersion: 2;
  meta: HadithMetaData["meta"];
  notes: [string, string][];
  nodes: CompactMetaNode[];
  edges: CompactEdgeRow[];
  chains: CompactChainRow[];
}

/**
 * Phase 16 — 3D book isolation state. When a single Bukhari book is selected,
 * `hadithIds` are the hadiths of that book and `linkedIds` are the directly
 * linked Quranic ayah / person / concept nodes (kept bright when
 * `isolateLinked` is enabled).
 */
export interface BookIsolation {
  bookNo: number;
  hadithIds: Set<string>;
  linkedIds: Set<string>;
  isolateLinked: boolean;
}

/** Entry in books-index.json (bookNo -> lazy book text chunk). */
export interface HadithBookIndexEntry {
  bookNo: number;
  bookNameTr: string;
  bookNameEn: string;
  chunkPath: string;
  hadithCount: number;
}

/** Lightweight index: stringified bookNo -> chunk metadata. */
export type HadithBooksIndex = Record<string, HadithBookIndexEntry>;

/** A lazily fetched per-book text chunk. */
export interface HadithBookChunk {
  meta: {
    bookNo: number;
    bookNameTr: string;
    bookNameEn: string;
    hadithCount: number;
    sourceName: string;
    sourceCommit?: string;
  };
  texts: Record<string, HadithTextEntry>;
}

export interface HadithNarratorsData {
  meta: {
    narratorCount: number;
    sourceName: string;
    sourceCommit?: string;
  };
  narrators: Record<string, NarratorBio>;
}

export interface HadithSearchEntry {
  id: string;
  reference: string;
  normTr: string;
  normEn: string;
  normAr: string;
  snippetTr: string;
  snippetEn: string;
}

export interface HadithSearchData {
  entries: HadithSearchEntry[];
  aliases?: { alias: string; nodeId: string }[];
}

/** Normalized full-text index held in memory after `bukhari-search.json` loads. */
export interface HadithSearchIndex {
  entries: (HadithSearchEntry & { nodeId: string })[];
  aliases: { alias: string; nodeId: string }[];
}
