export type Locale = "tr" | "en";

export type LayoutMode = "firmament" | "spiral" | "sphere";

export type NodeType =
  | "ayah"
  | "surah"
  | "person"
  | "nation"
  | "place"
  | "story"
  | "concept"
  | "root";

export type ProvenanceLayer =
  | "structural"
  | "linguistic"
  | "narrative"
  | "thematic"
  | "crossref";

export type RevelationFilter = "all" | "meccan" | "medinan";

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
  pos: {
    firmament: [number, number, number];
    spiral: [number, number, number];
    sphere: [number, number, number];
  };
}

export interface GraphEdge {
  s: string;
  t: string;
  l: ProvenanceLayer;
  tr: string;
  en: string;
  w: number;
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

export interface PathStep {
  node: GraphNode;
  viaEdge?: GraphEdge;
}
