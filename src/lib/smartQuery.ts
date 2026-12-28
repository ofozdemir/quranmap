import type {
  FirmamentGraphData,
  GraphNode,
  HadithSearchIndex,
  Locale,
  SearchFilters,
  VersesMap,
} from "@/types/firmament";
import {
  collectAsbabNuzulEntries,
  isAsbabNuzulQuery,
  matchesSearchFilters,
  normalizeText,
  searchFirmament,
} from "./graphUtils";

export interface SmartQueryChip {
  label: string;
  nodeId: string;
}

export type SmartQueryResult =
  | {
      kind: "connect";
      title: string;
      fromNode: GraphNode;
      toNode: GraphNode;
    }
  | {
      kind: "highlight";
      title: string;
      subtitle: string;
      nodeIds: string[];
      /** Optional paired chips (e.g. ayah ↔ hadith rows) for the bottom toast. */
      chips?: SmartQueryChip[];
      /** Optional semantic emphasis used by the 3D scene. */
      emphasis?: "asbab_nuzul";
    };

const STOP_SUFFIXES_TR = [
  "aynı ayette nerede geçer",
  "aynı ayette geçiyor",
  "aynı ayette",
  "birlikte geçtiği ayetler",
  "geçtiği ayetler",
  "geçtiği yerler",
  "nerede geçer",
  "ayetlerini göster",
  "ayetleri",
  "kökünden ayetler",
  "kökü ayetleri",
  "kökü",
  "göster",
  "bul",
];

const STOP_SUFFIXES_EN = [
  "in the same verse",
  "appearing together",
  "verses mentioning",
  "verses about",
  "verses with",
  "verses",
  "occurrences",
  "show me",
  "find",
];

function stripNoise(q: string): string {
  let s = normalizeText(q);
  for (const suf of [...STOP_SUFFIXES_TR, ...STOP_SUFFIXES_EN]) {
    const ns = normalizeText(suf);
    if (s.includes(ns)) {
      s = s.replace(ns, " ").trim();
    }
  }
  return s.replace(/\s+/g, " ").trim();
}

function collectTermAyahIds(
  term: string,
  graph: FirmamentGraphData,
  verses: VersesMap | null,
  rootVerseIndex: Map<string, string[]> | null,
  locale: Locale
): Set<string> {
  const out = new Set<string>();
  const norm = normalizeText(term);
  if (!norm || norm.length < 2) return out;

  // 1. Direct Arabic root match (exact normalized root)
  if (graph.allRoots && rootVerseIndex) {
    for (const rootAr of Object.keys(graph.allRoots)) {
      if (normalizeText(rootAr) === norm) {
        const list = rootVerseIndex.get(rootAr) || [];
        for (const ak of list) out.add(`a:${ak}`);
      }
    }
  }

  // 2. Curated ontology nodes matching this term
  const hits = searchFirmament(
    term,
    graph.nodes,
    null,
    locale,
    4,
    null,
    graph.edges
  );
  for (const h of hits) {
    if (h.score < 70) continue;
    const n = h.node;
    if (n.type === "root") {
      const occ =
        graph.rootAyahs[n.id] ||
        (rootVerseIndex ? rootVerseIndex.get(n.nameAr) || [] : []);
      for (const ak of occ) out.add(`a:${ak}`);
    } else if (n.type === "surah" && n.surah) {
      for (const gn of graph.nodes) {
        if (gn.type === "ayah" && gn.surah === n.surah) out.add(gn.id);
      }
    } else if (n.keyAyahs) {
      for (const ak of n.keyAyahs) out.add(`a:${ak}`);
    }
  }

  // 3. Full-text verse search across Turkish, English, Arabic
  if (verses) {
    for (const key of Object.keys(verses)) {
      const v = verses[key];
      if (
        normalizeText(v.tr).includes(norm) ||
        normalizeText(v.en).includes(norm) ||
        normalizeText(v.ar).includes(norm)
      ) {
        out.add(`a:${key}`);
      }
    }
  }

  return out;
}

/* ───────────────────────── Phase 9: Hadith smart-query intents ───────────────────────── */

const HADITH_TOPIC_STOP = new Set([
  // Turkish query words / suffixes (normalized)
  "hadis", "hadisi", "hadisin", "hadise", "hadiste", "hadisler", "hadisleri", "hadislerin",
  "hadislerde", "hadislerden", "hadislerle", "hadislere", "rivayet", "rivayeti", "rivayetler",
  "rivayetleri", "aciklayan", "aciklayanlar", "aciklar", "acikliyor", "acikladigi", "aciklama",
  "aciklayin", "teyit", "eden", "edenler", "destekleyen", "destekleyenler", "destekliyor",
  "dogrulayan", "dogruluyor", "hakkinda", "hakkindaki", "ilgili", "ile", "dair", "olan",
  "olanlar", "nelerdir", "neler", "goster", "bul", "listele", "bana", "bu", "ve", "ya", "mi",
  "midir", "en", "cok", "hangi", "kac", "tane", "anlatan", "anlatanlar", "sahih", "muallak",
  "muallaq", "buhari", "bukhari", "buharinin", "bukharinin",
  // English
  "hadith", "hadiths", "hadiths'", "explaining", "explain", "explains", "explained", "confirming",
  "confirms", "confirm", "corroborating", "corroborates", "corroborate", "about", "regarding",
  "related", "on", "that", "which", "the", "of", "to", "show", "me", "list", "links", "link",
  "linked", "connected", "in", "for", "a", "an", "with", "what", "are", "is", "which",
  "sahih", "muallaq", "muallak", "bukhari", "buhari", "narrating", "narrated",
]);

type HadithIntentMode = "explains" | "confirms" | "all";

function extractHadithTopic(norm: string): { topic: string; mode: HadithIntentMode } {
  let mode: HadithIntentMode = "all";
  if (/(acikla|explain)/.test(norm)) mode = "explains";
  else if (/(teyit|destekle|dogrula|confirm|corroborat)/.test(norm)) mode = "confirms";
  const tokens = norm
    .split(/\s+/)
    .map((t) => t.replace(/[?!.,;:()[\]"“”]+/g, ""))
    .filter((t) => t.length >= 2 && !HADITH_TOPIC_STOP.has(t) && !/^\d+$/.test(t));
  return { topic: tokens.join(" ").trim(), mode };
}

function ontologyTokens(node: GraphNode): string[] {
  const strings = [node.nameTr, node.nameEn, node.nameAr, ...(node.aliases ?? [])];
  const out = new Set<string>();
  for (const str of strings) {
    for (const tok of normalizeText(str).split(/[^a-z0-9\u0600-\u06FF]+/)) {
      if (tok.length >= 2) out.add(tok);
    }
  }
  return [...out];
}

function findTopicTargets(topic: string, graph: FirmamentGraphData): GraphNode[] {
  const queryTokens = topic.split(" ").filter((t) => t.length >= 2);
  if (queryTokens.length === 0) return [];
  const candidates: { node: GraphNode; score: number }[] = [];
  for (const node of graph.nodes) {
    if (!["concept", "person", "place", "story", "nation"].includes(node.type)) continue;
    const tokens = ontologyTokens(node);
    let score = 0;
    let matchedAll = true;
    for (const qt of queryTokens) {
      let best = 0;
      for (const ct of tokens) {
        if (ct === qt) best = Math.max(best, 90);
        else if (qt.length >= 3 && ct.length >= 3 && (ct.startsWith(qt) || qt.startsWith(ct))) {
          best = Math.max(best, 70);
        }
      }
      if (best === 0) {
        matchedAll = false;
        break;
      }
      score += best;
    }
    if (!matchedAll) continue;
    const fullTr = normalizeText(node.nameTr);
    const fullEn = normalizeText(node.nameEn);
    if (fullTr === topic || fullEn === topic) score += 40;
    if (score >= 70) candidates.push({ node, score });
  }
  candidates.sort((a, b) => b.score - a.score || b.node.deg - a.node.deg);
  if (candidates.length === 0) return [];
  const top = candidates[0].score;
  return candidates.filter((c) => c.score >= top - 15).slice(0, 3).map((c) => c.node);
}

function findHadithTopicMatches(
  topic: string,
  mode: HadithIntentMode,
  graph: FirmamentGraphData,
  hadithSearch: HadithSearchIndex | null
): { targetIds: string[]; targetLabel: string; hadithIds: string[] } | null {
  const targets = findTopicTargets(topic, graph);
  if (targets.length === 0) return null;
  const targetIds = new Set(targets.map((t) => t.id));

  // Ayahs that the existing Quran ontology already connects to the target(s).
  const targetAyahs = new Set<string>();
  for (const t of targets) if (t.type === "ayah") targetAyahs.add(t.id);
  for (const e of graph.edges) {
    if (e.l === "hadith") continue;
    if (targetIds.has(e.s) && e.t.startsWith("a:")) targetAyahs.add(e.t);
    if (targetIds.has(e.t) && e.s.startsWith("a:")) targetAyahs.add(e.s);
  }

  const hadithNodes = graph.nodes.filter((n) => n.type === "hadith");
  const relatedByHadith = new Map<string, string[]>();
  const linksByHadith = new Map<string, { target: string; kind: string }[]>();
  for (const e of graph.edges) {
    if (e.l !== "hadith" || e.kind === "transmitted_to") continue;
    if (!e.s.startsWith("h:")) continue;
    if (e.kind === "related_concept") {
      const arr = relatedByHadith.get(e.s) ?? [];
      arr.push(e.t);
      relatedByHadith.set(e.s, arr);
    } else if (
      e.kind === "asbab_nuzul" ||
      e.kind === "explains" ||
      e.kind === "confirms"
    ) {
      const arr = linksByHadith.get(e.s) ?? [];
      arr.push({ target: e.t, kind: e.kind });
      linksByHadith.set(e.s, arr);
    }
  }

  const matched: { id: string; score: number }[] = [];
  for (const h of hadithNodes) {
    const directRelated = (relatedByHadith.get(h.id) ?? []).some((t) => targetIds.has(t));
    const linksToTopicAyahs = (linksByHadith.get(h.id) ?? []).filter((l) => targetAyahs.has(l.target));
    const modeLinks = linksToTopicAyahs.filter(
      (l) =>
        mode === "all" ||
        l.kind === mode ||
        (mode === "explains" && l.kind === "asbab_nuzul")
    );
    let score = 0;
    if (directRelated) score += 2;
    if (modeLinks.length > 0) score += 3 + modeLinks.length;
    else if (mode === "all" && linksToTopicAyahs.length > 0) score += 2;
    // For an “explaining” query, a direct ontology link is an explanation anchor;
    // for “confirming”, require at least one confirming link to a topic verse.
    if (mode === "confirms" && modeLinks.length === 0) score = 0;
    if (score > 0) matched.push({ id: h.id, score });
  }

  let hadithIds = matched.sort((a, b) => b.score - a.score).map((m) => m.id);

  // Graceful fallback when the topic is not in the curated ontology but the
  // lazy full-text index has loaded. Only surface narrations that actually
  // exist in the merged 3D graph so the highlight/toast never points at
  // phantom nodes.
  if (hadithIds.length === 0 && hadithSearch) {
    const normTopic = normalizeText(topic);
    const existingHadithIds = new Set(hadithNodes.map((h) => h.id));
    hadithIds = hadithSearch.entries
      .filter(
        (e) =>
          existingHadithIds.has(e.nodeId) &&
          (e.normTr.includes(normTopic) ||
            e.normEn.includes(normTopic) ||
            e.normAr.includes(normTopic))
      )
      .slice(0, 8)
      .map((e) => e.nodeId);
  }
  if (hadithIds.length === 0) return null;

  return {
    targetIds: [...targetIds],
    targetLabel: targets[0].nameEn,
    hadithIds,
  };
}

/**
 * Restrict a smart-query result to nodes matching the active Omni-Search
 * filter chips. Connect queries require both endpoints to pass.
 */
export function filterSmartQueryResult(
  result: SmartQueryResult | null,
  nodesById: Map<string, GraphNode>,
  filters: SearchFilters,
  locale: Locale
): SmartQueryResult | null {
  if (!result) return null;
  if (
    filters.period === "all" &&
    filters.nodeType === "all" &&
    filters.surah == null
  ) {
    return result;
  }

  if (result.kind === "connect") {
    return matchesSearchFilters(result.fromNode, filters) &&
      matchesSearchFilters(result.toNode, filters)
      ? result
      : null;
  }

  const nodeIds = result.nodeIds.filter((id) => {
    const n = nodesById.get(id);
    return Boolean(n && matchesSearchFilters(n, filters));
  });
  if (nodeIds.length === 0) return null;
  if (nodeIds.length === result.nodeIds.length) return result;

  const allowed = new Set(nodeIds);
  const subtitle = /^\d+/.test(result.subtitle)
    ? result.subtitle.replace(/^\d+/, String(nodeIds.length))
    : locale === "tr"
      ? `${nodeIds.length} eşleşen düğüm filtreye göre vurgulandı`
      : `${nodeIds.length} matching nodes highlighted after filters`;

  return {
    ...result,
    subtitle,
    nodeIds,
    chips: result.chips?.filter((chip) => allowed.has(chip.nodeId)),
  };
}

export function parseAndRunSmartQuery(
  rawQuery: string,
  graph: FirmamentGraphData,
  verses: VersesMap | null,
  rootVerseIndex: Map<string, string[]> | null,
  locale: Locale,
  hadithSearch: HadithSearchIndex | null = null
): SmartQueryResult | null {
  const q = rawQuery.trim();
  if (!q) return null;
  const norm = normalizeText(q);

  // 1. Connect intent: "X -> Y", "X'ten Y'ye bağ kur", "connect X to Y"
  const arrowMatch = q.match(/^(.+?)\s*(?:->|→)\s*(.+)$/);
  const trConnectMatch = q.match(
    /^(.+?)(?:'?[td][ae]n|'?\s+ile)\s+(.+?)(?:'?[yae]a?\s+(?:ba[ğg]\s*kur|yol\s*bul|ba[ğg]lant[ıi]))/i
  );
  const enConnectMatch = q.match(
    /^(?:connect|path\s+from|link)\s+(.+?)\s+(?:to|and|with)\s+(.+)$/i
  );

  const pairMatch = arrowMatch || trConnectMatch || enConnectMatch;
  if (pairMatch) {
    const aHits = searchFirmament(
      pairMatch[1].trim(),
      graph.nodes,
      verses,
      locale,
      3,
      null,
      graph.edges
    );
    const bHits = searchFirmament(
      pairMatch[2].trim(),
      graph.nodes,
      verses,
      locale,
      3,
      null,
      graph.edges
    );
    if (aHits.length > 0 && bHits.length > 0) {
      const fromNode = aHits[0].node;
      const toNode = bHits[0].node;
      return {
        kind: "connect",
        title: `${locale === "tr" ? fromNode.nameTr : fromNode.nameEn} → ${
          locale === "tr" ? toNode.nameTr : toNode.nameEn
        }`,
        fromNode,
        toNode,
      };
    }
  }

  // 1a. Asbab al-Nuzul / Sebeb-i Nüzul: highlight every linked ayah + hadith
  // pair and emphasize the curved provenance arcs between them.
  if (isAsbabNuzulQuery(q)) {
    const entries = collectAsbabNuzulEntries(graph.nodes, graph.edges, locale);
    if (entries.length > 0) {
      const nodeIds: string[] = [];
      const seen = new Set<string>();
      const chips: SmartQueryChip[] = [];
      for (const entry of entries) {
        for (const id of [entry.ayah.id, entry.hadith.id]) {
          if (seen.has(id)) continue;
          seen.add(id);
          nodeIds.push(id);
        }
        chips.push({ label: entry.pairLabel, nodeId: entry.ayah.id });
      }
      return {
        kind: "highlight",
        title:
          locale === "tr"
            ? "Sebeb-i Nüzul Bağlantıları"
            : "Asbab al-Nuzul Links",
        subtitle:
          locale === "tr"
            ? `${entries.length} Sebeb-i Nüzul bağlantısı 3D'de vurgulandı`
            : `${entries.length} Asbab al-Nuzul link${entries.length === 1 ? "" : "s"} highlighted in 3D`,
        nodeIds,
        chips,
        emphasis: "asbab_nuzul",
      };
    }
  }

  // 1b. “Bukhari links to 2:255” / “Buhârî’nin 2:255 ile bağlantısı”
  if (/(bukhar|buhar)/.test(norm)) {
    const coord = norm.match(/(\d{1,3})\s*[:./]\s*(\d{1,3})/);
    if (coord) {
      const ayahId = `a:${parseInt(coord[1], 10)}:${parseInt(coord[2], 10)}`;
      const ayahNode = graph.nodes.find((n) => n.id === ayahId && n.type === "ayah");
      if (ayahNode) {
        const linked = graph.nodes
          .filter(
            (n) =>
              n.type === "hadith" &&
              graph.edges.some(
                (e) =>
                  e.s === n.id &&
                  e.t === ayahId &&
                  (e.kind === "asbab_nuzul" ||
                    e.kind === "explains" ||
                    e.kind === "confirms")
              )
          )
          .map((n) => n.id);
        if (linked.length > 0) {
          return {
            kind: "highlight",
            title:
              locale === "tr"
                ? `Buhârî → ${ayahNode.key ?? coord[0] + ":" + coord[1]}`
                : `Bukhari → ${ayahNode.key ?? coord[0] + ":" + coord[1]}`,
            subtitle:
              locale === "tr"
                ? `${linked.length} Buhârî rivayeti bu ayete bağlı`
                : `${linked.length} Bukhari narration${linked.length === 1 ? "" : "s"} linked to this verse`,
            nodeIds: linked,
          };
        }
      }
    }
  }

  // 1c. “Hadiths explaining prayer” / “Namazı açıklayan hadisler”
  if (norm.includes("hadis") || /\bhadiths?\b/.test(norm)) {
    const { topic, mode } = extractHadithTopic(norm);
    if (topic) {
      const res = findHadithTopicMatches(topic, mode, graph, hadithSearch);
      if (res) {
        const targetNode = graph.nodes.find((n) => n.id === res.targetIds[0]);
        const topicLabel =
          targetNode ? (locale === "tr" ? targetNode.nameTr : targetNode.nameEn) : topic;
        const title =
          locale === "tr"
            ? mode === "explains"
              ? `“${topicLabel}” hakkındaki açıklayıcı hadisler`
              : mode === "confirms"
                ? `“${topicLabel}” konusunu teyit eden hadisler`
                : `“${topicLabel}” ile ilgili hadisler`
            : mode === "explains"
              ? `Hadiths explaining ${topicLabel}`
              : mode === "confirms"
                ? `Hadiths confirming ${topicLabel}`
                : `Hadiths about ${topicLabel}`;
        return {
          kind: "highlight",
          title,
          subtitle:
            locale === "tr"
              ? `${res.hadithIds.length} hadis 3D uzayda vurgulandı`
              : `${res.hadithIds.length} hadith${res.hadithIds.length === 1 ? "" : "s"} highlighted in 3D`,
          nodeIds: res.hadithIds,
        };
      }
    }
  }

  // 2. Sajda / Prostration verses
  if (
    norm.includes("secde ayet") ||
    norm.includes("tilavet secde") ||
    norm.includes("sajda") ||
    norm.includes("prostration verse")
  ) {
    const ids = graph.nodes
      .filter((n) => n.type === "ayah" && n.sajda)
      .map((n) => n.id);
    if (ids.length > 0) {
      return {
        kind: "highlight",
        title: locale === "tr" ? "Tilâvet Secdesi Ayetleri" : "Verses of Prostration (Sajdah)",
        subtitle:
          locale === "tr"
            ? `${ids.length} secde ayeti 3D uzayda vurgulandı`
            : `${ids.length} prostration verses highlighted in 3D`,
        nodeIds: ids,
      };
    }
  }

  // 3. Juz queries (e.g. "28. cüz medeni", "juz 30", "30. cüz")
  const juzMatch = norm.match(/(?:(\d{1,2})\.?\s*(?:cuz|juz)|(?:cuz|juz)\s*(\d{1,2}))/);
  if (juzMatch) {
    const juzNum = parseInt(juzMatch[1] || juzMatch[2], 10);
    if (juzNum >= 1 && juzNum <= 30) {
      const wantMeccan = norm.includes("mekk") || norm.includes("mecc");
      const wantMedinan = norm.includes("meden") || norm.includes("medin");
      const revFilter = wantMeccan ? "meccan" : wantMedinan ? "medinan" : null;

      const matchedNodes = graph.nodes.filter((n) => {
        if (n.type !== "ayah" || n.juz !== juzNum) return false;
        if (revFilter && n.rev !== revFilter) return false;
        return true;
      });
      if (matchedNodes.length > 0) {
        const revLabel =
          revFilter === "meccan"
            ? locale === "tr"
              ? " (Mekkî)"
              : " (Meccan)"
            : revFilter === "medinan"
              ? locale === "tr"
                ? " (Medenî)"
                : " (Medinan)"
              : "";
        return {
          kind: "highlight",
          title:
            locale === "tr"
              ? `${juzNum}. Cüz Ayetleri${revLabel}`
              : `Juz ${juzNum} Verses${revLabel}`,
          subtitle:
            locale === "tr"
              ? `${matchedNodes.length} ayet 3D gök kubbede parlatıldı`
              : `${matchedNodes.length} verses illuminated in 3D`,
          nodeIds: matchedNodes.map((n) => n.id),
        };
      }
    }
  }

  // 4. First N Revelation (Nuzul) surahs (e.g. "ilk 10 sure", "nüzul ilk 5")
  const nuzulFirstMatch = norm.match(/(?:ilk|first)\s+(\d{1,2})\s+(?:sure|surah)/);
  if (nuzulFirstMatch) {
    const lim = Math.min(114, Math.max(1, parseInt(nuzulFirstMatch[1], 10)));
    const ids = graph.nodes
      .filter((n) => (n.type === "surah" || n.type === "ayah") && (n.nuzul ?? 999) <= lim)
      .map((n) => n.id);
    if (ids.length > 0) {
      return {
        kind: "highlight",
        title:
          locale === "tr"
            ? `Nüzul Sırasına Göre İlk ${lim} Sure`
            : `First ${lim} Surahs by Revelation Order`,
        subtitle:
          locale === "tr"
            ? `${ids.length} sure ve ayet düğümü vurgulandı`
            : `${ids.length} surah and verse stars highlighted`,
        nodeIds: ids,
      };
    }
  }

  // 5. Multi-term intersection ("sabır ve şükür", "musa ile hızır", "patience and gratitude")
  const cleaned = stripNoise(q);
  const splitParts = cleaned
    .split(/\s+(?:ve|ile|and|with)\s+|\s*[+&]\s*/i)
    .map((p) => p.trim())
    .filter((p) => p.length >= 2);

  if (splitParts.length >= 2) {
    const termSets = splitParts.map((part) =>
      collectTermAyahIds(part, graph, verses, rootVerseIndex, locale)
    );
    const nonEmpty = termSets.filter((s) => s.size > 0);
    if (nonEmpty.length >= 2) {
      let intersection = new Set(nonEmpty[0]);
      for (let i = 1; i < nonEmpty.length; i++) {
        intersection = new Set(
          [...intersection].filter((id) => nonEmpty[i].has(id))
        );
      }
      if (intersection.size > 0) {
        return {
          kind: "highlight",
          title: `${splitParts.join(" + ")}`,
          subtitle:
            locale === "tr"
              ? `Kesişimde ${intersection.size} ortak ayet bulundu`
              : `${intersection.size} intersecting verses found`,
          nodeIds: [...intersection],
        };
      }
    }
  }

  // 6. Single-term constellation highlight when user clearly asks for "X ayetleri / X kökü"
  const askedConstellation =
    norm.includes("ayet") ||
    norm.includes("kok") ||
    norm.includes("verse") ||
    norm.includes("root");
  if (askedConstellation && cleaned.length >= 2) {
    const set = collectTermAyahIds(cleaned, graph, verses, rootVerseIndex, locale);
    if (set.size > 0) {
      return {
        kind: "highlight",
        title: q,
        subtitle:
          locale === "tr"
            ? `${set.size} eşleşen ayet 3D uzayda vurgulandı`
            : `${set.size} matching verses highlighted in 3D`,
        nodeIds: [...set],
      };
    }
  }

  return null;
}
