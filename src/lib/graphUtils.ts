import type {
  GraphEdge,
  GraphNode,
  Locale,
  PathStep,
  ProvenanceLayer,
  VersesMap,
} from "@/types/firmament";

/** Normalize Turkish/Latin diacritics and Arabic tashkeel for forgiving search. */
export function normalizeText(input: string): string {
  return input
    .toLowerCase()
    .replace(/[âä]/g, "a")
    .replace(/[îïı]/g, "i")
    .replace(/[ûü]/g, "u")
    .replace(/[ôö]/g, "o")
    .replace(/ğ/g, "g")
    .replace(/ş/g, "s")
    .replace(/ç/g, "c")
    .replace(/['’`‘ʿʾ]/g, "")
    // Strip Arabic diacritics (tashkeel) and normalize alef
    .replace(/[\u064B-\u065F\u0670\u06D6-\u06ED]/g, "")
    .replace(/[أإآٱ]/g, "ا")
    .trim();
}

export interface SearchHit {
  node: GraphNode;
  score: number;
  snippet?: string;
}

export function searchFirmament(
  query: string,
  nodes: GraphNode[],
  verses: VersesMap | null,
  locale: Locale,
  limit = 24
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

  // First pass: non-ayah nodes (surahs, prophets, concepts, roots, stories, places, nations) + exact ayah names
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
      if (d.includes(norm)) score += 25;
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

  // Second pass: full-text search across all 6,236 verses if query >= 3 chars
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

/** Weighted shortest path (Dijkstra) over active provenance layers, preferring semantic/genealogical chains over verse shortcuts. */
export function findShortestPath(
  startId: string,
  endId: string,
  nodesById: Map<string, GraphNode>,
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>,
  activeLayers: Set<ProvenanceLayer>
): PathStep[] | null {
  if (!nodesById.has(startId) || !nodesById.has(endId)) return null;
  if (startId === endId) {
    return [{ node: nodesById.get(startId)! }];
  }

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
      if (!activeLayers.has(edge.l) || visited.has(neighbor)) continue;
      const dstNode = nodesById.get(neighbor);
      if (!dstNode) continue;

      let stepCost = 1.0;
      if (edge.l === "crossref" && neighbor !== endId) {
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
