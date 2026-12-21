import type {
  FirmamentGraphData,
  GraphNode,
  Locale,
  VersesMap,
} from "@/types/firmament";
import { normalizeText, searchFirmament } from "./graphUtils";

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
  const hits = searchFirmament(term, graph.nodes, null, locale, 4);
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

export function parseAndRunSmartQuery(
  rawQuery: string,
  graph: FirmamentGraphData,
  verses: VersesMap | null,
  rootVerseIndex: Map<string, string[]> | null,
  locale: Locale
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
    const aHits = searchFirmament(pairMatch[1].trim(), graph.nodes, verses, locale, 3);
    const bHits = searchFirmament(pairMatch[2].trim(), graph.nodes, verses, locale, 3);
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
