import type {
  AuthenticityFilter,
  ConnectPathMode,
  EvidenceAyah,
  GraphEdge,
  GraphNode,
  HadithSearchIndex,
  Locale,
  NarratorGenerationFilter,
  NodeType,
  PathStep,
  ProvenanceLayer,
  SearchFilters,
  SupplementaryHadith,
  VersesMap,
} from "@/types/firmament";
import { EDGE_KIND_PRIORITY, parseHadithReference } from "./hadith";

/** Normalize Turkish/Latin diacritics and Arabic tashkeel for forgiving search. */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    // Turkish İ lowercases to "i" + combining dot above; drop it so "İmam" matches "Imam".
    .replace(/\u0307/g, "")
    .replace(/[âä]/g, "a")
    .replace(/[îïı]/g, "i")
    .replace(/[ûü]/g, "u")
    .replace(/[ôö]/g, "o")
    .replace(/ğ/g, "g")
    .replace(/ş/g, "s")
    .replace(/ç/g, "c")
    .replace(/['’`‘ʿʾ]/g, "")
    // Strip Arabic diacritics (tashkeel), tatweel, and normalize alef
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .replace(/\s+/g, " ")
    .trim();
}

export interface SearchHit {
  node: GraphNode;
  score: number;
  snippet?: string;
  /** Optional localized badge shown for special-edge search results. */
  badge?: string;
  /** Optional paired label such as “Mâide 5:3 ↔ Buhârî 45”. */
  pairLabel?: string;
}

/**
 * Apply the Omni-Search advanced filter chips to a single graph node.
 * Period applies to nodes carrying revelation metadata (ayah/surah); the
 * surah selector narrows ayah results only, and "figure" covers person/story.
 */
export function matchesSearchFilters(
  node: GraphNode,
  filters?: SearchFilters | null
): boolean {
  if (!filters) return true;

  if (filters.nodeType !== "all") {
    if (filters.nodeType === "figure") {
      if (node.type !== "person" && node.type !== "story") return false;
    } else if (node.type !== filters.nodeType) {
      return false;
    }
  }

  if (filters.period !== "all" && node.rev && node.rev !== filters.period) {
    return false;
  }

  if (
    filters.surah != null &&
    node.type === "ayah" &&
    node.surah !== filters.surah
  ) {
    return false;
  }

  return true;
}

const ASBAB_NUZUL_QUERY_TERMS = [
  "sebebi nuzul",
  "sebeb i nuzul",
  "sebeb nuzul",
  "sebeb",
  "nuzul",
  "asbab",
  "asbab al nuzul",
  "esbab i nuzul",
  "esbabi nuzul",
  "inis sebebi",
];

const ASBAB_NUZUL_QUERY_SET = new Set(ASBAB_NUZUL_QUERY_TERMS);

const ASBAB_NUZUL_QUERY_COMPACT_SET = new Set(
  ASBAB_NUZUL_QUERY_TERMS.map((term) => term.replace(/\s+/g, ""))
);

/**
 * True when the query is a Turkish or English keyword for the `asbab_nuzul`
 * edge kind. Strips diacritics/apostrophes/punctuation and treats hyphens and
 * underscores as word separators so “sebeb-i nüzul”, “sebebi nuzul”,
 * “asbab al-nuzul”, “iniş sebebi” etc. all match.
 */
export function isAsbabNuzulQuery(input: string): boolean {
  const q = normalizeText(input)
    .replace(/[-_/]+/g, " ")
    .replace(/[^\p{L}\p{N}\s]+/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!q) return false;
  if (ASBAB_NUZUL_QUERY_SET.has(q)) return true;
  return ASBAB_NUZUL_QUERY_COMPACT_SET.has(q.replace(/\s+/g, ""));
}

export interface AsbabNuzulEntry {
  edge: GraphEdge;
  ayah: GraphNode;
  hadith: GraphNode;
  ayahLabel: string;
  hadithLabel: string;
  pairLabel: string;
}

/**
 * Collect every `asbab_nuzul` edge in the loaded graph with both linked
 * endpoints resolved, sorted deterministically by surah/ayah and hadith number.
 */
export function collectAsbabNuzulEntries(
  nodes: GraphNode[],
  edges: GraphEdge[] | null | undefined,
  locale: Locale
): AsbabNuzulEntry[] {
  if (!edges || edges.length === 0) return [];
  const nodesById = new Map<string, GraphNode>();
  for (const node of nodes) nodesById.set(node.id, node);

  const entries: AsbabNuzulEntry[] = [];
  const seenPairs = new Set<string>();

  for (const edge of edges) {
    if (edge.kind !== "asbab_nuzul") continue;
    const a = nodesById.get(edge.s);
    const b = nodesById.get(edge.t);
    if (!a || !b) continue;
    const hadith = a.type === "hadith" ? a : b.type === "hadith" ? b : null;
    const ayah = a.type === "ayah" ? a : b.type === "ayah" ? b : null;
    if (!hadith || !ayah) continue;

    const pairKey = `${ayah.id}|${hadith.id}`;
    if (seenPairs.has(pairKey)) continue;
    seenPairs.add(pairKey);

    const ayahLabel =
      (locale === "tr" ? ayah.nameTr : ayah.nameEn) ||
      ayah.nameTr ||
      ayah.key ||
      ayah.id.replace(/^a:/, "");
    const hadithLabel =
      (locale === "tr" ? hadith.nameTr : hadith.nameEn) ||
      hadith.nameTr ||
      (hadith.hadithRef
        ? `${locale === "tr" ? "Buhârî" : "Sahih al-Bukhari"} ${hadith.hadithRef.hadithNo}`
        : hadith.id);

    entries.push({
      edge,
      ayah,
      hadith,
      ayahLabel,
      hadithLabel,
      pairLabel: `${ayahLabel} ↔ ${hadithLabel}`,
    });
  }

  const surahOf = (n: GraphNode): number => {
    if (typeof n.surah === "number") return n.surah;
    const m = (n.key ?? n.id).match(/(\d+):(\d+)/);
    return m ? parseInt(m[1], 10) : Number.MAX_SAFE_INTEGER;
  };
  const ayahNoOf = (n: GraphNode): number => {
    if (typeof n.ayah === "number") return n.ayah;
    const m = (n.key ?? n.id).match(/(\d+):(\d+)/);
    return m ? parseInt(m[2], 10) : Number.MAX_SAFE_INTEGER;
  };
  const hadithNoOf = (n: GraphNode): number =>
    n.hadithRef?.hadithNo ?? Number.MAX_SAFE_INTEGER;

  entries.sort((x, y) => {
    const ds = surahOf(x.ayah) - surahOf(y.ayah);
    if (ds !== 0) return ds;
    const da = ayahNoOf(x.ayah) - ayahNoOf(y.ayah);
    if (da !== 0) return da;
    const dh = hadithNoOf(x.hadith) - hadithNoOf(y.hadith);
    if (dh !== 0) return dh;
    const byAyah = x.ayah.id.localeCompare(y.ayah.id);
    if (byAyah !== 0) return byAyah;
    return x.hadith.id.localeCompare(y.hadith.id);
  });

  return entries;
}

function findHadithMatches(
  normQuery: string,
  nodesById: Map<string, GraphNode>,
  hadithSearch: HadithSearchIndex | null | undefined,
  locale: Locale
): SearchHit[] {
  if (!hadithSearch) return [];
  const hits: SearchHit[] = [];
  const seen = new Set<string>();
  const pushHit = (nodeId: string, score: number, snippet?: string) => {
    if (seen.has(nodeId)) return;
    const node = nodesById.get(nodeId);
    if (!node) return;
    seen.add(nodeId);
    hits.push({ node, score, snippet });
  };

  // 1. Alias lookup (exact or prefix): “Ayetel Kürsi”, “Bukhari 8”, “Beş esas”...
  for (const { alias, nodeId } of hadithSearch.aliases) {
    if (alias === normQuery) pushHit(nodeId, 320);
    else if (normQuery.length >= 3 && alias.startsWith(normQuery)) pushHit(nodeId, 110);
  }

  // 2. Normalized TR / EN / AR full text.
  if (normQuery.length >= 3) {
    const tokens = normQuery.split(" ").filter((t) => t.length >= 2);
    let count = 0;
    for (const entry of hadithSearch.entries) {
      if (count >= 10) break;
      let score = 0;
      const fields = [entry.normTr, entry.normEn, entry.normAr];
      if (fields.some((f) => f.includes(normQuery))) {
        score = 72;
      } else if (tokens.length > 1 && fields.some((f) => tokens.every((t) => f.includes(t)))) {
        score = 44;
      }
      if (score > 0) {
        pushHit(
          entry.nodeId,
          score,
          locale === "tr" ? entry.snippetTr : entry.snippetEn
        );
        count++;
      }
    }
  }
  return hits;
}

const GENERIC_HADITH_QUERY_TOKENS = new Set([
  "buhari",
  "bukhari",
  "buharinin",
  "bukharinin",
  "sahih",
  "al",
  "hadis",
  "hadisler",
  "hadisleri",
  "hadislerin",
  "hadith",
  "hadiths",
  "rivayet",
  "rivayetler",
  "rivayetleri",
  "collection",
]);

const GENERIC_HADITH_STRONG_TOKENS = new Set([
  "buhari",
  "bukhari",
  "buharinin",
  "bukharinin",
  "hadis",
  "hadisler",
  "hadisleri",
  "hadislerin",
  "hadith",
  "hadiths",
  "rivayet",
  "rivayetler",
  "rivayetleri",
]);

/** True for plain collection/type queries like "buhari", "bukhari" or "hadis". */
function isGenericHadithQuery(norm: string): boolean {
  const tokens = norm
    .split(/[^a-z0-9\u0600-\u06FF]+/)
    .filter((t) => t.length > 0);
  if (tokens.length === 0) return false;
  if (!tokens.every((t) => GENERIC_HADITH_QUERY_TOKENS.has(t))) return false;
  return tokens.some((t) => GENERIC_HADITH_STRONG_TOKENS.has(t));
}

interface HadithEdgeStats {
  asbab: number;
  curated: number;
  ayahLinks: number;
}

/**
 * Deterministic representative narrations for plain "buhari"/"hadis" queries.
 * Curated seed narrations come first, with asbab_nuzul links prioritized above
 * other curated links, then well-connected automated narrations.
 */
function getRepresentativeHadithHits(
  nodes: GraphNode[],
  edges: GraphEdge[] | null | undefined,
  locale: Locale,
  limit: number,
  hadithSearch?: HadithSearchIndex | null,
  filters?: SearchFilters | null
): SearchHit[] {
  const hadiths = nodes.filter(
    (n) => n.type === "hadith" && matchesSearchFilters(n, filters)
  );
  if (hadiths.length === 0) return [];

  const stats = new Map<string, HadithEdgeStats>();
  if (edges) {
    for (const e of edges) {
      if (e.l !== "hadith" || !e.s.startsWith("h:")) continue;
      const cur =
        stats.get(e.s) ?? { asbab: 0, curated: 0, ayahLinks: 0 };
      if (e.kind === "asbab_nuzul") {
        cur.asbab++;
        cur.ayahLinks++;
      } else if (e.kind === "explains" || e.kind === "confirms") {
        cur.ayahLinks++;
      }
      if (e.verificationStatus === "curated") cur.curated++;
      stats.set(e.s, cur);
    }
  }

  let snippetById: Map<string, string> | null = null;
  if (hadithSearch) {
    snippetById = new Map();
    for (const entry of hadithSearch.entries) {
      if (!snippetById.has(entry.nodeId)) {
        const snippet = locale === "tr" ? entry.snippetTr : entry.snippetEn;
        if (snippet) snippetById.set(entry.nodeId, snippet);
      }
    }
  }

  const scored = hadiths.map((node) => {
    const st = stats.get(node.id);
    const curated =
      Boolean(node.hadithRef?.curated) || (st?.curated ?? 0) > 0;
    const asbab = st?.asbab ?? 0;
    const ayahLinks = st?.ayahLinks ?? 0;
    let score = 0;
    if (curated) score += 1000;
    if (asbab > 0) score += 600 + asbab * 25;
    if (curated && asbab > 0) score += 250;
    score += Math.min(ayahLinks, 6) * 35;
    score += Math.min(node.deg ?? 0, 18) * 3;
    return { node, score };
  });

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const na = a.node.hadithRef?.hadithNo ?? Number.MAX_SAFE_INTEGER;
    const nb = b.node.hadithRef?.hadithNo ?? Number.MAX_SAFE_INTEGER;
    if (na !== nb) return na - nb;
    return a.node.id.localeCompare(b.node.id);
  });

  return scored.slice(0, limit).map(({ node, score }) => ({
    node,
    score,
    snippet: snippetById?.get(node.id),
  }));
}

export function searchFirmament(
  query: string,
  nodes: GraphNode[],
  verses: VersesMap | null,
  locale: Locale,
  limit = 24,
  hadithSearch: HadithSearchIndex | null = null,
  edges: GraphEdge[] | null = null,
  filters: SearchFilters | null = null
): SearchHit[] {
  const raw = query.trim();
  if (!raw) return [];
  const norm = normalizeText(raw);
  const matches = (node: GraphNode) => matchesSearchFilters(node, filters);

  // Asbab al-Nuzul keyword lookup: return every linked ayah + hadith node
  // deterministically ordered by surah/ayah and hadith number.
  if (isAsbabNuzulQuery(raw)) {
    const entries = collectAsbabNuzulEntries(nodes, edges, locale);
    if (entries.length > 0) {
      const badge = locale === "tr" ? "Sebeb-i Nüzul" : "Asbab al-Nuzul";
      const asbabHits: SearchHit[] = [];
      for (const entry of entries) {
        const snippet = locale === "tr" ? entry.edge.tr : entry.edge.en;
        if (matches(entry.ayah)) {
          asbabHits.push({
            node: entry.ayah,
            score: 900,
            snippet,
            badge,
            pairLabel: entry.pairLabel,
          });
        }
        if (matches(entry.hadith)) {
          asbabHits.push({
            node: entry.hadith,
            score: 890,
            snippet,
            badge,
            pairLabel: entry.pairLabel,
          });
        }
      }
      return asbabHits.slice(0, limit);
    }
  }

  // Direct surah:ayah shortcut e.g. "2:255" or "2 255"
  const coordMatch = raw.match(/^(\d{1,3})\s*[:./\s]\s*(\d{1,3})$/);
  const hits: SearchHit[] = [];
  const seenIds = new Set<string>();

  if (coordMatch) {
    const targetId = `a:${parseInt(coordMatch[1], 10)}:${parseInt(coordMatch[2], 10)}`;
    const exact = nodes.find((n) => n.id === targetId);
    if (exact && matches(exact)) {
      const v = exact.key && verses ? verses[exact.key] : undefined;
      hits.push({
        node: exact,
        score: 1000,
        snippet: v ? (locale === "tr" ? v.tr : v.en) : undefined,
      });
      seenIds.add(exact.id);
    }
  }

  // Direct hadith reference shortcut e.g. "Bukhari 8", "Buhari 8", "Sahih al-Bukhari 8"
  const hadithNum = parseHadithReference(raw);
  if (hadithNum !== null) {
    const targetId = `h:bukhari:${hadithNum}`;
    const exact = nodes.find((n) => n.id === targetId);
    if (exact && matches(exact)) {
      hits.push({
        node: exact,
        score: 1400,
        snippet: locale === "tr" ? exact.descTr : exact.descEn,
      });
      seenIds.add(exact.id);
    }
  }

  // Plain collection/type queries return deterministic representative hadiths
  // instead of relying on the lazy full-text index being loaded (or letting
  // high-degree automated narrations crowd out curated ones).
  if (isGenericHadithQuery(norm)) {
    const rep = getRepresentativeHadithHits(
      nodes,
      edges,
      locale,
      limit,
      hadithSearch,
      filters
    );
    if (rep.length > 0) return rep;
  }

  // First pass: non-ayah nodes (surahs, prophets, concepts, roots, stories, places,
  // nations, hadiths, narrators) + exact ayah names.
  for (const node of nodes) {
    if (seenIds.has(node.id)) continue;
    if (!matches(node)) continue;
    if (node.type === "ayah" && !coordMatch) continue;

    let score = 0;
    const nTr = normalizeText(node.nameTr);
    const nEn = normalizeText(node.nameEn);
    const nAr = normalizeText(node.nameAr);

    if (nTr === norm || nEn === norm || nAr === norm) score += 200;
    else if (nTr.startsWith(norm) || nEn.startsWith(norm)) score += 120;
    else if (nTr.includes(norm) || nEn.includes(norm) || nAr.includes(norm)) score += 80;

    if (node.aliases) {
      for (const al of node.aliases) {
        const na = normalizeText(al);
        if (na === norm) score += 160;
        else if (na.startsWith(norm)) score += 90;
        else if (na.includes(norm)) score += 55;
      }
    }

    if (score === 0 && node.descTr && node.descEn) {
      const d = normalizeText(locale === "tr" ? node.descTr : node.descEn);
      if (d.includes(norm)) {
        // Hadith/narrator summaries are search-index content; rank them above
        // generic full-text verse hits so they are not truncated out.
        score += node.type === "hadith" || node.type === "narrator" ? 68 : 25;
      }
    }

    if (score > 0) {
      // Boost higher-degree hubs slightly
      score += Math.min(20, node.deg * 0.2);
      hits.push({
        node,
        score,
        snippet: locale === "tr" ? node.descTr : node.descEn,
      });
      seenIds.add(node.id);
    }
  }

  // Second pass: lazy-loaded hadith search index (reference aliases + TR/EN/AR text)
  if (hadithSearch && hits.length < limit) {
    const nodesById = new Map(nodes.map((n) => [n.id, n]));
    const hadithHits = findHadithMatches(norm, nodesById, hadithSearch, locale);
    for (const h of hadithHits) {
      if (seenIds.has(h.node.id) || !matches(h.node)) continue;
      hits.push(h);
      seenIds.add(h.node.id);
    }
  }

  // Third pass: full-text search across all 6,236 verses if query >= 3 chars
  const mayIncludeAyahs =
    !filters || filters.nodeType === "all" || filters.nodeType === "ayah";
  if (verses && norm.length >= 3 && hits.length < limit && mayIncludeAyahs) {
    const nodeById = new Map<string, GraphNode>();
    for (const n of nodes) {
      if (n.type === "ayah") nodeById.set(n.id, n);
    }

    let verseHits = 0;
    for (const key of Object.keys(verses)) {
      if (verseHits >= 12) break;
      const v = verses[key];
      const nid = `a:${key}`;
      if (seenIds.has(nid)) continue;
      if (filters?.surah != null && v.s !== filters.surah) continue;

      const trNorm = normalizeText(v.tr);
      const enNorm = normalizeText(v.en);
      const arNorm = normalizeText(v.ar);

      if (trNorm.includes(norm) || enNorm.includes(norm) || arNorm.includes(norm)) {
        const node = nodeById.get(nid);
        if (!node || !matches(node)) continue;
        hits.push({
          node,
          score: 30,
          snippet: locale === "tr" ? v.tr : v.en,
        });
        seenIds.add(nid);
        verseHits++;
      }
    }
  }

  hits.sort((a, b) => b.score - a.score);
  return hits.slice(0, limit);
}

export interface PathOptions {
  /**
   * Controls traversal of `transmitted_to` edges. The UI passes the
   * "Show Isnad Chains" toggle here. Narrator endpoints override it.
   */
  allowTransmission?: boolean;
  authenticityFilter?: AuthenticityFilter;
  visibleTypes?: Set<NodeType>;
  activeLayers?: Set<ProvenanceLayer>;
  /** Optional narrator tabaqah filter; explicit narrator endpoints still resolve. */
  narratorGenerationFilter?: NarratorGenerationFilter;
  /** Concise concept backbone or ayah-routed verse-rich path (default: concise). */
  pathMode?: ConnectPathMode;
}

export interface SupplementaryPathOptions {
  authenticityFilter?: AuthenticityFilter;
  visibleTypes?: Set<NodeType>;
  /** Maximum hadiths attached per ayah (default: 3). */
  maxPerAyah?: number;
}

/** Extra Dijkstra cost applied to direct non-ayah shortcuts in verse-rich mode. */
export const VERSE_RICH_DIRECT_EDGE_COST = 12;

/**
 * Parse explicit `surah:ayah` references from a provenance label.
 * Supports single references (`3:135`) and same-surah ranges (`3:133-136`).
 * Returns canonical ayah node ids (`a:surah:ayah`) in first-seen order.
 */
export function parseAyahReferenceIds(text: string): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  const re = /(\d{1,3})\s*:\s*(\d{1,3})(?:\s*[-–—]\s*(\d{1,3}))?/g;
  let match: RegExpExecArray | null;
  while ((match = re.exec(text)) !== null) {
    const surah = parseInt(match[1], 10);
    const start = parseInt(match[2], 10);
    const end = match[3] ? parseInt(match[3], 10) : start;
    if (surah < 1 || surah > 114 || start < 1 || end < 1) continue;
    const lo = Math.min(start, end);
    const hi = Math.max(start, end);
    // Guard against malformed labels turning into enormous ranges.
    if (hi - lo > 30) continue;
    for (let ayah = lo; ayah <= hi; ayah++) {
      const id = `a:${surah}:${ayah}`;
      if (seen.has(id)) continue;
      seen.add(id);
      out.push(id);
    }
  }
  return out;
}

/**
 * Shared supplementary-hadith collector for both path ayahs and inline
 * evidence ayahs. Ordering is critical and preserved everywhere:
 * `asbab_nuzul` first (leading context), then `explains`, then `confirms`.
 */
function collectSupplementaryHadithsForAyah(
  ayahId: string,
  nodesById: Map<string, GraphNode>,
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>,
  activeLayers: Set<ProvenanceLayer>,
  authFilter: AuthenticityFilter,
  maxPerAyah: number,
  excludedHadithIds: Set<string>
): SupplementaryHadith[] {
  const candidates: SupplementaryHadith[] = [];
  const seenHadiths = new Set<string>();

  for (const { neighbor, edge } of adjacency.get(ayahId) || []) {
    if (
      edge.kind !== "asbab_nuzul" &&
      edge.kind !== "explains" &&
      edge.kind !== "confirms"
    ) {
      continue;
    }
    if (!activeLayers.has(edge.l)) continue;
    if (seenHadiths.has(neighbor)) continue;
    const hadithNode = nodesById.get(neighbor);
    if (!hadithNode || hadithNode.type !== "hadith") continue;
    // Never duplicate a hadith that is itself an explicit path endpoint.
    if (excludedHadithIds.has(hadithNode.id)) continue;
    if (
      authFilter !== "all" &&
      hadithNode.hadithRef?.authenticity !== authFilter
    ) {
      continue;
    }
    seenHadiths.add(hadithNode.id);
    candidates.push({ node: hadithNode, edge });
  }

  if (candidates.length === 0) return [];

  candidates.sort((a, b) => {
    const ka = a.edge.kind ?? "explains";
    const kb = b.edge.kind ?? "explains";
    const pa = EDGE_KIND_PRIORITY[ka] ?? 9;
    const pb = EDGE_KIND_PRIORITY[kb] ?? 9;
    if (pa !== pb) return pa - pb;
    const wa = a.edge.w ?? 1;
    const wb = b.edge.w ?? 1;
    if (wa !== wb) return wa - wb;
    if (a.node.deg !== b.node.deg) return b.node.deg - a.node.deg;
    return a.node.id.localeCompare(b.node.id);
  });

  return candidates.slice(0, maxPerAyah);
}

/**
 * Attach directly linked hadiths to ayah nodes on a resolved Quranic path.
 *
 * The main path is never rewritten: each ayah keeps its place in the Quranic
 * backbone and receives up to `maxPerAyah` (1–3) supplementary hadiths via
 * `asbab_nuzul` / `explains` / `confirms` edges. `asbab_nuzul` narrations are
 * ranked first as leading revelation-context cards above the ayah step, while
 * `explains` / `confirms` (bayan / tatbik) stay nested below it as practical
 * application and secondary 3D arcs.
 */
export function attachSupplementaryHadiths(
  steps: PathStep[],
  nodesById: Map<string, GraphNode>,
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>,
  activeLayers: Set<ProvenanceLayer>,
  options: SupplementaryPathOptions = {}
): PathStep[] {
  const layers = activeLayers;
  const authFilter = options.authenticityFilter ?? "all";
  const visibleTypes = options.visibleTypes;
  const maxPerAyah = options.maxPerAyah ?? 3;
  const hadithVisible =
    layers.has("hadith") && (!visibleTypes || visibleTypes.has("hadith"));

  if (!hadithVisible) {
    return steps.map((step) => ({ ...step, supplementaryHadiths: undefined }));
  }

  const pathNodeIds = new Set(steps.map((step) => step.node.id));

  return steps.map((step) => {
    if (step.node.type !== "ayah") return { ...step };
    const supplementary = collectSupplementaryHadithsForAyah(
      step.node.id,
      nodesById,
      adjacency,
      layers,
      authFilter,
      maxPerAyah,
      pathNodeIds
    );
    if (supplementary.length === 0) return { ...step };
    return {
      ...step,
      supplementaryHadiths: supplementary,
    };
  });
}

/**
 * Expand evidence verses on direct non-ayah Connect steps (e.g. concept →
 * concept). Each step parses explicit `surah:ayah` references from its edge
 * labels and also finds Quranic ayahs directly connected to both endpoints in
 * the graph. Every evidence ayah gets the same supplementary hadith attachment
 * (and `asbab_nuzul` → `explains` → `confirms` ordering) as normal path ayahs.
 */
export function attachEvidenceAyahs(
  steps: PathStep[],
  nodesById: Map<string, GraphNode>,
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>,
  activeLayers: Set<ProvenanceLayer>,
  options: SupplementaryPathOptions = {}
): PathStep[] {
  if (steps.length < 2) return steps;

  const layers = activeLayers;
  const authFilter = options.authenticityFilter ?? "all";
  const visibleTypes = options.visibleTypes;
  const maxPerAyah = options.maxPerAyah ?? 3;
  const hadithVisible =
    layers.has("hadith") && (!visibleTypes || visibleTypes.has("hadith"));
  const pathNodeIds = new Set(steps.map((step) => step.node.id));

  const findSharedAyahIds = (aId: string, bId: string): string[] => {
    const aAyahs = new Set<string>();
    for (const { neighbor, edge } of adjacency.get(aId) || []) {
      if (!layers.has(edge.l)) continue;
      if (nodesById.get(neighbor)?.type === "ayah") aAyahs.add(neighbor);
    }
    if (aAyahs.size === 0) return [];
    const shared: string[] = [];
    const seen = new Set<string>();
    for (const { neighbor, edge } of adjacency.get(bId) || []) {
      if (!layers.has(edge.l)) continue;
      if (!aAyahs.has(neighbor) || seen.has(neighbor)) continue;
      if (nodesById.get(neighbor)?.type !== "ayah") continue;
      seen.add(neighbor);
      shared.push(neighbor);
    }
    return shared;
  };

  return steps.map((step, index) => {
    if (index === 0 || !step.viaEdge) return step;
    const prevNode = steps[index - 1]?.node;
    if (!prevNode) return step;
    // Only edges joining two non-ayah nodes need inline evidence expansion;
    // ayah steps already surface their own supplementary hadiths.
    if (prevNode.type === "ayah" || step.node.type === "ayah") return step;

    const labelRefs = new Set<string>();
    // Prefer the primary (Turkish) provenance label; fall back to English when
    // it carries no explicit references. This keeps ranges in the translated
    // label from duplicating the concise evidence list.
    const trIds = parseAyahReferenceIds(step.viaEdge.tr ?? "").filter(
      (id) => nodesById.get(id)?.type === "ayah"
    );
    const parsedIds =
      trIds.length > 0
        ? trIds
        : parseAyahReferenceIds(step.viaEdge.en ?? "").filter(
            (id) => nodesById.get(id)?.type === "ayah"
          );
    for (const id of parsedIds) {
      labelRefs.add(id);
    }
    const sharedRefs = new Set(findSharedAyahIds(prevNode.id, step.node.id));

    const orderedIds: string[] = [];
    for (const id of parsedIds) {
      if (!labelRefs.has(id) || orderedIds.includes(id)) continue;
      orderedIds.push(id);
    }
    for (const id of sharedRefs) {
      if (!orderedIds.includes(id)) orderedIds.push(id);
    }
    if (orderedIds.length === 0) return step;

    const evidenceAyahs: EvidenceAyah[] = [];
    for (const ayahId of orderedIds) {
      const ayahNode = nodesById.get(ayahId);
      if (!ayahNode || ayahNode.type !== "ayah") continue;

      // Prefer an active edge linking the verse directly to either endpoint.
      let linkEdge: GraphEdge | undefined;
      for (const endpointId of [prevNode.id, step.node.id]) {
        const links = adjacency.get(endpointId) || [];
        const match =
          links.find(
            ({ neighbor, edge }) =>
              neighbor === ayahId && layers.has(edge.l)
          ) ?? links.find(({ neighbor }) => neighbor === ayahId);
        if (match) {
          linkEdge = match.edge;
          break;
        }
      }

      let supplementaryHadiths: SupplementaryHadith[] | undefined;
      if (hadithVisible) {
        const list = collectSupplementaryHadithsForAyah(
          ayahId,
          nodesById,
          adjacency,
          layers,
          authFilter,
          maxPerAyah,
          pathNodeIds
        );
        if (list.length > 0) supplementaryHadiths = list;
      }

      evidenceAyahs.push({
        node: ayahNode,
        viaEdge: linkEdge,
        fromLabel: labelRefs.has(ayahId),
        shared: sharedRefs.has(ayahId),
        supplementaryHadiths,
      });
    }

    if (evidenceAyahs.length === 0) return step;
    return { ...step, evidenceAyahs };
  });
}

/**
 * Weighted shortest path (Dijkstra) over active provenance layers.
 *
 * Quran-first epistemology:
 *  - The primary path is computed strictly across the Quranic graph (`ayah`,
 *    `surah`, `concept`, `root`, `person`, `nation`, `place`, `story`).
 *    `hadith` and `narrator` nodes are excluded as bridge nodes, so no hadith
 *    can ever replace or shortcut a Quranic verse.
 *  - `hadith ↔ concept` (`related_concept`) edges are never traversed: hadiths
 *    are supplementary bayan / tatbik, not conceptual shortcuts.
 *  - Only when the user explicitly selects a `hadith` or `narrator` as the
 *    Start or End point may the search traverse `asbab_nuzul` / `explains` /
 *    `confirms` (and `transmitted_to` when `allowTransmission` / Show Isnad
 *    Chains is on) to reach the Quranic graph.
 *  - Hadith nodes are filtered by the authenticity setting; narrator traversal
 *    additionally requires the narrator type to be enabled.
 */
export function findShortestPath(
  startId: string,
  endId: string,
  nodesById: Map<string, GraphNode>,
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>,
  activeLayers: Set<ProvenanceLayer>,
  options: PathOptions = {}
): PathStep[] | null {
  if (!nodesById.has(startId) || !nodesById.has(endId)) return null;
  if (startId === endId) {
    return [{ node: nodesById.get(startId)! }];
  }

  const startNode = nodesById.get(startId)!;
  const endNode = nodesById.get(endId)!;
  const layers = options.activeLayers ?? activeLayers;
  const isHadithOrNarrator = (node: GraphNode) =>
    node.type === "hadith" || node.type === "narrator";
  const explicitEndpoint = isHadithOrNarrator(startNode) || isHadithOrNarrator(endNode);
  const endpointHasNarrator =
    startNode.type === "narrator" || endNode.type === "narrator";
  const allowTransmission = Boolean(options.allowTransmission);
  const authFilter = options.authenticityFilter ?? "all";
  const visibleTypes = options.visibleTypes;
  const narratorGenFilter = options.narratorGenerationFilter ?? "all";
  const pathMode: ConnectPathMode = options.pathMode ?? "concise";

  const isNodeAllowed = (node: GraphNode, isEndpoint: boolean): boolean => {
    if (isEndpoint) return true;

    // Strict Quran-only backbone: hadiths and narrators never form the
    // primary bridge unless an endpoint was explicitly chosen from them.
    if (!explicitEndpoint && isHadithOrNarrator(node)) return false;

    if (node.type === "hadith") {
      if (!layers.has("hadith")) return false;
      if (visibleTypes && !visibleTypes.has("hadith")) return false;
      if (authFilter !== "all" && node.hadithRef?.authenticity !== authFilter) {
        return false;
      }
      // Only a narrator endpoint needs an intermediate hadith: it is reached
      // through the isnad chain, which requires Show Isnad Chains. An explicit
      // hadith endpoint already connects to the Quran directly via
      // `explains` / `confirms`; other hadiths must not form a bridge.
      if (!(endpointHasNarrator && allowTransmission)) return false;
    } else if (node.type === "narrator") {
      if (!layers.has("hadith") || !allowTransmission) return false;
      if (visibleTypes && !visibleTypes.has("narrator") && !explicitEndpoint) {
        return false;
      }
      if (
        narratorGenFilter !== "all" &&
        node.narratorRef?.generation !== narratorGenFilter
      ) {
        return false;
      }
    }
    return true;
  };

  const dist = new Map<string, number>([[startId, 0]]);
  const parent = new Map<string, { prev: string; edge: GraphEdge }>();
  const visited = new Set<string>();
  const queue: { id: string; cost: number }[] = [{ id: startId, cost: 0 }];

  while (queue.length > 0) {
    // Pop lowest-cost node
    let minIdx = 0;
    for (let i = 1; i < queue.length; i++) {
      if (queue[i].cost < queue[minIdx].cost) minIdx = i;
    }
    const cur = queue.splice(minIdx, 1)[0];
    if (visited.has(cur.id)) continue;
    visited.add(cur.id);

    if (cur.id === endId) {
      const steps: PathStep[] = [];
      let walker: string | undefined = endId;
      while (walker) {
        const node = nodesById.get(walker)!;
        const p = parent.get(walker);
        steps.push({ node, viaEdge: p?.edge });
        walker = p?.prev;
      }
      steps.reverse();
      return steps;
    }

    const srcNode = nodesById.get(cur.id);
    const neighbors = adjacency.get(cur.id) || [];
    for (const { neighbor, edge } of neighbors) {
      if (!layers.has(edge.l) || visited.has(neighbor)) continue;
      if (edge.kind === "transmitted_to" && !allowTransmission) continue;
      // Hadith ↔ concept links are commentary, never pathfinding shortcuts.
      if (edge.kind === "related_concept") continue;
      const dstNode = nodesById.get(neighbor);
      if (!dstNode || !isNodeAllowed(dstNode, neighbor === endId)) continue;

      let stepCost = 1.0;
      if (edge.kind === "transmitted_to") {
        // Narrator hops are deliberately costly: they are optional bridges,
        // not shortcuts around the semantic ontology.
        stepCost = 1.35 * (edge.w || 1);
      } else if (edge.l === "hadith") {
        stepCost = 0.45 * (edge.w || 1);
      } else if (edge.l === "crossref" && neighbor !== endId) {
        stepCost = 2.4;
      } else if (dstNode.type === "ayah" && neighbor !== endId) {
        stepCost = 2.6;
      } else if (dstNode.type === "surah" && neighbor !== endId) {
        stepCost = 1.8;
      } else if (edge.l === "narrative" && dstNode.type === "person") {
        stepCost = 0.85;
      }

      if (
        pathMode === "verse-rich" &&
        srcNode &&
        !isHadithOrNarrator(srcNode) &&
        !isHadithOrNarrator(dstNode) &&
        srcNode.type !== "ayah" &&
        dstNode.type !== "ayah"
      ) {
        // Verse-rich mode strongly penalizes direct ontology shortcuts
        // (concept → concept, concept → place, root → concept, ...). Routing
        // through a shared/direct Quranic ayah becomes cheaper, so the path
        // surfaces ayah nodes and their linked asbab_nuzul / explains /
        // confirms hadiths. Applied even when the target is an endpoint so a
        // direct concept → concept finish cannot bypass an available ayah.
        stepCost = Math.max(
          stepCost,
          VERSE_RICH_DIRECT_EDGE_COST * (edge.w || 1)
        );
      }

      const nextCost = cur.cost + stepCost;
      if (nextCost < (dist.get(neighbor) ?? Infinity)) {
        dist.set(neighbor, nextCost);
        parent.set(neighbor, { prev: cur.id, edge });
        queue.push({ id: neighbor, cost: nextCost });
      }
    }
  }

  return null;
}
