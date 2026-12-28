"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  BookOpen,
  Box,
  Check,
  CircleHelp,
  Compass,
  ExternalLink,
  GitCompare,
  Github,
  Globe,
  Layers,
  Library,
  List,
  RotateCcw,
  Sparkles,
  X,
} from "lucide-react";
import type {
  AuthenticityFilter,
  BookIsolation,
  ConnectPathMode,
  FirmamentGraphData,
  GraphEdge,
  GraphNode,
  HadithBookChunk,
  HadithBooksIndex,
  HadithNarratorsData,
  HadithSearchIndex,
  IsnadChain,
  Locale,
  NarratorGeneration,
  NarratorGenerationFilter,
  NodeType,
  PathStep,
  ProvenanceLayer,
  RevelationFilter,
  VersesMap,
} from "@/types/firmament";
import {
  attachEvidenceAyahs,
  attachSupplementaryHadiths,
  findShortestPath,
  searchFirmament,
} from "@/lib/graphUtils";
import { EMPTY_NARRATOR_LOD, resolveNarratorLod } from "@/lib/narratorLod";
import {
  formatBookNumber,
  formatBookOptionLabel,
  loadHadithBookTexts,
  loadHadithBooksIndex,
  loadHadithMeta,
  loadHadithNarrators,
  loadHadithSearchIndex,
  mergeHadithMeta,
} from "@/lib/hadith";
import {
  parseAndRunSmartQuery,
  type SmartQueryResult,
} from "@/lib/smartQuery";
import { GUIDE_CONTENT } from "@/lib/guideContent";
import { GITHUB_ISSUES_CHOOSER_URL, GITHUB_WIKI_URL } from "@/lib/links";
import {
  CURATED_JOURNEYS,
  SIRET_JOURNEY,
  THEMATIC_JOURNEYS,
  findCuratedJourney,
  resolveJourney,
  type JourneyCanvasState,
  type ResolvedJourneyStep,
  type SiretJourneyDef,
} from "@/lib/journeys";
import { TEXTS } from "@/lib/i18n";
import FirmamentCanvas from "./FirmamentCanvas";
import SearchBar from "./SearchBar";
import FilterPanel from "./FilterPanel";
import ConnectPanel from "./ConnectPanel";
import InspectorPanel from "./InspectorPanel";
import JourneyPlayer from "./JourneyPlayer";
import NodeMarker from "./NodeMarker";
import GuideModal from "./GuideModal";
import ListView from "./ListView";

const HELP_SEEN_STORAGE_KEY = "quran_firmament_help_seen";
const VIEW_MODE_STORAGE_KEY = "quran_firmament_view_mode";
const LOW_POWER_STORAGE_KEY = "quran_firmament_low_power";

type ViewMode = "3d" | "list";

function encodeQueryValue(value: string): string {
  // Keep node ids readable in the address bar (`?node=a:2:255`).
  return encodeURIComponent(value).replace(/%3A/gi, ":");
}

function buildQueryString(entries: [string, string][]): string {
  if (entries.length === 0) return "";
  return `?${entries
    .map(([key, value]) => `${key}=${encodeQueryValue(value)}`)
    .join("&")}`;
}

function parsePathModeParam(raw: string | null): ConnectPathMode {
  if (!raw) return "concise";
  const normalized = raw.trim().toLowerCase();
  return normalized === "rich" ||
    normalized === "verse-rich" ||
    normalized === "verserich"
    ? "verse-rich"
    : "concise";
}

async function copyToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard?.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to the legacy execCommand path.
  }
  try {
    const ta = document.createElement("textarea");
    ta.value = text;
    ta.setAttribute("readonly", "");
    ta.style.position = "fixed";
    ta.style.opacity = "0";
    document.body.appendChild(ta);
    ta.focus();
    ta.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(ta);
    return ok;
  } catch {
    return false;
  }
}

const ALL_NODE_TYPES: NodeType[] = [
  "ayah",
  "surah",
  "person",
  "nation",
  "place",
  "story",
  "concept",
  "root",
  "hadith",
  "narrator",
];

const ALL_LAYERS: ProvenanceLayer[] = [
  "hadith",
  "narrative",
  "thematic",
  "linguistic",
  "crossref",
  "structural",
];

const EMPTY_CHAINS: IsnadChain[] = [];

export default function QuranFirmamentApp() {
  const [locale, setLocale] = useState<Locale>("tr");
  const [graph, setGraph] = useState<FirmamentGraphData | null>(null);
  const [chains, setChains] = useState<IsnadChain[]>(EMPTY_CHAINS);
  const [verses, setVerses] = useState<VersesMap | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Phase 9/11 lazy data: meta is merged before the canvas mounts; per-book
  // text chunks, narrator bios and the full-text search index are fetched only
  // when first needed, then cached in memory (and by the loader module).
  const [bookChunks, setBookChunks] = useState<Record<number, HadithBookChunk>>(
    {}
  );
  const [bookLoading, setBookLoading] = useState<Record<number, boolean>>({});
  const [bookErrors, setBookErrors] = useState<Record<number, string | null>>({});
  const [hadithNarrators, setHadithNarrators] =
    useState<HadithNarratorsData | null>(null);
  const [hadithSearch, setHadithSearch] = useState<HadithSearchIndex | null>(null);
  const [hadithSearchLoading, setHadithSearchLoading] = useState(false);

  const [visibleTypes, setVisibleTypes] = useState<Set<NodeType>>(
    () => new Set(ALL_NODE_TYPES)
  );
  const [activeLayers, setActiveLayers] = useState<Set<ProvenanceLayer>>(
    () => new Set(ALL_LAYERS)
  );
  const [authenticityFilter, setAuthenticityFilter] =
    useState<AuthenticityFilter>("all");
  const [showIsnadChains, setShowIsnadChains] = useState(false);
  const [narratorGenerationFilter, setNarratorGenerationFilter] =
    useState<NarratorGenerationFilter>("all");
  const [revelationFilter, setRevelationFilter] = useState<RevelationFilter>("all");
  const [surahFilter, setSurahFilter] = useState<number | null>(null);
  const [showLabels, setShowLabels] = useState(true);
  const [booksIndex, setBooksIndex] = useState<HadithBooksIndex | null>(null);
  const [bookFilter, setBookFilter] = useState<number | null>(null);
  const [isolateBookLinks, setIsolateBookLinks] = useState(false);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [nav, setNav] = useState<{ history: string[]; index: number }>({
    history: [],
    index: -1,
  });
  const [focusSeq, setFocusSeq] = useState(0);
  const [resetSeq, setResetSeq] = useState(0);

  const [leftDrawer, setLeftDrawer] = useState<"filters" | "connect" | null>(null);
  const [fromId, setFromId] = useState<string | null>("p:adem");
  const [toId, setToId] = useState<string | null>("p:muhammed");
  const [pathSteps, setPathSteps] = useState<PathStep[] | null>(null);
  const [pathMode, setPathMode] = useState<ConnectPathMode>("concise");
  const [pathNotFound, setPathNotFound] = useState(false);
  const [pendingTrace, setPendingTrace] = useState<{
    from: string;
    to: string;
    mode?: ConnectPathMode;
  } | null>(null);
  const [queryHighlight, setQueryHighlight] = useState<{
    title: string;
    subtitle: string;
    nodeIds: string[];
    chips?: { label: string; nodeId: string }[];
    emphasis?: "asbab_nuzul";
  } | null>(null);

  // Phase 25/30 — curated multi-step guided journeys (Sîret + 3 thematic paths).
  const [activeJourneyId, setActiveJourneyId] = useState<string | null>(null);
  const [journeyStepIndex, setJourneyStepIndex] = useState(0);
  const journeyActive = activeJourneyId !== null;

  // Phase 26 — in-app Guide & Methodology modal + first-visit pulse hint.
  const [guideOpen, setGuideOpen] = useState(false);
  const [helpSeen, setHelpSeen] = useState(true);

  // Phase 31 — lightweight 2D list view + mobile / low-power mode.
  const [viewMode, setViewMode] = useState<ViewMode>("3d");
  const [lowPowerMode, setLowPowerMode] = useState(false);
  const [lowPowerSuggested, setLowPowerSuggested] = useState(false);

  // Phase 28 — shareable URL sync + clipboard toast.
  const [urlReady, setUrlReady] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  const t = TEXTS[locale];
  const guideUi = GUIDE_CONTENT[locale].ui;

  useEffect(() => {
    try {
      if (window.localStorage.getItem(HELP_SEEN_STORAGE_KEY) !== "1") {
        setHelpSeen(false);
      }
    } catch {
      // Storage unavailable (private mode / restricted context): keep the hint off.
    }
  }, []);

  // Phase 31 — detect coarse pointers, narrow viewports, low core counts and
  // reduced-motion preferences. Low-power mode is auto-enabled (and always
  // auto-suggested in the Filter Panel) on constrained devices.
  useEffect(() => {
    const reduceQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    const coarseQuery = window.matchMedia("(pointer: coarse)");

    const isConstrained = () => {
      const narrow = window.innerWidth <= 768;
      const coarse = coarseQuery.matches;
      const reduced = reduceQuery.matches;
      const cores =
        typeof navigator.hardwareConcurrency === "number"
          ? navigator.hardwareConcurrency
          : 8;
      const lowCores = cores > 0 && cores <= 4;
      return { narrow, coarse, reduced, lowCores };
    };

    const refreshSuggestion = () => {
      const flags = isConstrained();
      setLowPowerSuggested(
        flags.narrow || flags.coarse || flags.reduced || flags.lowCores
      );
    };

    const flags = isConstrained();
    const suggested =
      flags.narrow || flags.coarse || flags.reduced || flags.lowCores;
    setLowPowerSuggested(suggested);

    let savedLowPower: string | null = null;
    let savedViewMode: string | null = null;
    try {
      savedLowPower = window.localStorage.getItem(LOW_POWER_STORAGE_KEY);
      savedViewMode = window.localStorage.getItem(VIEW_MODE_STORAGE_KEY);
    } catch {
      // Storage unavailable: fall back to detected defaults.
    }
    if (savedLowPower === "1" || savedLowPower === "0") {
      setLowPowerMode(savedLowPower === "1");
    } else if (suggested) {
      setLowPowerMode(true);
    }
    if (savedViewMode === "3d" || savedViewMode === "list") {
      setViewMode(savedViewMode);
    }

    window.addEventListener("resize", refreshSuggestion);
    reduceQuery.addEventListener?.("change", refreshSuggestion);
    coarseQuery.addEventListener?.("change", refreshSuggestion);
    return () => {
      window.removeEventListener("resize", refreshSuggestion);
      reduceQuery.removeEventListener?.("change", refreshSuggestion);
      coarseQuery.removeEventListener?.("change", refreshSuggestion);
    };
  }, []);

  const handleViewModeChange = useCallback((mode: ViewMode) => {
    setViewMode(mode);
    try {
      window.localStorage.setItem(VIEW_MODE_STORAGE_KEY, mode);
    } catch {
      // Ignore storage write failures; the toggle still works for this session.
    }
  }, []);

  const handleToggleLowPower = useCallback(() => {
    setLowPowerMode((prev) => {
      const next = !prev;
      try {
        window.localStorage.setItem(LOW_POWER_STORAGE_KEY, next ? "1" : "0");
      } catch {
        // Ignore storage write failures; the toggle still works for this session.
      }
      return next;
    });
  }, []);

  // Fetch the base graph + compact hadith metadata together, then merge BEFORE
  // the first FirmamentCanvas mount (the canvas rebuilds its scene when `nodes`
  // changes). Full hadith texts and the search index remain lazy-loaded.
  useEffect(() => {
    let cancelled = false;
    const baseGraphPromise = fetch("/data/firmament-graph.json").then((res) => {
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return res.json() as Promise<FirmamentGraphData>;
    });
    const hadithMetaPromise = loadHadithMeta().catch((err) => {
      console.error("Hadith metadata load failed:", err);
      return null;
    });

    Promise.all([baseGraphPromise, hadithMetaPromise])
      .then(([baseData, hadithMeta]) => {
        if (cancelled) return;
        setChains(hadithMeta?.chains ?? EMPTY_CHAINS);
        setGraph(mergeHadithMeta(baseData, hadithMeta));
      })
      .catch((err) => {
        if (!cancelled) setLoadError(String(err));
      });

    fetch("/data/quran-verses.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: VersesMap) => {
        if (!cancelled) setVerses(data);
      })
      .catch((err) => {
        console.error("Verses load failed:", err);
      });

    loadHadithBooksIndex()
      .then((index) => {
        if (!cancelled) setBooksIndex(index);
      })
      .catch((err) => {
        console.error("Hadith books index load failed:", err);
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const requestHadithBook = useCallback((bookNo: number, forceRetry = false) => {
    setBookLoading((prev) => (prev[bookNo] ? prev : { ...prev, [bookNo]: true }));
    setBookErrors((prev) =>
      (prev[bookNo] ?? null) === null ? prev : { ...prev, [bookNo]: null }
    );
    loadHadithBookTexts(bookNo, forceRetry)
      .then((chunk) => {
        setBookChunks((prev) =>
          prev[bookNo] === chunk ? prev : { ...prev, [bookNo]: chunk }
        );
        setBookLoading((prev) =>
          prev[bookNo] ? { ...prev, [bookNo]: false } : prev
        );
      })
      .catch((err) => {
        console.error("Hadith book chunk load failed:", err);
        setBookErrors((prev) => ({ ...prev, [bookNo]: String(err) }));
        setBookLoading((prev) =>
          prev[bookNo] ? { ...prev, [bookNo]: false } : prev
        );
      });
  }, []);

  const requestHadithSearch = useCallback(() => {
    if (hadithSearch || hadithSearchLoading) return;
    setHadithSearchLoading(true);
    loadHadithSearchIndex()
      .then((data) => setHadithSearch(data))
      .catch((err) => console.error("Hadith search index load failed:", err))
      .finally(() => setHadithSearchLoading(false));
  }, [hadithSearch, hadithSearchLoading]);

  const { nodesById, adjacency } = useMemo(() => {
    const nMap = new Map<string, GraphNode>();
    const adj = new Map<string, { neighbor: string; edge: GraphEdge }[]>();
    if (!graph) return { nodesById: nMap, adjacency: adj };

    for (const n of graph.nodes) {
      nMap.set(n.id, n);
      adj.set(n.id, []);
    }
    for (const e of graph.edges) {
      adj.get(e.s)?.push({ neighbor: e.t, edge: e });
      adj.get(e.t)?.push({ neighbor: e.s, edge: e });
    }
    return { nodesById: nMap, adjacency: adj };
  }, [graph]);

  const hadithNodes = useMemo(
    () => (graph ? graph.nodes.filter((n) => n.type === "hadith") : []),
    [graph]
  );

  // Resolve every curated journey's verified anchors against the merged graph.
  const resolvedJourneys = useMemo(() => {
    const map = new Map<string, ResolvedJourneyStep[]>();
    for (const journey of CURATED_JOURNEYS) {
      map.set(journey.id, resolveJourney(journey, nodesById, adjacency));
    }
    return map;
  }, [nodesById, adjacency]);

  const activeJourneyDef = useMemo<SiretJourneyDef | null>(
    () => (activeJourneyId ? findCuratedJourney(activeJourneyId) : null),
    [activeJourneyId]
  );
  const activeJourneySteps = activeJourneyId
    ? resolvedJourneys.get(activeJourneyId) ?? []
    : [];

  const journeyCanvasState = useMemo<JourneyCanvasState | null>(() => {
    if (!activeJourneyId || activeJourneySteps.length === 0) return null;
    const idx = Math.max(
      0,
      Math.min(journeyStepIndex, activeJourneySteps.length - 1)
    );
    const step = activeJourneySteps[idx];
    return {
      activeNodeId: step.node.id,
      supportIds: step.supplementaryHadiths.map((sup) => sup.node.id),
      milestones: activeJourneySteps.map((s) => ({
        nodeId: s.node.id,
        order: s.order,
        titleTr: s.milestone.titleTr,
        titleEn: s.milestone.titleEn,
        era: s.milestone.era,
      })),
    };
  }, [activeJourneyId, activeJourneySteps, journeyStepIndex]);

  const bookIsolation = useMemo<BookIsolation | null>(() => {
    if (bookFilter == null || !graph) return null;
    const hadithIds = new Set<string>();
    for (const n of graph.nodes) {
      if (n.type === "hadith" && n.hadithRef?.bookNo === bookFilter) {
        hadithIds.add(n.id);
      }
    }
    const linkedIds = new Set<string>();
    for (const hid of hadithIds) {
      const list = adjacency.get(hid);
      if (!list) continue;
      for (const { neighbor, edge } of list) {
        if (edge.l !== "hadith") continue;
        const target = nodesById.get(neighbor);
        if (!target) continue;
        if (
          target.type === "ayah" ||
          target.type === "person" ||
          target.type === "concept"
        ) {
          linkedIds.add(neighbor);
        }
      }
    }
    return {
      bookNo: bookFilter,
      hadithIds,
      linkedIds,
      isolateLinked: isolateBookLinks,
    };
  }, [bookFilter, isolateBookLinks, graph, adjacency, nodesById]);

  const isolatedBookEntry =
    bookIsolation && booksIndex
      ? booksIndex[String(bookIsolation.bookNo)] ?? null
      : null;

  const narratorGenerationCounts = useMemo(() => {
    const counts: Record<NarratorGeneration, number> = {
      sahabe: 0,
      tabiin: 0,
      "etbaut-tabiin": 0,
      other: 0,
    };
    if (!graph) return counts;
    for (const n of graph.nodes) {
      if (n.type !== "narrator") continue;
      const gen = n.narratorRef?.generation ?? "other";
      counts[gen] = (counts[gen] ?? 0) + 1;
    }
    return counts;
  }, [graph]);

  const narratorLod = useMemo(() => {
    if (!graph) return EMPTY_NARRATOR_LOD;
    return resolveNarratorLod({
      nodes: graph.nodes,
      nodesById,
      chains,
      selectedNodeId,
      pathSteps,
      showIsnadChains,
      narratorGenerationFilter,
    });
  }, [
    graph,
    nodesById,
    chains,
    selectedNodeId,
    pathSteps,
    showIsnadChains,
    narratorGenerationFilter,
  ]);

  const leaveJourneyState = useCallback(() => {
    setActiveJourneyId(null);
    setJourneyStepIndex(0);
  }, []);

  const closeCuratedJourney = useCallback(() => {
    leaveJourneyState();
    setResetSeq((s) => s + 1);
  }, [leaveJourneyState]);

  const openCuratedJourney = useCallback(
    (journeyId: string) => {
      const def = findCuratedJourney(journeyId);
      if (!def) return;
      const steps = resolvedJourneys.get(def.id);
      if (!steps || steps.length === 0) return;
      setActiveJourneyId(def.id);
      setJourneyStepIndex(0);
      setSelectedNodeId(null);
      setNav({ history: [], index: -1 });
      setPathSteps(null);
      setPathNotFound(false);
      setPendingTrace(null);
      setQueryHighlight(null);
      setLeftDrawer(null);
      setBookFilter(null);
      setIsolateBookLinks(false);
      setRevelationFilter("all");
      setSurahFilter(null);
      setAuthenticityFilter("all");
      setActiveLayers((prev) =>
        prev.has("hadith") ? prev : new Set(prev).add("hadith")
      );
      setVisibleTypes((prev) => {
        if (prev.has("hadith") && prev.has("ayah")) return prev;
        const next = new Set(prev);
        next.add("hadith");
        next.add("ayah");
        return next;
      });
    },
    [resolvedJourneys]
  );

  const openSiretJourney = useCallback(() => {
    openCuratedJourney(SIRET_JOURNEY.id);
  }, [openCuratedJourney]);

  const goToJourneyStep = useCallback(
    (target: number | ((prev: number) => number)) => {
      setJourneyStepIndex((prev) => {
        const next = typeof target === "function" ? target(prev) : target;
        const max = Math.max(0, activeJourneySteps.length - 1);
        return Math.max(0, Math.min(max, next));
      });
    },
    [activeJourneySteps.length]
  );

  const goPrevJourneyStep = useCallback(() => {
    goToJourneyStep((i) => i - 1);
  }, [goToJourneyStep]);

  const goNextJourneyStep = useCallback(() => {
    goToJourneyStep((i) => i + 1);
  }, [goToJourneyStep]);

  const handleSelectNode = useCallback(
    (nodeId: string | null) => {
      if (journeyActive) leaveJourneyState();
      setSelectedNodeId(nodeId);
      if (nodeId) {
        setNav((prev) => {
          const base = prev.history.slice(0, prev.index + 1);
          if (base[base.length - 1] === nodeId) return prev;
          const nextHistory = [...base, nodeId];
          return { history: nextHistory, index: nextHistory.length - 1 };
        });
        setFocusSeq((s) => s + 1);
      } else {
        setNav({ history: [], index: -1 });
      }
    },
    [journeyActive, leaveJourneyState]
  );

  const handleResetView = useCallback(() => {
    if (journeyActive) {
      setActiveJourneyId(null);
      setJourneyStepIndex(0);
    }
    setSelectedNodeId(null);
    setNav({ history: [], index: -1 });
    setPathSteps(null);
    setPathNotFound(false);
    setQueryHighlight(null);
    setResetSeq((s) => s + 1);
  }, [journeyActive]);

  const canGoBack = nav.index > 0;
  const canGoForward = nav.index >= 0 && nav.index < nav.history.length - 1;
  const prevNode =
    canGoBack && nav.history[nav.index - 1]
      ? nodesById.get(nav.history[nav.index - 1]) || null
      : null;

  const handleGoBack = useCallback(() => {
    setNav((prev) => {
      if (prev.index <= 0) return prev;
      const nextIdx = prev.index - 1;
      const targetId = prev.history[nextIdx];
      if (targetId) {
        setSelectedNodeId(targetId);
        setFocusSeq((s) => s + 1);
      }
      return { ...prev, index: nextIdx };
    });
  }, []);

  const handleGoForward = useCallback(() => {
    setNav((prev) => {
      if (prev.index < 0 || prev.index >= prev.history.length - 1) return prev;
      const nextIdx = prev.index + 1;
      const targetId = prev.history[nextIdx];
      if (targetId) {
        setSelectedNodeId(targetId);
        setFocusSeq((s) => s + 1);
      }
      return { ...prev, index: nextIdx };
    });
  }, []);

  // Alt+Left / Alt+Right shortcuts for Inspector history
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey && e.key === "ArrowLeft") {
        e.preventDefault();
        handleGoBack();
      } else if (e.altKey && e.key === "ArrowRight") {
        e.preventDefault();
        handleGoForward();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [handleGoBack, handleGoForward]);

  const handleToggleIsnadChains = useCallback(() => {
    setShowIsnadChains((prev) => {
      const next = !prev;
      if (!next) setNarratorGenerationFilter("all");
      return next;
    });
  }, []);

  const handleToggleType = useCallback((nt: NodeType) => {
    setVisibleTypes((prev) => {
      const next = new Set(prev);
      if (next.has(nt)) next.delete(nt);
      else next.add(nt);
      return next;
    });
  }, []);

  const handleToggleLayer = useCallback((layer: ProvenanceLayer) => {
    setActiveLayers((prev) => {
      const next = new Set(prev);
      if (next.has(layer)) next.delete(layer);
      else next.add(layer);
      return next;
    });
  }, []);

  const handleBookFilterChange = useCallback((bookNo: number | null) => {
    setBookFilter(bookNo);
    if (bookNo == null) {
      setIsolateBookLinks(false);
      return;
    }
    // A selected book must be visible in 3D, so make sure the hadith layer/type
    // that the user may have hidden earlier is switched back on.
    setActiveLayers((prev) =>
      prev.has("hadith") ? prev : new Set(prev).add("hadith")
    );
    setVisibleTypes((prev) =>
      prev.has("hadith") ? prev : new Set(prev).add("hadith")
    );
  }, []);

  const handleToggleIsolateBookLinks = useCallback(() => {
    setIsolateBookLinks((v) => !v);
  }, []);

  const handleTracePath = useCallback(
    (start: string, end: string, modeOverride?: ConnectPathMode) => {
      const mode = modeOverride ?? pathMode;
      const result = findShortestPath(
        start,
        end,
        nodesById,
        adjacency,
        activeLayers,
        {
          // The Show Isnad Chains toggle governs narrator traversal; the
          // pathfinder itself overrides this when an endpoint is a narrator.
          allowTransmission: showIsnadChains,
          authenticityFilter,
          visibleTypes,
          narratorGenerationFilter,
          pathMode: mode,
        }
      );
      if (result) {
        // Resolve the Quran-only backbone first, then attach directly linked
        // hadiths to path ayahs as supplementary bayan / tatbik context.
        const withHadiths = attachSupplementaryHadiths(
          result,
          nodesById,
          adjacency,
          activeLayers,
          { authenticityFilter, visibleTypes }
        );
        // On concise concept-to-concept steps, expand evidence verses inline
        // (with the same supplementary hadith ordering) without lengthening
        // the main backbone.
        const enriched = attachEvidenceAyahs(
          withHadiths,
          nodesById,
          adjacency,
          activeLayers,
          { authenticityFilter, visibleTypes }
        );
        setPathSteps(enriched);
        setPathNotFound(false);
        handleSelectNode(end);
      } else {
        setPathSteps(null);
        setPathNotFound(true);
      }
    },
    [
      nodesById,
      adjacency,
      activeLayers,
      authenticityFilter,
      showIsnadChains,
      visibleTypes,
      narratorGenerationFilter,
      pathMode,
      handleSelectNode,
    ]
  );

  // Guided journey helper: ensures the layers needed by the showcase path are
  // active, then traces it once state has settled so evidence ayahs and
  // supplementary hadiths are always included.
  const handleConnectJourney = useCallback(
    (from: string, to: string, modeOverride?: ConnectPathMode) => {
      if (journeyActive) leaveJourneyState();
      setQueryHighlight(null);
      // Always overwrite both endpoints with the route's exact nodes so a
      // previously picked target can never linger next to a sample route.
      setFromId(from);
      setToId(to);
      if (modeOverride) setPathMode(modeOverride);
      setLeftDrawer("connect");
      setPathSteps(null);
      setPathNotFound(false);
      const requiredLayers: ProvenanceLayer[] = [
        "narrative",
        "thematic",
        "hadith",
      ];
      const missingLayer = requiredLayers.some(
        (layer) => !activeLayers.has(layer)
      );
      const hadithTypeOff = !visibleTypes.has("hadith");
      if (!missingLayer && !hadithTypeOff) {
        handleTracePath(from, to, modeOverride);
        return;
      }
      setActiveLayers((prev) => {
        const next = new Set(prev);
        for (const layer of requiredLayers) next.add(layer);
        return next;
      });
      setVisibleTypes((prev) =>
        prev.has("hadith") ? prev : new Set(prev).add("hadith")
      );
      setPendingTrace({ from, to, mode: modeOverride });
    },
    [activeLayers, visibleTypes, handleTracePath, journeyActive, leaveJourneyState]
  );

  const handleOpenGuide = useCallback(() => {
    setGuideOpen(true);
    setHelpSeen(true);
    try {
      window.localStorage.setItem(HELP_SEEN_STORAGE_KEY, "1");
    } catch {
      // Ignore storage write failures; the hint still clears for this session.
    }
  }, []);

  const handleCloseGuide = useCallback(() => {
    setGuideOpen(false);
  }, []);

  const handleOpenAsbabJourney = useCallback(() => {
    setQueryHighlight(null);
    setActiveLayers((prev) =>
      prev.has("hadith") ? prev : new Set(prev).add("hadith")
    );
    setVisibleTypes((prev) =>
      prev.has("hadith") ? prev : new Set(prev).add("hadith")
    );
    handleSelectNode("a:5:3");
  }, [handleSelectNode]);

  const handlePathModeChange = useCallback(
    (mode: ConnectPathMode) => {
      setPathMode(mode);
      // Re-trace the current path immediately under the new weighting when a
      // path is already on screen; otherwise the next Trace Path uses the mode.
      if (pathSteps && fromId && toId) {
        handleTracePath(fromId, toId, mode);
      }
    },
    [pathSteps, fromId, toId, handleTracePath]
  );

  // A traced path is only valid under the filters it was computed with.
  // Clear it when provenance, authenticity, narrator traversal, generation or
  // type filters change.
  useEffect(() => {
    setPathSteps(null);
    setPathNotFound(false);
  }, [
    activeLayers,
    authenticityFilter,
    showIsnadChains,
    visibleTypes,
    narratorGenerationFilter,
  ]);

  // Run a journey trace that had to wait for its required layers to be enabled.
  useEffect(() => {
    if (!pendingTrace) return;
    const layersReady =
      activeLayers.has("narrative") &&
      activeLayers.has("thematic") &&
      activeLayers.has("hadith") &&
      visibleTypes.has("hadith");
    if (!layersReady) return;
    const { from, to, mode } = pendingTrace;
    setPendingTrace(null);
    handleTracePath(from, to, mode);
  }, [pendingTrace, activeLayers, visibleTypes, handleTracePath]);

  // Phase 28 — hydrate deep links (?node=, ?from=&to=&mode=, ?journey=) once
  // the merged graph is ready. URL syncing stays paused until this completes.
  useEffect(() => {
    if (!graph || urlReady) return;
    const params = new URLSearchParams(window.location.search);
    const nodeParam = params.get("node");
    const fromParam = params.get("from");
    const toParam = params.get("to");
    const modeParam = parsePathModeParam(params.get("mode"));
    const journeyParam = params.get("journey")?.trim() ?? "";

    if (journeyParam) {
      const curatedJourney = findCuratedJourney(journeyParam);
      if (curatedJourney) {
        const curatedSteps = resolvedJourneys.get(curatedJourney.id);
        if (!curatedSteps || curatedSteps.length === 0) return;
        openCuratedJourney(curatedJourney.id);
        setUrlReady(true);
        return;
      }
      const sampleJourney =
        graph.journeys.find((j) => j.id === journeyParam) ?? null;
      if (
        sampleJourney &&
        nodesById.has(sampleJourney.from) &&
        nodesById.has(sampleJourney.to)
      ) {
        handleConnectJourney(sampleJourney.from, sampleJourney.to, modeParam);
        setUrlReady(true);
        return;
      }
    }

    if (
      fromParam &&
      toParam &&
      nodesById.has(fromParam) &&
      nodesById.has(toParam)
    ) {
      handleConnectJourney(fromParam, toParam, modeParam);
      setUrlReady(true);
      return;
    }

    if (nodeParam && nodesById.has(nodeParam)) {
      handleSelectNode(nodeParam);
      setUrlReady(true);
      return;
    }

    setUrlReady(true);
  }, [
    graph,
    nodesById,
    resolvedJourneys,
    urlReady,
    openCuratedJourney,
    handleConnectJourney,
    handleSelectNode,
  ]);

  // Phase 28/30 — keep the address bar in sync without adding history entries
  // or reloading: ?node=, ?from=&to=&mode=, or ?journey=<curated slug>.
  useEffect(() => {
    if (!urlReady) return;
    const entries: [string, string][] = [];
    if (journeyActive && activeJourneyDef) {
      entries.push(["journey", activeJourneyDef.slug]);
    } else if (pathSteps && fromId && toId) {
      entries.push(["from", fromId], ["to", toId]);
      entries.push(["mode", pathMode === "verse-rich" ? "rich" : "concise"]);
    } else if (selectedNodeId) {
      entries.push(["node", selectedNodeId]);
    }
    const nextSearch = buildQueryString(entries);
    const nextUrl = `${window.location.pathname}${nextSearch}${window.location.hash}`;
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (nextUrl !== currentUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [
    urlReady,
    journeyActive,
    activeJourneyDef,
    pathSteps,
    fromId,
    toId,
    pathMode,
    selectedNodeId,
  ]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
      toastTimerRef.current = null;
    }, 2200);
  }, []);

  useEffect(
    () => () => {
      if (toastTimerRef.current !== null) {
        window.clearTimeout(toastTimerRef.current);
      }
    },
    []
  );

  const buildShareUrl = useCallback((entries: [string, string][]) => {
    const qs = buildQueryString(entries);
    return `${window.location.origin}${window.location.pathname}${qs}${window.location.hash}`;
  }, []);

  const handleClearSearchHighlight = useCallback(() => {
    setQueryHighlight(null);
  }, []);

  const handleCopyNodeLink = useCallback(async () => {
    if (!selectedNodeId) return;
    const ok = await copyToClipboard(
      buildShareUrl([["node", selectedNodeId]])
    );
    showToast(ok ? t.linkCopied : t.copyFailed);
  }, [selectedNodeId, buildShareUrl, showToast, t.linkCopied, t.copyFailed]);

  const handleCopyConnectLink = useCallback(async () => {
    const entries: [string, string][] = [];
    if (fromId && toId) {
      entries.push(["from", fromId], ["to", toId]);
      entries.push(["mode", pathMode === "verse-rich" ? "rich" : "concise"]);
    } else if (selectedNodeId) {
      entries.push(["node", selectedNodeId]);
    }
    const ok = await copyToClipboard(buildShareUrl(entries));
    showToast(ok ? t.linkCopied : t.copyFailed);
  }, [
    fromId,
    toId,
    pathMode,
    selectedNodeId,
    buildShareUrl,
    showToast,
    t.linkCopied,
    t.copyFailed,
  ]);

  const rootVerseIndex = useMemo(() => {
    if (!verses) return null;
    const map = new Map<string, string[]>();
    for (const key of Object.keys(verses)) {
      const v = verses[key];
      for (const r of v.r) {
        let arr = map.get(r);
        if (!arr) {
          arr = [];
          map.set(r, arr);
        }
        arr.push(key);
      }
    }
    return map;
  }, [verses]);

  const highlightedNodeIds = useMemo(
    () => (queryHighlight ? new Set(queryHighlight.nodeIds) : null),
    [queryHighlight]
  );

  const handleExploreRoot = useCallback(
    (rootAr: string) => {
      if (!graph) return;
      const curated = graph.rootAyahs[`r:${rootAr}`];
      const occ =
        curated || (rootVerseIndex ? rootVerseIndex.get(rootAr) : undefined) || [];
      if (occ.length === 0) return;
      const ids = occ.map((ak) => `a:${ak}`);
      if (nodesById.has(`r:${rootAr}`)) ids.push(`r:${rootAr}`);
      setQueryHighlight({
        title: `${locale === "tr" ? "Kök Takımyıldızı" : "Root Constellation"}: ${rootAr}`,
        subtitle:
          locale === "tr"
            ? `${occ.length} ayette geçiyor — tümü 3D uzayda parlatıldı`
            : `Appears in ${occ.length} verses — illuminated in 3D`,
        nodeIds: ids,
      });
    },
    [graph, rootVerseIndex, nodesById, locale]
  );

  const handleRunSmartQuery = useCallback(
    (res: SmartQueryResult) => {
      if (journeyActive) leaveJourneyState();
      if (res.kind === "connect") {
        setQueryHighlight(null);
        setFromId(res.fromNode.id);
        setToId(res.toNode.id);
        setLeftDrawer("connect");
        handleTracePath(res.fromNode.id, res.toNode.id);
      } else {
        setPathSteps(null);
        setPathNotFound(false);
        const validIds = res.nodeIds.filter((id) => nodesById.has(id));
        // A hadith-focused smart query must be able to show its results even if
        // the user had previously hidden the hadith layer/type.
        if (validIds.some((id) => nodesById.get(id)?.type === "hadith")) {
          setActiveLayers((prev) =>
            prev.has("hadith") ? prev : new Set(prev).add("hadith")
          );
          setVisibleTypes((prev) =>
            prev.has("hadith") ? prev : new Set(prev).add("hadith")
          );
        }
        setQueryHighlight({
          title: res.title,
          subtitle: res.subtitle,
          nodeIds: validIds,
          chips: res.chips?.filter((chip) => nodesById.has(chip.nodeId)),
          emphasis: res.emphasis,
        });
        if (validIds.length === 1) {
          handleSelectNode(validIds[0]);
        }
      }
    },
    [handleTracePath, handleSelectNode, nodesById, journeyActive, leaveJourneyState]
  );

  // Guide example chips execute the same search path as pressing Enter in the
  // Omni-Search bar (smart intent first, then the top direct match).
  const handleGuideSearch = useCallback(
    (rawQuery: string) => {
      if (!graph) return;
      const q = rawQuery.trim();
      if (!q) return;
      requestHadithSearch();
      const smart = parseAndRunSmartQuery(
        q,
        graph,
        verses,
        rootVerseIndex,
        locale,
        hadithSearch
      );
      if (smart) {
        handleRunSmartQuery(smart);
        return;
      }
      const hits = searchFirmament(
        q,
        graph.nodes,
        verses,
        locale,
        12,
        hadithSearch,
        graph.edges
      );
      if (hits.length > 0) {
        handleSelectNode(hits[0].node.id);
      }
    },
    [
      graph,
      verses,
      rootVerseIndex,
      locale,
      hadithSearch,
      requestHadithSearch,
      handleRunSmartQuery,
      handleSelectNode,
    ]
  );

  // Guided journey keyboard controls: ←/→ step navigation, Esc closes and
  // restores the default view. Ignored while typing in search fields.
  useEffect(() => {
    if (!journeyActive) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey) return;
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "Escape") {
        e.preventDefault();
        closeCuratedJourney();
      } else if (e.key === "ArrowLeft") {
        e.preventDefault();
        goPrevJourneyStep();
      } else if (e.key === "ArrowRight") {
        e.preventDefault();
        goNextJourneyStep();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [journeyActive, closeCuratedJourney, goPrevJourneyStep, goNextJourneyStep]);

  const selectedNode = selectedNodeId ? nodesById.get(selectedNodeId) || null : null;
  const selectedHadithBookNo =
    selectedNode?.type === "hadith"
      ? selectedNode.hadithRef?.bookNo ?? null
      : null;
  const selectedBookChunk =
    selectedHadithBookNo != null
      ? bookChunks[selectedHadithBookNo] ?? null
      : null;
  const hadithTextsLoading =
    selectedHadithBookNo != null &&
    !selectedBookChunk &&
    Boolean(bookLoading[selectedHadithBookNo]);
  const hadithTextsError =
    selectedHadithBookNo != null
      ? bookErrors[selectedHadithBookNo] ?? null
      : null;

  // Lazy-load only the text chunk for the inspected hadith's book. The loader
  // module caches each book promise, and this state cache keeps already-loaded
  // books in memory for the session.
  useEffect(() => {
    if (selectedHadithBookNo == null || selectedBookChunk) return;
    if (bookLoading[selectedHadithBookNo] || bookErrors[selectedHadithBookNo]) {
      return;
    }
    requestHadithBook(selectedHadithBookNo);
  }, [
    selectedHadithBookNo,
    selectedBookChunk,
    bookLoading,
    bookErrors,
    requestHadithBook,
  ]);

  // Narrator biographies are small and separate from the book chunks.
  useEffect(() => {
    if (!selectedNode || selectedNode.type !== "narrator" || hadithNarrators) {
      return;
    }
    let cancelled = false;
    loadHadithNarrators()
      .then((data) => {
        if (!cancelled) setHadithNarrators(data);
      })
      .catch((err) => console.error("Hadith narrators load failed:", err));
    return () => {
      cancelled = true;
    };
  }, [selectedNode, hadithNarrators]);

  if (loadError) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-[#040711] p-6 text-center text-rose-300">
        <div>
          <p className="text-lg font-semibold">Failed to load Quran Firmament data</p>
          <p className="mt-2 text-xs text-slate-400">{loadError}</p>
        </div>
      </div>
    );
  }

  if (!graph) {
    return (
      <div className="flex h-screen w-screen flex-col items-center justify-center gap-4 bg-[#040711] text-slate-200">
        <div className="h-10 w-10 animate-spin rounded-full border-2 border-amber-300/30 border-t-amber-300" />
        <div className="text-sm font-medium tracking-wide text-amber-100">
          {t.loadingGraph}
        </div>
      </div>
    );
  }

  return (
    <div
      className={`relative h-screen w-screen overflow-hidden bg-[#040711] text-slate-100 ${
        viewMode === "3d" ? "select-none" : "flex flex-col"
      }`}
    >
      {/* 3D WebGL Firmament Canvas — fully unmounted in List / 2D mode so the
          GPU/CPU animation loop and WebGL context are released. */}
      {viewMode === "3d" && (
        <FirmamentCanvas
          nodes={graph.nodes}
          nodesById={nodesById}
          adjacency={adjacency}
          chains={chains}
          locale={locale}
          visibleTypes={visibleTypes}
          activeLayers={activeLayers}
          authenticityFilter={authenticityFilter}
          showIsnadChains={showIsnadChains}
          narratorLod={narratorLod}
          revelationFilter={revelationFilter}
          surahFilter={surahFilter}
          bookIsolation={bookIsolation}
          journey={journeyCanvasState}
          selectedNodeId={selectedNodeId}
          highlightedNodeIds={highlightedNodeIds}
          highlightAsbabNuzul={queryHighlight?.emphasis === "asbab_nuzul"}
          focusSeq={focusSeq}
          resetSeq={resetSeq}
          pathSteps={pathSteps}
          showLabels={showLabels}
          lowPower={lowPowerMode}
          onSelectNode={handleSelectNode}
          onWebGLUnavailable={() => handleViewModeChange("list")}
        />
      )}

      {/* Phase 28 — copy-link confirmation toast */}
      {toast && (
        <div className="pointer-events-none fixed left-1/2 top-20 z-50 -translate-x-1/2 rounded-full border border-emerald-300/45 bg-slate-950/92 px-3.5 py-1.5 text-xs font-medium text-emerald-100 shadow-[0_0_20px_rgba(52,211,153,0.2)] backdrop-blur-xl">
          <span className="flex items-center gap-1.5">
            <Check className="h-3.5 w-3.5 text-emerald-300" />
            <span>{toast}</span>
          </span>
        </div>
      )}

      {/* Top Navigation & Omni-Search HUD */}
      <header
        className={`pointer-events-none z-30 flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4 ${
          viewMode === "list"
            ? "relative shrink-0 border-b border-white/8 bg-[#040711]/95"
            : "absolute inset-x-0 top-0"
        }`}
      >
        {/* Brand & Stats */}
        <div className="pointer-events-auto flex items-center gap-3 rounded-2xl border border-white/12 bg-slate-950/75 px-3.5 py-2 shadow-xl backdrop-blur-xl">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-gradient-to-br from-amber-300/30 to-cyan-400/20 text-amber-200 ring-1 ring-amber-300/40">
            <Sparkles className="h-4 w-4" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-sm font-bold tracking-tight text-slate-50 sm:text-base">
                {t.appTitle}
              </h1>
              <span className="hidden rounded-full border border-white/10 bg-white/5 px-2 py-0.5 font-mono text-[10px] text-amber-200/90 md:inline-block">
                {graph.meta.totalNodes.toLocaleString()} {t.statsLabel}{" "}
                {graph.meta.totalEdges.toLocaleString()} {t.edgesLabel}
              </span>
            </div>
            <p className="hidden text-[11px] text-slate-400 sm:block">
              {t.appSubtitle}
            </p>
          </div>
        </div>

        {/* Omni Search */}
        <div className="pointer-events-auto order-3 w-full md:order-2 md:w-auto md:flex-1 md:max-w-md">
          <SearchBar
            graph={graph}
            verses={verses}
            rootVerseIndex={rootVerseIndex}
            hadithSearch={hadithSearch}
            hadithSearchLoading={hadithSearchLoading}
            onRequestHadithSearch={requestHadithSearch}
            locale={locale}
            onSelect={(id) => handleSelectNode(id)}
            onRunSmartQuery={handleRunSmartQuery}
            onClearHighlight={handleClearSearchHighlight}
          />
        </div>

        {/* Quick Toolbar */}
        <div className="pointer-events-auto order-2 flex flex-wrap items-center gap-1 sm:gap-2 md:order-3">
          {/* Phase 31 — 3D / List view toggle pill */}
          <div
            role="group"
            aria-label={t.viewModeLabel}
            className="flex items-center gap-0.5 rounded-xl border border-white/15 bg-slate-950/80 p-0.5 backdrop-blur-xl"
          >
            <button
              type="button"
              onClick={() => handleViewModeChange("3d")}
              aria-pressed={viewMode === "3d"}
              title={t.view3d}
              className={`flex items-center gap-1 rounded-[10px] px-2 py-1.5 text-[11px] font-semibold transition ${
                viewMode === "3d"
                  ? "bg-amber-400/20 text-amber-100 shadow-[inset_0_0_0_1px_rgba(252,211,77,0.35)]"
                  : "text-slate-400 hover:text-slate-200"
              }`}
            >
              <Box className="h-3.5 w-3.5" />
              <span>{t.view3d}</span>
            </button>
            <button
              type="button"
              onClick={() => handleViewModeChange("list")}
              aria-pressed={viewMode === "list"}
              title={t.viewList}
              className={`flex items-center gap-1 rounded-[10px] px-2 py-1.5 text-[11px] font-semibold transition ${
                viewMode === "list"
                  ? "bg-cyan-400/20 text-cyan-100 shadow-[inset_0_0_0_1px_rgba(103,232,249,0.35)]"
                  : "text-slate-300 hover:text-slate-100"
              }`}
            >
              <List className="h-3.5 w-3.5" />
              <span>{t.viewList}</span>
            </button>
          </div>

          <button
            type="button"
            onClick={() => {
              if (journeyActive) closeCuratedJourney();
              setLeftDrawer((d) => (d === "filters" ? null : "filters"));
            }}
            className={`flex items-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-medium backdrop-blur-xl transition sm:px-3 ${
              leftDrawer === "filters"
                ? "border-amber-300/60 bg-amber-400/20 text-amber-100"
                : "border-white/15 bg-slate-950/75 text-slate-200 hover:bg-slate-900"
            }`}
          >
            <Layers className="h-3.5 w-3.5 text-amber-300" />
            <span className="hidden sm:inline">{t.filters}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              if (journeyActive) closeCuratedJourney();
              setLeftDrawer((d) => (d === "connect" ? null : "connect"));
            }}
            className={`flex items-center gap-1.5 rounded-xl border px-2 py-2 text-xs font-medium backdrop-blur-xl transition sm:px-3 ${
              leftDrawer === "connect" || pathSteps
                ? "border-cyan-300/60 bg-cyan-400/20 text-cyan-100"
                : "border-white/15 bg-slate-950/75 text-slate-200 hover:bg-slate-900"
            }`}
          >
            <GitCompare className="h-3.5 w-3.5 text-cyan-300" />
            <span className="hidden sm:inline">{t.connect}</span>
          </button>

          <button
            type="button"
            onClick={handleResetView}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/75 px-2 py-2 text-xs font-medium text-slate-200 backdrop-blur-xl transition hover:bg-slate-900 sm:px-2.5"
            title={t.resetView}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setLocale((l) => (l === "tr" ? "en" : "tr"))}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/75 px-2 py-2 text-xs font-bold text-amber-200 backdrop-blur-xl transition hover:bg-slate-900 sm:px-2.5"
            title="Switch Language / Dil Değiştir"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{locale.toUpperCase()}</span>
          </button>

          {/* Phase 26 — Guide & Methodology trigger (? help button) */}
          <div className="relative">
            <button
              type="button"
              onClick={handleOpenGuide}
              title={guideUi.tooltip}
              aria-label={guideUi.tooltip}
              className={`relative flex h-8 w-8 items-center justify-center rounded-full border bg-slate-950/75 text-amber-200 backdrop-blur-xl transition hover:bg-slate-900 ${
                !helpSeen
                  ? "guide-pulse-ring border-amber-300/60"
                  : "border-white/15 hover:border-amber-300/50"
              }`}
            >
              <CircleHelp className="h-4 w-4" />
            </button>
            {!helpSeen && (
              <span className="pointer-events-none absolute bottom-full right-0 z-40 mb-1.5 whitespace-nowrap rounded-full border border-amber-300/45 bg-slate-950/92 px-2 py-0.5 text-[10px] font-medium text-amber-100 shadow-[0_0_16px_rgba(252,211,77,0.22)] backdrop-blur-md sm:bottom-auto sm:top-full sm:mb-0 sm:mt-1.5">
                {guideUi.newBadge}
              </span>
            )}
          </div>
        </div>
      </header>

      {/* Phase 31 — Lightweight 2D / List explorer (replaces the WebGL canvas) */}
      {viewMode === "list" && (
        <ListView
          graph={graph}
          verses={verses}
          booksIndex={booksIndex}
          hadithNodes={hadithNodes}
          bookChunks={bookChunks}
          bookLoading={bookLoading}
          bookErrors={bookErrors}
          onRequestBookChunk={requestHadithBook}
          locale={locale}
          revelationFilter={revelationFilter}
          onRevelationChange={setRevelationFilter}
          surahFilter={surahFilter}
          onSurahFilterChange={setSurahFilter}
          selectedNodeId={selectedNodeId}
          onSelectNode={handleSelectNode}
        />
      )}

      {/* Left Floating Drawer (Filters or Connect) */}
      {leftDrawer === "filters" && (
        <aside className="absolute left-3 top-28 z-20 sm:left-4 sm:top-20">
          <FilterPanel
            locale={locale}
            visibleTypes={visibleTypes}
            onToggleType={handleToggleType}
            activeLayers={activeLayers}
            onToggleLayer={handleToggleLayer}
            revelationFilter={revelationFilter}
            onRevelationChange={setRevelationFilter}
            surahFilter={surahFilter}
            onSurahFilterChange={setSurahFilter}
            surahs={graph.surahs}
            authenticityFilter={authenticityFilter}
            onAuthenticityChange={setAuthenticityFilter}
            showIsnadChains={showIsnadChains}
            onToggleIsnadChains={handleToggleIsnadChains}
            narratorGenerationFilter={narratorGenerationFilter}
            onNarratorGenerationChange={setNarratorGenerationFilter}
            narratorGenerationCounts={narratorGenerationCounts}
            narratorLod={narratorLod}
            booksIndex={booksIndex}
            bookFilter={bookFilter}
            onBookFilterChange={handleBookFilterChange}
            isolateBookLinks={isolateBookLinks}
            onToggleIsolateBookLinks={handleToggleIsolateBookLinks}
            bookIsolation={bookIsolation}
            hadithNodes={hadithNodes}
            bookChunks={bookChunks}
            bookLoading={bookLoading}
            bookErrors={bookErrors}
            onRequestBookChunk={requestHadithBook}
            onSelectHadith={handleSelectNode}
            showLabels={showLabels}
            onToggleLabels={() => setShowLabels((v) => !v)}
            lowPowerMode={lowPowerMode}
            lowPowerSuggested={lowPowerSuggested}
            onToggleLowPower={handleToggleLowPower}
            onClose={() => setLeftDrawer(null)}
          />
        </aside>
      )}

      {leftDrawer === "connect" && (
        <aside className="absolute left-3 top-28 z-20 sm:left-4 sm:top-20">
          <ConnectPanel
            nodes={graph.nodes}
            nodesById={nodesById}
            verses={verses}
            locale={locale}
            fromId={fromId}
            toId={toId}
            pathSteps={pathSteps}
            pathMode={pathMode}
            pathNotFound={pathNotFound}
            journeys={graph.journeys}
            onChangeFrom={setFromId}
            onChangeTo={setToId}
            onChangePathMode={handlePathModeChange}
            onTracePath={handleTracePath}
            onRunJourney={handleConnectJourney}
            onCopyLink={handleCopyConnectLink}
            onClearPath={() => {
              setPathSteps(null);
              setPathNotFound(false);
            }}
            onSelectNode={handleSelectNode}
            onClose={() => setLeftDrawer(null)}
          />
        </aside>
      )}

      {/* Right Inspector Drawer */}
      {selectedNode && (
        <aside className="absolute right-3 top-28 z-20 sm:right-4 sm:top-20">
          <InspectorPanel
            node={selectedNode}
            nodesById={nodesById}
            adjacency={adjacency}
            chains={chains}
            verses={verses}
            surahs={graph.surahs}
            rootAyahs={graph.rootAyahs}
            allRoots={graph.allRoots}
            activeLayers={activeLayers}
            hadithTexts={selectedBookChunk}
            hadithTextsLoading={hadithTextsLoading}
            hadithTextsError={hadithTextsError}
            hadithNarrators={hadithNarrators}
            onRetryHadithTexts={() => {
              if (selectedHadithBookNo != null) {
                requestHadithBook(selectedHadithBookNo, true);
              }
            }}
            locale={locale}
            canGoBack={canGoBack}
            canGoForward={canGoForward}
            prevNode={prevNode}
            onGoBack={handleGoBack}
            onGoForward={handleGoForward}
            onSelectNode={handleSelectNode}
            onExploreRoot={handleExploreRoot}
            onFocusNode={(id) => {
              setSelectedNodeId(id);
              setFocusSeq((s) => s + 1);
            }}
            onConnectFrom={(id) => {
              setFromId(id);
              setLeftDrawer("connect");
            }}
            onCopyLink={handleCopyNodeLink}
            onClose={() => handleSelectNode(null)}
          />
        </aside>
      )}

      {/* Phase 26 — Guide & Methodology modal */}
      <GuideModal
        open={guideOpen}
        locale={locale}
        stats={{
          totalNodes: graph.meta.totalNodes,
          totalEdges: graph.meta.totalEdges,
          hadithCount: hadithNodes.length,
          bookCount: booksIndex ? Object.keys(booksIndex).length : 0,
          narratorCount: graph.nodes.filter((n) => n.type === "narrator").length,
        }}
        onClose={handleCloseGuide}
        onRunSearch={handleGuideSearch}
        onRunConnect={handleConnectJourney}
      />

      {/* Right Journey Player (Phase 25/30 curated journeys) */}
      {journeyActive && activeJourneyDef && activeJourneySteps.length > 0 && (
        <aside className="absolute right-3 top-28 z-20 sm:right-4 sm:top-20">
          <JourneyPlayer
            journey={activeJourneyDef}
            steps={activeJourneySteps}
            stepIndex={journeyStepIndex}
            locale={locale}
            verses={verses}
            bookChunks={bookChunks}
            bookLoading={bookLoading}
            bookErrors={bookErrors}
            onRequestBook={requestHadithBook}
            onSelectStep={goToJourneyStep}
            onPrev={goPrevJourneyStep}
            onNext={goNextJourneyStep}
            onClose={closeCuratedJourney}
            onInspectNode={handleSelectNode}
          />
        </aside>
      )}

      {/* Bottom Legend, Smart Query Results & Quick Guided Journey Pill Bar */}
      <footer className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex flex-col items-center gap-2 px-3">
        {bookIsolation && (
          <div className="pointer-events-auto flex max-w-full flex-wrap items-center justify-center gap-2 rounded-full border border-emerald-300/35 bg-slate-950/85 px-3 py-1 text-[11px] text-emerald-100 shadow-xl backdrop-blur-xl">
            <span className="flex min-w-0 items-center gap-1.5">
              <Library className="h-3 w-3 shrink-0 text-emerald-300" />
              <span className="font-semibold">{t.bookIsolationBadge}:</span>
              <span className="truncate">
                {isolatedBookEntry
                  ? formatBookOptionLabel(isolatedBookEntry, locale)
                  : `${formatBookNumber(bookIsolation.bookNo)} · ${bookIsolation.hadithIds.size}`}
              </span>
            </span>
            <span className="hidden text-emerald-200/70 sm:inline">
              •{" "}
              {isolateBookLinks
                ? t.isolateLinkedVerses
                : locale === "tr"
                  ? "Bağlantılı ayetler gizli"
                  : "Linked verses off"}
            </span>
            <button
              type="button"
              onClick={() => handleBookFilterChange(null)}
              className="rounded-full border border-emerald-300/35 bg-emerald-400/10 px-2 py-0.5 text-[10px] font-medium text-emerald-100 transition hover:bg-emerald-400/20"
            >
              {t.bookIsolationReset}
            </button>
          </div>
        )}
        {queryHighlight && (
          <div className="pointer-events-auto w-full max-w-2xl rounded-2xl border border-cyan-400/35 bg-slate-950/88 px-4 py-2.5 shadow-2xl backdrop-blur-xl">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-cyan-200">
                  <Sparkles className="h-3.5 w-3.5 shrink-0 text-cyan-300" />
                  <span className="truncate">{queryHighlight.title}</span>
                  {queryHighlight.emphasis === "asbab_nuzul" && (
                    <span className="shrink-0 rounded border border-amber-300/35 bg-amber-400/15 px-1.5 py-0.5 text-[9px] font-semibold uppercase tracking-wider text-amber-200">
                      {locale === "tr" ? "Sebeb-i Nüzul" : "Asbab al-Nuzul"}
                    </span>
                  )}
                </div>
                <div className="text-[11px] text-slate-400">
                  {queryHighlight.subtitle}
                </div>
              </div>
              <button
                type="button"
                onClick={() => setQueryHighlight(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-white/10 hover:text-white"
                title={locale === "tr" ? "Vurgulamayı Temizle" : "Clear Highlight"}
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="mt-2 flex max-h-28 flex-wrap gap-1 overflow-y-auto">
              {queryHighlight.chips
                ? queryHighlight.chips.map((chip) => {
                    const n = nodesById.get(chip.nodeId);
                    if (!n) return null;
                    return (
                      <button
                        key={`${chip.nodeId}-${chip.label}`}
                        type="button"
                        onClick={() => handleSelectNode(chip.nodeId)}
                        className={`rounded-md border px-2 py-0.5 text-[11px] transition ${
                          selectedNodeId === chip.nodeId
                            ? "border-amber-300 bg-amber-400/20 text-amber-100"
                            : "border-amber-300/30 bg-amber-400/10 text-amber-100 hover:border-amber-300/60 hover:bg-amber-400/20"
                        }`}
                      >
                        {chip.label}
                      </button>
                    );
                  })
                : queryHighlight.nodeIds.slice(0, 80).map((nid) => {
                    const n = nodesById.get(nid);
                    if (!n) return null;
                    const isHadith = n.type === "hadith";
                    return (
                      <button
                        key={nid}
                        type="button"
                        onClick={() => handleSelectNode(nid)}
                        className={`rounded-md border px-2 py-0.5 text-[11px] transition ${
                          selectedNodeId === nid
                            ? "border-amber-300 bg-amber-400/20 text-amber-100"
                            : isHadith
                              ? "border-emerald-300/30 bg-emerald-400/10 text-emerald-100 hover:border-emerald-300/60 hover:bg-emerald-400/20"
                              : "border-white/15 bg-white/5 text-slate-200 hover:border-cyan-300/50 hover:bg-cyan-400/15"
                        }`}
                      >
                        {locale === "tr" ? n.nameTr : n.nameEn}
                      </button>
                    );
                  })}
              {!queryHighlight.chips && queryHighlight.nodeIds.length > 80 && (
                <span className="px-1.5 py-0.5 text-[10px] text-slate-400">
                  +{queryHighlight.nodeIds.length - 80}
                </span>
              )}
            </div>
          </div>
        )}

        {!selectedNode && !leftDrawer && !queryHighlight && !journeyActive && (
          <div className="pointer-events-auto flex max-w-[calc(100vw-1.5rem)] items-center gap-1.5 overflow-x-auto no-scrollbar rounded-2xl border border-white/12 bg-slate-950/75 px-3 py-2 text-xs shadow-xl backdrop-blur-xl">
            <span className="hidden shrink-0 items-center gap-1.5 text-slate-300 2xl:flex">
              <Compass className="h-3.5 w-3.5 text-amber-300" />
              <span>{t.welcomeTip}</span>
            </span>
            <button
              type="button"
              onClick={openSiretJourney}
              title={
                locale === "tr" ? SIRET_JOURNEY.descTr : SIRET_JOURNEY.descEn
              }
              className="flex shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-sky-300/45 bg-gradient-to-r from-amber-400/20 via-emerald-300/15 to-sky-400/20 px-2 py-1 text-[11px] font-semibold text-sky-50 shadow-[0_0_14px_rgba(91,192,248,0.18)] transition hover:brightness-125"
            >
              <Compass className="h-3 w-3 text-amber-200" />
              {locale === "tr"
                ? SIRET_JOURNEY.shortLabelTr
                : SIRET_JOURNEY.shortLabelEn}
            </button>
            <button
              type="button"
              onClick={() =>
                handleConnectJourney(graph.journeys[0].from, graph.journeys[0].to)
              }
              className="shrink-0 whitespace-nowrap rounded-full border border-amber-300/40 bg-amber-400/15 px-2 py-1 text-[11px] font-medium text-amber-100 transition hover:bg-amber-400/25"
            >
              {locale === "tr" ? graph.journeys[0].titleTr : graph.journeys[0].titleEn}
            </button>
            <button
              type="button"
              onClick={() => handleSelectNode("a:2:255")}
              className="shrink-0 whitespace-nowrap rounded-full border border-cyan-300/40 bg-cyan-400/15 px-2 py-1 text-[11px] font-medium text-cyan-100 transition hover:bg-cyan-400/25"
            >
              {locale === "tr" ? "Âyetü'l-Kürsî (2:255)" : "Ayat al-Kursi (2:255)"}
            </button>
            <button
              type="button"
              onClick={handleOpenAsbabJourney}
              title={t.journeyAsbabMaidahHint}
              className="shrink-0 whitespace-nowrap rounded-full border border-rose-300/40 bg-gradient-to-r from-amber-400/15 to-rose-400/15 px-2 py-1 text-[11px] font-medium text-amber-100 transition hover:brightness-110"
            >
              {t.journeyAsbabMaidah}
            </button>
            <button
              type="button"
              onClick={() => handleConnectJourney("c:salat_dua", "c:maghfirah")}
              title={t.journeySalatMaghfirahHint}
              className="shrink-0 whitespace-nowrap rounded-full border border-emerald-300/40 bg-emerald-400/15 px-2 py-1 text-[11px] font-medium text-emerald-100 transition hover:bg-emerald-400/25"
            >
              {t.journeySalatMaghfirah}
            </button>
            {THEMATIC_JOURNEYS.map((journey) => (
              <button
                key={journey.id}
                type="button"
                onClick={() => openCuratedJourney(journey.id)}
                title={locale === "tr" ? journey.descTr : journey.descEn}
                className="shrink-0 whitespace-nowrap rounded-full border border-violet-300/40 bg-gradient-to-r from-violet-400/20 to-cyan-400/15 px-2 py-1 text-[11px] font-semibold text-violet-50 shadow-[0_0_12px_rgba(196,181,253,0.15)] transition hover:brightness-125"
              >
                {locale === "tr"
                  ? journey.shortLabelTr
                  : journey.shortLabelEn}
              </button>
            ))}
          </div>
        )}

        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-x-3 gap-y-1 rounded-2xl border border-white/10 bg-slate-950/65 px-4 py-1 text-[11px] text-slate-400 backdrop-blur-md sm:rounded-full">
          <span className="flex items-center gap-1.5">
            <NodeMarker shape="star" color="#f0c15a" />
            {t.meccanRingLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <NodeMarker shape="star" color="#5bc0f8" />
            {t.medinanRingLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <NodeMarker shape="dot" color="#34d399" />
            {t.hadithSahihLegend}
          </span>
          <span className="flex items-center gap-1.5">
            <NodeMarker shape="dot" color="#fbbf24" />
            {t.hadithMuallaqLegend}
          </span>
          <span
            className={`flex items-center gap-1.5 transition-opacity ${
              showIsnadChains ? "text-violet-200/90" : "opacity-65"
            }`}
            title={
              showIsnadChains
                ? t.narratorLegendHintEnabled
                : t.narratorLegendHintDisabled
            }
          >
            <NodeMarker shape="ring" color="#c4b5fd" />
            {t.narratorLegend}
          </span>
          <span className="hidden text-slate-500 sm:inline">•</span>
          <span className="hidden sm:inline">{t.guideHint}</span>
          <span className="hidden text-emerald-300/70 xl:inline">
            •{" "}
            {hadithNodes.length > 0
              ? locale === "tr"
                ? `${hadithNodes.length.toLocaleString("tr-TR")} Sahih-i Buhârî rivayeti (${booksIndex ? Object.keys(booksIndex).length : 0} kitap) • Fawaz Ahmed Hadith API (Unlicense)`
                : `${hadithNodes.length.toLocaleString("en-US")} Sahih al-Bukhari narrations (${booksIndex ? Object.keys(booksIndex).length : 0} books) • Fawaz Ahmed Hadith API (Unlicense)`
              : t.hadithCoverageNote}
          </span>
          <span className="hidden text-slate-600 sm:inline">•</span>
          <a
            href={GITHUB_ISSUES_CHOOSER_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={`${t.reportIssue} — ${t.externalLinkHint}`}
            className="inline-flex items-center gap-1 text-slate-400 underline-offset-4 transition hover:text-amber-200 hover:underline"
          >
            <Github className="h-3 w-3 shrink-0 text-amber-300/70" />
            {t.reportIssue}
            <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-60" />
          </a>
          <a
            href={GITHUB_WIKI_URL}
            target="_blank"
            rel="noopener noreferrer"
            title={`${t.wikiDocs} — ${t.externalLinkHint}`}
            className="inline-flex items-center gap-1 text-slate-400 underline-offset-4 transition hover:text-cyan-200 hover:underline"
          >
            <BookOpen className="h-3 w-3 shrink-0 text-cyan-300/70" />
            {t.wikiDocs}
            <ExternalLink className="h-2.5 w-2.5 shrink-0 opacity-60" />
          </a>
        </div>
      </footer>
    </div>
  );
}
