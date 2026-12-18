"use client";

import React, { useCallback, useEffect, useMemo, useState } from "react";
import {
  Compass,
  GitCompare,
  Globe,
  Layers,
  RotateCcw,
  Sparkles,
} from "lucide-react";
import type {
  FirmamentGraphData,
  GraphEdge,
  GraphNode,
  LayoutMode,
  Locale,
  NodeType,
  PathStep,
  ProvenanceLayer,
  RevelationFilter,
  VersesMap,
} from "@/types/firmament";
import { findShortestPath } from "@/lib/graphUtils";
import { TEXTS } from "@/lib/i18n";
import FirmamentCanvas from "./FirmamentCanvas";
import SearchBar from "./SearchBar";
import FilterPanel from "./FilterPanel";
import ConnectPanel from "./ConnectPanel";
import InspectorPanel from "./InspectorPanel";

const ALL_NODE_TYPES: NodeType[] = [
  "ayah",
  "surah",
  "person",
  "nation",
  "place",
  "story",
  "concept",
  "root",
];

const ALL_LAYERS: ProvenanceLayer[] = [
  "narrative",
  "thematic",
  "linguistic",
  "structural",
];

export default function QuranFirmamentApp() {
  const [locale, setLocale] = useState<Locale>("tr");
  const [graph, setGraph] = useState<FirmamentGraphData | null>(null);
  const [verses, setVerses] = useState<VersesMap | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [layoutMode, setLayoutMode] = useState<LayoutMode>("firmament");
  const [visibleTypes, setVisibleTypes] = useState<Set<NodeType>>(
    () => new Set(ALL_NODE_TYPES)
  );
  const [activeLayers, setActiveLayers] = useState<Set<ProvenanceLayer>>(
    () => new Set(ALL_LAYERS)
  );
  const [revelationFilter, setRevelationFilter] = useState<RevelationFilter>("all");
  const [surahFilter, setSurahFilter] = useState<number | null>(null);
  const [showLabels, setShowLabels] = useState(true);

  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [focusSeq, setFocusSeq] = useState(0);
  const [resetSeq, setResetSeq] = useState(0);

  const [leftDrawer, setLeftDrawer] = useState<"filters" | "connect" | null>(null);
  const [fromId, setFromId] = useState<string | null>("p:adem");
  const [toId, setToId] = useState<string | null>("p:muhammed");
  const [pathSteps, setPathSteps] = useState<PathStep[] | null>(null);
  const [pathNotFound, setPathNotFound] = useState(false);

  const t = TEXTS[locale];

  // Fetch static graph + full 6,236 verses JSON
  useEffect(() => {
    let cancelled = false;
    fetch("/data/firmament-graph.json")
      .then((res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        return res.json();
      })
      .then((data: FirmamentGraphData) => {
        if (!cancelled) setGraph(data);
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

    return () => {
      cancelled = true;
    };
  }, []);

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

  const handleSelectNode = useCallback((nodeId: string | null) => {
    setSelectedNodeId(nodeId);
    if (nodeId) {
      setFocusSeq((s) => s + 1);
    }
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

  const handleTracePath = useCallback(
    (start: string, end: string) => {
      const result = findShortestPath(
        start,
        end,
        nodesById,
        adjacency,
        activeLayers
      );
      if (result) {
        setPathSteps(result);
        setPathNotFound(false);
        setSelectedNodeId(end);
        setFocusSeq((s) => s + 1);
      } else {
        setPathSteps(null);
        setPathNotFound(true);
      }
    },
    [nodesById, adjacency, activeLayers]
  );

  const selectedNode = selectedNodeId ? nodesById.get(selectedNodeId) || null : null;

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
    <div className="relative h-screen w-screen overflow-hidden bg-[#040711] text-slate-100 select-none">
      {/* 3D WebGL Firmament Canvas */}
      <FirmamentCanvas
        nodes={graph.nodes}
        nodesById={nodesById}
        adjacency={adjacency}
        layoutMode={layoutMode}
        locale={locale}
        visibleTypes={visibleTypes}
        activeLayers={activeLayers}
        revelationFilter={revelationFilter}
        surahFilter={surahFilter}
        selectedNodeId={selectedNodeId}
        focusSeq={focusSeq}
        resetSeq={resetSeq}
        pathSteps={pathSteps}
        showLabels={showLabels}
        onSelectNode={handleSelectNode}
      />

      {/* Top Navigation & Omni-Search HUD */}
      <header className="pointer-events-none absolute inset-x-0 top-0 z-30 flex flex-wrap items-center justify-between gap-3 p-3 sm:p-4">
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
            nodes={graph.nodes}
            verses={verses}
            locale={locale}
            onSelect={(id) => handleSelectNode(id)}
          />
        </div>

        {/* Quick Toolbar */}
        <div className="pointer-events-auto order-2 flex items-center gap-2 md:order-3">
          <button
            type="button"
            onClick={() =>
              setLeftDrawer((d) => (d === "filters" ? null : "filters"))
            }
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium backdrop-blur-xl transition ${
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
            onClick={() =>
              setLeftDrawer((d) => (d === "connect" ? null : "connect"))
            }
            className={`flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-medium backdrop-blur-xl transition ${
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
            onClick={() => {
              setSelectedNodeId(null);
              setPathSteps(null);
              setPathNotFound(false);
              setResetSeq((s) => s + 1);
            }}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/75 px-2.5 py-2 text-xs font-medium text-slate-200 backdrop-blur-xl transition hover:bg-slate-900"
            title={t.resetView}
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => setLocale((l) => (l === "tr" ? "en" : "tr"))}
            className="flex items-center gap-1.5 rounded-xl border border-white/15 bg-slate-950/75 px-2.5 py-2 text-xs font-bold text-amber-200 backdrop-blur-xl transition hover:bg-slate-900"
            title="Switch Language / Dil Değiştir"
          >
            <Globe className="h-3.5 w-3.5" />
            <span>{locale.toUpperCase()}</span>
          </button>
        </div>
      </header>

      {/* Left Floating Drawer (Filters or Connect) */}
      {leftDrawer === "filters" && (
        <aside className="absolute left-3 top-28 z-20 sm:left-4 sm:top-20">
          <FilterPanel
            locale={locale}
            layoutMode={layoutMode}
            onLayoutChange={setLayoutMode}
            visibleTypes={visibleTypes}
            onToggleType={handleToggleType}
            activeLayers={activeLayers}
            onToggleLayer={handleToggleLayer}
            revelationFilter={revelationFilter}
            onRevelationChange={setRevelationFilter}
            surahFilter={surahFilter}
            onSurahFilterChange={setSurahFilter}
            surahs={graph.surahs}
            showLabels={showLabels}
            onToggleLabels={() => setShowLabels((v) => !v)}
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
            pathNotFound={pathNotFound}
            journeys={graph.journeys}
            onChangeFrom={setFromId}
            onChangeTo={setToId}
            onTracePath={handleTracePath}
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
            verses={verses}
            surahs={graph.surahs}
            rootAyahs={graph.rootAyahs}
            activeLayers={activeLayers}
            locale={locale}
            onSelectNode={handleSelectNode}
            onFocusNode={(id) => {
              setSelectedNodeId(id);
              setFocusSeq((s) => s + 1);
            }}
            onConnectFrom={(id) => {
              setFromId(id);
              setLeftDrawer("connect");
            }}
            onClose={() => setSelectedNodeId(null)}
          />
        </aside>
      )}

      {/* Bottom Legend & Quick Guided Journey Pill Bar */}
      <footer className="pointer-events-none absolute inset-x-0 bottom-3 z-20 flex flex-col items-center gap-2 px-3">
        {!selectedNode && !leftDrawer && (
          <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2 rounded-2xl border border-white/12 bg-slate-950/75 px-3.5 py-2 text-xs shadow-xl backdrop-blur-xl">
            <span className="flex items-center gap-1.5 text-slate-300">
              <Compass className="h-3.5 w-3.5 text-amber-300" />
              <span className="hidden md:inline">{t.welcomeTip}</span>
            </span>
            <button
              type="button"
              onClick={() => {
                setFromId("p:adem");
                setToId("p:muhammed");
                setLeftDrawer("connect");
                handleTracePath("p:adem", "p:muhammed");
              }}
              className="rounded-full border border-amber-300/40 bg-amber-400/15 px-2.5 py-1 text-[11px] font-medium text-amber-100 transition hover:bg-amber-400/25"
            >
              {locale === "tr" ? graph.journeys[0].titleTr : graph.journeys[0].titleEn}
            </button>
            <button
              type="button"
              onClick={() => handleSelectNode("a:2:255")}
              className="rounded-full border border-cyan-300/40 bg-cyan-400/15 px-2.5 py-1 text-[11px] font-medium text-cyan-100 transition hover:bg-cyan-400/25"
            >
              {locale === "tr" ? "Âyetü'l-Kürsî (2:255)" : "Ayat al-Kursi (2:255)"}
            </button>
          </div>
        )}

        <div className="flex flex-wrap items-center justify-center gap-3 rounded-full border border-white/10 bg-slate-950/65 px-4 py-1 text-[11px] text-slate-400 backdrop-blur-md">
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#f0c15a]" />
            {t.meccanRingLabel}
          </span>
          <span className="flex items-center gap-1.5">
            <span className="h-2 w-2 rounded-full bg-[#5bc0f8]" />
            {t.medinanRingLabel}
          </span>
          <span className="hidden text-slate-500 sm:inline">•</span>
          <span className="hidden sm:inline">{t.guideHint}</span>
        </div>
      </footer>
    </div>
  );
}
