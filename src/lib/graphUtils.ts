import type {
  AuthenticityFilter,
  GraphEdge,
  GraphNode,
  HadithSearchIndex,
  Locale,
  NodeType,
  PathStep,
  ProvenanceLayer,
  VersesMap,
} from "@/types/firmament";
import { parseHadithReference } from "./hadith";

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

export function searchFirmament(
  query: string,
  nodes: GraphNode[],
  verses: VersesMap | null,
  locale: Locale,
  limit = 24,
  hadithSearch: HadithSearchIndex | null = null
): SearchHit[] {
  const raw = query.trim();
  if (!raw) return [];
  const norm = normalizeText(raw);

  // Direct surah:ayah shortcut e.g. "2:255" or "2 255"
  const coordMatch = raw.match(/^(\d{1,3})\s*[:./\s]\s*(\d{1,3})$/);
  const hits: SearchHit[] = [];
  const seenIds = new Set<string>();

  if (coordMatch) {
    const targetId = `a:${parseInt(coordMatch[1], 10)}:${parseInt(coordMatch[2], 10)}`;
    const exact = nodes.find((n) => n.id === targetId);
    if (exact) {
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
    if (exact) {
      hits.push({
        node: exact,
        score: 1400,
        snippet: locale === "tr" ? exact.descTr : exact.descEn,
      });
      seenIds.add(exact.id);
    }
  }

  // First pass: non-ayah nodes (surahs, prophets, concepts, roots, stories, places,
  // nations, hadiths, narrators) + exact ayah names.
  for (const node of nodes) {
    if (seenIds.has(node.id)) continue;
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
      if (seenIds.has(h.node.id)) continue;
      hits.push(h);
      seenIds.add(h.node.id);
    }
  }

  // Third pass: full-text search across all 6,236 verses if query >= 3 chars
  if (verses && norm.length >= 3 && hits.length < limit) {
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

      const trNorm = normalizeText(v.tr);
      const enNorm = normalizeText(v.en);
      const arNorm = normalizeText(v.ar);

      if (trNorm.includes(norm) || enNorm.includes(norm) || arNorm.includes(norm)) {
        const node = nodeById.get(nid);
        if (!node) continue;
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
}

/**
 * Weighted shortest path (Dijkstra) over active provenance layers.
 *
 * Hadith provenance:
 *  - `explains`, `confirms` and `related_concept` edges may be traversed in both
 *    directions (a verse can therefore reach the hadith that explains it) at a
 *    reduced cost, so a grounded hadith route is preferred over a plain
 *    concept-to-concept shortcut when both exist.
 *  - `transmitted_to` edges are traversed only when `allowTransmission` is on
 *    (the Show Isnad Chains toggle) or either endpoint is a narrator.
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
  const endpointIsNarrator =
    startNode.type === "narrator" || endNode.type === "narrator";
  const allowTransmission = Boolean(options.allowTransmission) || endpointIsNarrator;
  const authFilter = options.authenticityFilter ?? "all";
  const visibleTypes = options.visibleTypes;

  const isNodeAllowed = (node: GraphNode, isEndpoint: boolean): boolean => {
    if (isEndpoint) return true;
    if (node.type === "hadith") {
      if (!layers.has("hadith")) return false;
      if (visibleTypes && !visibleTypes.has("hadith")) return false;
      if (authFilter !== "all" && node.hadithRef?.authenticity !== authFilter) {
        return false;
      }
    } else if (node.type === "narrator") {
      if (!layers.has("hadith") || !allowTransmission) return false;
      // Explicit narrator endpoints override the narrator type toggle so that
      // choosing two narrators in Connect still follows their isnad links.
      if (visibleTypes && !visibleTypes.has("narrator") && !endpointIsNarrator) {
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

    const neighbors = adjacency.get(cur.id) || [];
    for (const { neighbor, edge } of neighbors) {
      if (!layers.has(edge.l) || visited.has(neighbor)) continue;
      if (edge.kind === "transmitted_to" && !allowTransmission) continue;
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
