import type {
  GraphNode,
  IsnadChain,
  NarratorGenerationFilter,
  PathStep,
} from "@/types/firmament";

/**
 * Hard caps for simultaneous 3D isnad rendering. The 2D Inspector timeline is
 * never capped: it always exposes the full interactive chain.
 */
export const MAX_3D_NARRATORS = 32;
export const MAX_3D_ISNAD_ARCS = 48;

export type NarratorLodMode =
  | "off"
  | "selected-hadith"
  | "selected-narrator"
  | "path"
  | "generation"
  | "preview";

export interface NarratorLodParams {
  nodes: GraphNode[];
  nodesById: Map<string, GraphNode>;
  chains: IsnadChain[];
  selectedNodeId: string | null;
  pathSteps: PathStep[] | null;
  showIsnadChains: boolean;
  narratorGenerationFilter: NarratorGenerationFilter;
}

export interface NarratorLodResult {
  /** Narrator node ids that may be rendered in 3D right now. */
  visibleIds: Set<string>;
  mode: NarratorLodMode;
  /** Number of narrators eligible under the active scope, before capping. */
  eligibleCount: number;
  shownCount: number;
  truncated: boolean;
}

export const EMPTY_NARRATOR_LOD: NarratorLodResult = {
  visibleIds: new Set<string>(),
  mode: "off",
  eligibleCount: 0,
  shownCount: 0,
  truncated: false,
};

/**
 * Resolve which narrator nodes the 3D Firmament should show.
 *
 * Priority:
 *   1. selected hadith's isnad chain(s)
 *   2. selected narrator's chains (selected narrator itself always included)
 *   3. narrators on the active Connect path
 *   4. selected generation filter
 *   5. compact preview of the best-connected narrators
 *
 * When Show Isnad Chains is off, only the selected hadith/narrator chain is
 * revealed (legacy selection behaviour). Every branch is capped so a growing
 * hadith corpus can never flood the 3D canvas.
 */
export function resolveNarratorLod({
  nodes,
  nodesById,
  chains,
  selectedNodeId,
  pathSteps,
  showIsnadChains,
  narratorGenerationFilter,
}: NarratorLodParams): NarratorLodResult {
  const narratorNodes: GraphNode[] = [];
  for (const n of nodes) {
    if (n.type === "narrator" && nodesById.has(n.id)) narratorNodes.push(n);
  }
  if (narratorNodes.length === 0) return EMPTY_NARRATOR_LOD;

  const chainById = new Map(chains.map((c) => [c.id, c]));
  const chainCount = new Map<string, number>();
  for (const chain of chains) {
    for (const id of new Set(chain.narratorIds)) {
      chainCount.set(id, (chainCount.get(id) ?? 0) + 1);
    }
  }

  const rankCompare = (a: string, b: string): number => {
    const na = nodesById.get(a);
    const nb = nodesById.get(b);
    if (!na || !nb) return 0;
    const ca = chainCount.get(a) ?? 0;
    const cb = chainCount.get(b) ?? 0;
    if (ca !== cb) return cb - ca;
    if (na.deg !== nb.deg) return nb.deg - na.deg;
    return na.id.localeCompare(nb.id);
  };

  const matchesGeneration = (n: GraphNode, allowedId?: string): boolean => {
    if (
      narratorGenerationFilter === "all" ||
      (allowedId !== undefined && n.id === allowedId)
    ) {
      return true;
    }
    return n.narratorRef?.generation === narratorGenerationFilter;
  };

  const finalize = (
    mode: NarratorLodMode,
    candidateIds: Iterable<string>,
    opts: { applyGenerationFilter: boolean; alwaysId?: string }
  ): NarratorLodResult => {
    const seen = new Set<string>();
    const eligible: string[] = [];
    for (const id of candidateIds) {
      if (seen.has(id)) continue;
      const n = nodesById.get(id);
      if (!n || n.type !== "narrator") continue;
      if (
        opts.applyGenerationFilter &&
        !matchesGeneration(n, opts.alwaysId)
      ) {
        continue;
      }
      seen.add(id);
      eligible.push(id);
    }
    if (opts.alwaysId) {
      const idx = eligible.indexOf(opts.alwaysId);
      if (idx > 0) {
        eligible.splice(idx, 1);
        eligible.unshift(opts.alwaysId);
      }
    }
    const chosen = eligible.slice(0, MAX_3D_NARRATORS);
    return {
      visibleIds: new Set(chosen),
      mode,
      eligibleCount: eligible.length,
      shownCount: chosen.length,
      truncated: eligible.length > chosen.length,
    };
  };

  const selected = selectedNodeId ? nodesById.get(selectedNodeId) ?? null : null;

  // Show Isnad Chains off: retain the selected hadith/narrator chain reveal,
  // still capped for large corpora.
  if (!showIsnadChains) {
    if (selected?.type === "hadith") {
      const ids: string[] = [];
      for (const cid of selected.hadithRef?.chainIds ?? []) {
        for (const nid of chainById.get(cid)?.narratorIds ?? []) ids.push(nid);
      }
      return finalize("selected-hadith", ids, {
        applyGenerationFilter: false,
      });
    }
    if (selected?.type === "narrator") {
      const ids: string[] = [selected.id];
      for (const chain of chains) {
        if (!chain.narratorIds.includes(selected.id)) continue;
        for (const nid of chain.narratorIds) ids.push(nid);
      }
      return finalize("selected-narrator", ids, {
        applyGenerationFilter: false,
        alwaysId: selected.id,
      });
    }
    return EMPTY_NARRATOR_LOD;
  }

  // 1. Selected hadith chain(s). A generation filter narrows the chain.
  if (selected?.type === "hadith") {
    const ids: string[] = [];
    for (const cid of selected.hadithRef?.chainIds ?? []) {
      for (const nid of chainById.get(cid)?.narratorIds ?? []) ids.push(nid);
    }
    return finalize("selected-hadith", ids, {
      applyGenerationFilter: true,
    });
  }

  // 2. Selected narrator: reveal all chains they appear in (capped).
  if (selected?.type === "narrator") {
    const mateIds = new Set<string>();
    for (const chain of chains) {
      if (!chain.narratorIds.includes(selected.id)) continue;
      for (const nid of chain.narratorIds) {
        if (nid !== selected.id) mateIds.add(nid);
      }
    }
    const rankedMates = [...mateIds].sort(rankCompare);
    return finalize(
      "selected-narrator",
      [selected.id, ...rankedMates],
      {
        applyGenerationFilter: true,
        alwaysId: selected.id,
      }
    );
  }

  // 3. Active Connect path narrators.
  if (pathSteps && pathSteps.length > 0) {
    const pathNarrators = pathSteps
      .filter((step) => step.node.type === "narrator")
      .map((step) => step.node.id);
    if (pathNarrators.length > 0) {
      return finalize("path", pathNarrators, {
        applyGenerationFilter: false,
      });
    }
  }

  // 4. Generation filter: show the best-connected narrators of that tabaqah.
  if (narratorGenerationFilter !== "all") {
    const ids = narratorNodes
      .filter((n) => matchesGeneration(n))
      .map((n) => n.id)
      .sort(rankCompare);
    return finalize("generation", ids, { applyGenerationFilter: true });
  }

  // 5. Compact default preview so toggling isnad on immediately shows a clean,
  // representative constellation instead of the whole corpus.
  const previewIds = narratorNodes.map((n) => n.id).sort(rankCompare);
  return finalize("preview", previewIds, { applyGenerationFilter: false });
}
