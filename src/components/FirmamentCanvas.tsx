"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type {
  AuthenticityFilter,
  BookIsolation,
  GraphEdge,
  GraphNode,
  IsnadChain,
  Locale,
  NodeType,
  PathStep,
  ProvenanceLayer,
  RevelationFilter,
} from "@/types/firmament";
import { LAYER_COLORS } from "@/lib/i18n";
import {
  EDGE_KIND_STYLES,
  getEdgeColor,
  getNodeColorHex,
} from "@/lib/hadith";
import {
  MAX_3D_ISNAD_ARCS,
  type NarratorLodResult,
} from "@/lib/narratorLod";
import type { JourneyCanvasState } from "@/lib/journeys";

interface FirmamentCanvasProps {
  nodes: GraphNode[];
  nodesById: Map<string, GraphNode>;
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>;
  chains: IsnadChain[];
  locale: Locale;
  visibleTypes: Set<NodeType>;
  activeLayers: Set<ProvenanceLayer>;
  authenticityFilter: AuthenticityFilter;
  showIsnadChains: boolean;
  narratorLod: NarratorLodResult;
  revelationFilter: RevelationFilter;
  surahFilter: number | null;
  bookIsolation: BookIsolation | null;
  journey: JourneyCanvasState | null;
  selectedNodeId: string | null;
  highlightedNodeIds?: Set<string> | null;
  /** Emphasize asbab_nuzul provenance arcs among the highlighted constellation. */
  highlightAsbabNuzul?: boolean;
  focusSeq: number;
  resetSeq: number;
  pathSteps: PathStep[] | null;
  showLabels: boolean;
  /** Phase 31 — mobile / low-power rendering profile (DPR 1, fewer particles/glows, 30 FPS). */
  lowPower?: boolean;
  onSelectNode: (nodeId: string | null) => void;
  /** Called when WebGL context creation fails so the app can fall back to List mode. */
  onWebGLUnavailable?: () => void;
}

interface FloatingLabel {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  emphasis: "selected" | "hover" | "path" | "query" | "hub" | "journey";
}

const STAR_VERTEX_SHADER = `
  attribute float aSize;
  attribute float aAlpha;
  attribute float aPulse;
  attribute float aShape;
  attribute float aHighlight;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vShape;
  varying float vHighlight;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vShape = aShape;
    vHighlight = aHighlight;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float pulse = aPulse > 0.5
      ? (1.0 + (0.22 + 0.12 * aHighlight) * sin(uTime * (3.4 + aHighlight * 1.5)))
      : 1.0;
    float dist = max(18.0, -mvPosition.z);
    // Slightly enlarge crafted markers so their geometry reads at a distance.
    float shapeBoost = aShape > 1.5 ? 1.22 : (aShape > 0.5 ? 1.1 : 1.0);
    float highlightBoost = 1.0 + 0.42 * aHighlight;
    gl_PointSize = clamp((aSize * shapeBoost * highlightBoost * pulse * uPixelRatio * 240.0) / dist, 2.0, 96.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = `
  uniform float uGlow;
  varying vec3 vColor;
  varying float vAlpha;
  varying float vShape;
  varying float vHighlight;

  void main() {
    if (vAlpha < 0.01) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;

    // Shape 1 — ayah: eight-pointed geometric rosette (two interlocked squares).
    if (vShape > 0.5 && vShape < 1.5) {
      float angle = atan(uv.y, uv.x);
      float edge = 0.56 + 0.4 * abs(cos(4.0 * angle));
      if (d > edge) discard;
      float core = exp(-d * d * 7.0);
      float ring = smoothstep(edge, edge - 0.07, d) - smoothstep(edge * 0.55, edge * 0.45, d);
      float halo = exp(-d * d * 2.4) * 0.5 * vHighlight * uGlow;
      vec3 finalColor = mix(vColor, vec3(1.0, 0.98, 0.9), core * 0.45 + ring * 0.35 + vHighlight * 0.3);
      gl_FragColor = vec4(finalColor, (0.42 + core * 0.62 + ring * 0.35 + halo) * vAlpha);
      return;
    }

    // Shape 2 — narrator: hollow ring, visibly lighter than the stars.
    if (vShape > 1.5) {
      if (d > 0.98) discard;
      float outer = smoothstep(0.98, 0.86, d);
      float inner = smoothstep(0.56, 0.68, d);
      float ring = clamp(outer - inner, 0.0, 1.0);
      float halo = exp(-d * d * 3.0) * (0.22 + 0.4 * vHighlight) * uGlow;
      vec3 finalColor = mix(vColor, vec3(1.0, 1.0, 1.0), ring * 0.35 + vHighlight * 0.3);
      gl_FragColor = vec4(finalColor, (ring * 0.95 + halo) * vAlpha);
      return;
    }

    // Shape 0 — hadith & other nodes: minimal soft glowing dot.
    float core = exp(-d * d * 9.5);
    float halo = exp(-d * 3.1) * (0.55 + 0.45 * vHighlight) * uGlow;
    float intensity = core + halo;
    vec3 finalColor = mix(vColor, vec3(1.0, 0.99, 0.95), core * 0.72 + vHighlight * 0.25);
    gl_FragColor = vec4(finalColor, intensity * vAlpha);
  }
`;

export default function FirmamentCanvas({
  nodes,
  nodesById,
  adjacency,
  chains,
  locale,
  visibleTypes,
  activeLayers,
  authenticityFilter,
  showIsnadChains,
  narratorLod,
  revelationFilter,
  surahFilter,
  bookIsolation,
  journey = null,
  selectedNodeId,
  highlightedNodeIds = null,
  highlightAsbabNuzul = false,
  focusSeq,
  resetSeq,
  pathSteps,
  showLabels,
  lowPower = false,
  onSelectNode,
  onWebGLUnavailable,
}: FirmamentCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [labels, setLabels] = useState<FloatingLabel[]>([]);
  const labelsRef = useRef<FloatingLabel[]>(labels);
  labelsRef.current = labels;

  // Refs synced with React state for zero-allocation animation loop
  const propsRef = useRef({
    nodes,
    nodesById,
    adjacency,
    chains,
    locale,
    visibleTypes,
    activeLayers,
    authenticityFilter,
    showIsnadChains,
    revelationFilter,
    surahFilter,
    bookIsolation,
    journey,
    selectedNodeId,
    highlightedNodeIds,
    highlightAsbabNuzul,
    pathSteps,
    showLabels,
    hoveredId,
    onSelectNode,
    onWebGLUnavailable,
  });
  propsRef.current = {
    nodes,
    nodesById,
    adjacency,
    chains,
    locale,
    visibleTypes,
    activeLayers,
    authenticityFilter,
    showIsnadChains,
    revelationFilter,
    surahFilter,
    bookIsolation,
    journey,
    selectedNodeId,
    highlightedNodeIds,
    highlightAsbabNuzul,
    pathSteps,
    showLabels,
    hoveredId,
    onSelectNode,
    onWebGLUnavailable,
  };

  // Precompute filter mask + neighbor highlight + path sets
  const {
    visibleMask,
    neighborIds,
    pathNodeIds,
    supplementaryNodeIds,
    revealNarratorIds,
    bookTargetIds,
    bookActive,
    journeyMilestoneIds,
    journeySupportIds,
  } = useMemo(() => {
    const mask = new Uint8Array(nodes.length);
    const nSet = new Set<string>();
    const pSet = new Set<string>();
    const suppSet = new Set<string>();
    const journeyMilestones = new Set<string>();
    const journeySupports = new Set<string>();
    if (journey) {
      for (const m of journey.milestones) journeyMilestones.add(m.nodeId);
      for (const id of journey.supportIds) journeySupports.add(id);
    }
    const hadithLayerOn = activeLayers.has("hadith");
    const narratorTypeOn = visibleTypes.has("narrator");

    // Phase 16 — book isolation is active only while the hadith layer/type are
    // enabled. Targets stay bright; every other visible star is dimmed.
    const bookActive =
      Boolean(bookIsolation) && hadithLayerOn && visibleTypes.has("hadith");
    const bookTargets = new Set<string>();
    if (bookActive && bookIsolation) {
      for (const id of bookIsolation.hadithIds) bookTargets.add(id);
      if (bookIsolation.isolateLinked) {
        for (const id of bookIsolation.linkedIds) bookTargets.add(id);
      }
    }

    if (pathSteps) {
      for (const s of pathSteps) {
        pSet.add(s.node.id);
        // Supplementary hadiths are attached to path ayahs, never path steps.
        for (const sup of s.supplementaryHadiths ?? []) {
          suppSet.add(sup.node.id);
        }
      }
    }

    if (selectedNodeId) {
      nSet.add(selectedNodeId);
      const adj = adjacency.get(selectedNodeId) || [];
      for (const item of adj) {
        if (activeLayers.has(item.edge.l)) {
          nSet.add(item.neighbor);
        }
      }
    }

    // LOD resolves the capped narrator scope (selected chain / path / filtered
    // generation / preview). The 2D Inspector timeline is never capped.
    const revealNarrators = narratorLod.visibleIds;

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      let baseOk = visibleTypes.has(n.type);
      if (n.type === "hadith") {
        baseOk =
          hadithLayerOn &&
          visibleTypes.has("hadith") &&
          (authenticityFilter === "all" ||
            n.hadithRef?.authenticity === authenticityFilter);
      } else if (n.type === "narrator") {
        baseOk =
          hadithLayerOn &&
          narratorTypeOn &&
          showIsnadChains &&
          revealNarrators.has(n.id);
      }
      if (baseOk && revelationFilter !== "all" && (n.type === "ayah" || n.type === "surah")) {
        baseOk = n.rev === revelationFilter;
      }
      // Focus Surah always surfaces the chosen surah's own ayah arc, while
      // every other ayah node stays mounted and is visibly dimmed below.
      if (
        surahFilter !== null &&
        (n.type === "ayah" || n.type === "surah") &&
        n.surah === surahFilter
      ) {
        baseOk = true;
      }

      const isBookTarget = bookTargets.has(n.id);
      const isJourneyNode =
        journeyMilestones.has(n.id) || journeySupports.has(n.id);
      const isExplicit =
        n.id === selectedNodeId ||
        pSet.has(n.id) ||
        suppSet.has(n.id) ||
        isBookTarget ||
        isJourneyNode ||
        Boolean(highlightedNodeIds?.has(n.id));
      const isNeighbor = nSet.has(n.id);
      let ok = baseOk || isExplicit || isNeighbor;

      if (n.type === "hadith") {
        // Master layer off hides every hadith-layer node. Selection/path/highlight
        // can override the authenticity/type filter, but ordinary neighbors cannot.
        // The active journey milestone's supporting hadiths are always surfaced.
        ok = journeySupports.has(n.id) || (hadithLayerOn && (baseOk || isExplicit));
      } else if (n.type === "narrator") {
        if (!hadithLayerOn) ok = false;
        else if (showIsnadChains) {
          // Only the capped LOD scope is eligible; explicit selections/path/highlights
          // still surface so the user never loses context.
          ok = (narratorTypeOn && revealNarrators.has(n.id)) || isExplicit;
        } else {
          // Show Isnad Chains off: only selection-revealed chain narrators appear.
          ok = revealNarrators.has(n.id) || isExplicit;
        }
      }
      mask[i] = ok ? 1 : 0;
    }

    return {
      visibleMask: mask,
      neighborIds: nSet,
      pathNodeIds: pSet,
      supplementaryNodeIds: suppSet,
      revealNarratorIds: revealNarrators,
      bookTargetIds: bookTargets,
      bookActive,
      journeyMilestoneIds: journeyMilestones,
      journeySupportIds: journeySupports,
    };
  }, [
    nodes,
    adjacency,
    visibleTypes,
    activeLayers,
    authenticityFilter,
    showIsnadChains,
    narratorLod,
    revelationFilter,
    surahFilter,
    bookIsolation,
    journey,
    selectedNodeId,
    highlightedNodeIds,
    pathSteps,
    nodesById,
  ]);

  const filterRef = useRef({
    visibleMask,
    neighborIds,
    pathNodeIds,
    supplementaryNodeIds,
    revealNarratorIds,
    bookTargetIds,
    bookActive,
    journeyMilestoneIds,
    journeySupportIds,
  });
  filterRef.current = {
    visibleMask,
    neighborIds,
    pathNodeIds,
    supplementaryNodeIds,
    revealNarratorIds,
    bookTargetIds,
    bookActive,
    journeyMilestoneIds,
    journeySupportIds,
  };

  // Camera fly-to target ref
  const cameraAnimRef = useRef<{
    active: boolean;
    startPos: THREE.Vector3;
    endPos: THREE.Vector3;
    startTarget: THREE.Vector3;
    endTarget: THREE.Vector3;
    progress: number;
  } | null>(null);

  // Brief luminous pulse when the user activates Focus Surah.
  const surahFlashRef = useRef<{ surah: number | null; until: number }>({
    surah: null,
    until: 0,
  });

  const sceneRefs = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    starGeo: THREE.BufferGeometry;
    edgeGroup: THREE.Group;
    currentPositions: Float32Array;
    updateAttributes: () => void;
    rebuildEdges: () => void;
  } | null>(null);

  // Initialize Three.js scene once when `nodes` arrives
  useEffect(() => {
    const container = containerRef.current;
    if (!container || nodes.length === 0) return;

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    const isCoarsePointer =
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: coarse)").matches;
    // Phase 31 — cap DPR to 1 in Low-Power Mode to cut fill-rate by up to 4x.
    const maxPixelRatio = lowPower ? 1 : 2;
    const renderPixelRatio = Math.min(
      window.devicePixelRatio || 1,
      maxPixelRatio
    );

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040711, 0.0011);

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.5, 2200);
    camera.position.set(0, 140, 300);

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !lowPower,
        alpha: true,
        powerPreference: lowPower ? "low-power" : "high-performance",
      });
    } catch (err) {
      // WebGL unavailable (very old GPU / disabled hardware acceleration):
      // fall back to the 2D List explorer instead of crashing the app.
      console.error("WebGL context could not be created:", err);
      propsRef.current.onWebGLUnavailable?.();
      return;
    }
    renderer.setSize(width, height);
    renderer.setPixelRatio(renderPixelRatio);
    renderer.setClearColor(0x040711, 1);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);
    // Prevent browser scroll/zoom gestures from stealing touch orbit/pinch.
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.style.userSelect = "none";

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = lowPower ? 0.085 : 0.065;
    // Slightly more responsive orbit and pinch-zoom for touch screens.
    controls.rotateSpeed = isCoarsePointer ? 0.95 : 0.65;
    controls.zoomSpeed = isCoarsePointer ? 1.15 : 0.95;
    controls.panSpeed = 0.85;
    controls.screenSpacePanning = true;
    controls.touches = {
      ONE: THREE.TOUCH.ROTATE,
      TWO: THREE.TOUCH.DOLLY_PAN,
    };
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
    controls.minDistance = 14;
    controls.maxDistance = 560;
    controls.target.set(0, 0, 0);

    let isControlsActive = false;
    let activePointerId: number | null = null;
    const onControlsStart = () => {
      isControlsActive = true;
      if (cameraAnimRef.current) cameraAnimRef.current.active = false;
    };
    const onControlsEnd = () => {
      isControlsActive = false;
      activePointerId = null;
    };
    controls.addEventListener("start", onControlsStart);
    controls.addEventListener("end", onControlsEnd);

    // 1. Ambient deep-space starfield (reduced in Low-Power Mode)
    const bgCount = lowPower ? 420 : 1300;
    const bgPos = new Float32Array(bgCount * 3);
    const bgCol = new Float32Array(bgCount * 3);
    for (let i = 0; i < bgCount; i++) {
      const r = 520 + Math.random() * 420;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);
      bgPos[i * 3] = r * Math.sin(phi) * Math.cos(theta);
      bgPos[i * 3 + 1] = r * Math.cos(phi);
      bgPos[i * 3 + 2] = r * Math.sin(phi) * Math.sin(theta);
      const b = 0.35 + Math.random() * 0.45;
      bgCol[i * 3] = b * 0.85;
      bgCol[i * 3 + 1] = b * 0.9;
      bgCol[i * 3 + 2] = b;
    }
    const bgGeo = new THREE.BufferGeometry();
    bgGeo.setAttribute("position", new THREE.BufferAttribute(bgPos, 3));
    bgGeo.setAttribute("color", new THREE.BufferAttribute(bgCol, 3));
    const bgMat = new THREE.PointsMaterial({
      size: 1.5,
      vertexColors: true,
      transparent: true,
      opacity: lowPower ? 0.3 : 0.42,
      depthWrite: false,
    });
    scene.add(new THREE.Points(bgGeo, bgMat));

    // 2. Cosmic guide rings for the permanent Rings layout
    const ringGroup = new THREE.Group();
    const makeRing = (radius: number, color: number, opacity: number, tiltX = 0) => {
      const segs = 180;
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= segs; i++) {
        const a = (i / segs) * Math.PI * 2;
        pts.push(new THREE.Vector3(Math.cos(a) * radius, 0, Math.sin(a) * radius));
      }
      const g = new THREE.BufferGeometry().setFromPoints(pts);
      const m = new THREE.LineBasicMaterial({ color, transparent: true, opacity });
      const line = new THREE.Line(g, m);
      line.rotation.x = tiltX;
      return line;
    };
    ringGroup.add(makeRing(140, 0xf0c15a, 0.14, 0.04)); // Meccan outer ring
    ringGroup.add(makeRing(96, 0x5bc0f8, 0.16, -0.04)); // Medinan inner ring
    ringGroup.add(makeRing(78, 0x4ef2d2, 0.08, 0));     // Root shell
    ringGroup.add(makeRing(44, 0xff7b72, 0.07, 0));     // Prophet shell

    // Phase 24 — guide rings for the dedicated outer hadith band and the
    // faint narrator halo beyond it, derived from the Quranic outer radius.
    let quranOuterRadius = 0;
    for (const n of nodes) {
      if (n.type === "hadith" || n.type === "narrator") continue;
      const p = n.pos;
      const r = Math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2]);
      if (r > quranOuterRadius) quranOuterRadius = r;
    }
    if (quranOuterRadius > 0) {
      ringGroup.add(makeRing(quranOuterRadius * 1.18, 0x34d399, 0.1, 0.02));
      ringGroup.add(makeRing(quranOuterRadius * 1.245, 0x34d399, 0.055, 0));
      ringGroup.add(makeRing(quranOuterRadius * 1.31, 0x34d399, 0.08, -0.02));
      ringGroup.add(makeRing(quranOuterRadius * 1.405, 0xc4b5fd, 0.05, 0));
    }
    scene.add(ringGroup);

    // 3. Main 6,516+ Star Particle System
    const count = nodes.length;
    const nodeIndexMap = new Map<string, number>();
    for (let i = 0; i < count; i++) nodeIndexMap.set(nodes[i].id, i);
    const currentPositions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);
    const targetAlphas = new Float32Array(count);
    const pulses = new Float32Array(count);
    const shapes = new Float32Array(count);
    const highlights = new Float32Array(count);

    const tmpColor = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const n = nodes[i];
      const p = n.pos;
      currentPositions[i * 3] = p[0];
      currentPositions[i * 3 + 1] = p[1];
      currentPositions[i * 3 + 2] = p[2];

      tmpColor.set(getNodeColorHex(n));
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
      // 0 = soft glowing dot, 1 = ayah 8-point rosette, 2 = narrator hollow ring
      shapes[i] = n.type === "ayah" ? 1 : n.type === "narrator" ? 2 : 0;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(currentPositions, 3));
    starGeo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    starGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    starGeo.setAttribute("aAlpha", new THREE.BufferAttribute(alphas, 1));
    starGeo.setAttribute("aPulse", new THREE.BufferAttribute(pulses, 1));
    starGeo.setAttribute("aShape", new THREE.BufferAttribute(shapes, 1));
    starGeo.setAttribute("aHighlight", new THREE.BufferAttribute(highlights, 1));

    const starMat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: renderPixelRatio },
        uGlow: { value: lowPower ? 0.35 : 1.0 },
      },
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    const starPoints = new THREE.Points(starGeo, starMat);
    scene.add(starPoints);

    // 4. Connection Arcs Group
    const edgeGroup = new THREE.Group();
    scene.add(edgeGroup);

    // Phase 25 — dedicated group for the chronological Sîret journey arc.
    const journeyGroup = new THREE.Group();
    scene.add(journeyGroup);

    const updateAttributes = () => {
      const {
        selectedNodeId: selId,
        hoveredId: hovId,
        pathSteps: pSteps,
        highlightedNodeIds: hSet,
        journey: jState,
      } = propsRef.current;
      const {
        visibleMask: mask,
        neighborIds: nSet,
        pathNodeIds: pSet,
        supplementaryNodeIds: suppSet,
        revealNarratorIds: revealedSet,
        bookTargetIds: bookTargets,
        bookActive: isBookActive,
        journeyMilestoneIds: jMilestones,
        journeySupportIds: jSupports,
      } = filterRef.current;
      const hasJourney = Boolean(jState);
      const hasHighlightSet = Boolean(hSet && hSet.size > 0);
      const hasFocus = Boolean(selId || (pSteps && pSteps.length > 0) || hasHighlightSet);
      const sFilter = propsRef.current.surahFilter;
      const surahFlashActive =
        sFilter !== null &&
        surahFlashRef.current.surah === sFilter &&
        performance.now() < surahFlashRef.current.until;

      for (let i = 0; i < count; i++) {
        const n = nodes[i];
        const vis = mask[i] === 1;
        const isSel = n.id === selId;
        const isHov = n.id === hovId;
        const isPath = pSet.has(n.id);
        const isSupplement = Boolean(suppSet && suppSet.has(n.id));
        const isQueryHit = Boolean(hSet && hSet.has(n.id));
        const isNeighbor = nSet.has(n.id);
        const isRevealedNarrator = Boolean(revealedSet && revealedSet.has(n.id));
        const isBookTarget = isBookActive && bookTargets.has(n.id);
        const isJourneyActive = hasJourney && n.id === jState?.activeNodeId;
        const isJourneyMilestone = hasJourney && jMilestones.has(n.id);
        const isJourneySupport = hasJourney && jSupports.has(n.id);

        let baseSize = 1.9;
        if (n.type === "surah") baseSize = 4.2;
        else if (n.type === "concept" || n.type === "person") baseSize = 5.6 + Math.min(3.5, n.deg * 0.08);
        else if (n.type === "story" || n.type === "place" || n.type === "nation") baseSize = 4.8;
        else if (n.type === "root") baseSize = 4.4;
        // Phase 23 — Quran-first hierarchy: ayah rosettes are the luminous
        // backbone; hadiths are restrained supporting dots until emphasized.
        else if (n.type === "hadith") baseSize = 2.4 + Math.min(0.6, n.deg * 0.08);
        else if (n.type === "narrator") baseSize = 2.5;
        else if (n.type === "ayah") baseSize = n.deg > 2 ? 3.2 : 2.1;

        if (isSel || isPath) baseSize *= 1.85;
        else if (isSupplement) baseSize *= 1.25;
        else if (isQueryHit) baseSize *= n.type === "hadith" ? 2.35 : 1.85;
        else if (isHov || isNeighbor) baseSize *= 1.45;
        else if (isRevealedNarrator) baseSize *= 1.3;

        if (isBookActive) {
          if (isBookTarget) {
            baseSize *=
              n.type === "hadith"
                ? 1.5
                : n.type === "ayah" || n.type === "person" || n.type === "concept"
                  ? 1.35
                  : 1.22;
          } else {
            baseSize *= 0.82;
          }
        }

        // Phase 25 — journey emphasis: active ayah & supporting hadiths glow,
        // the other milestone ayahs stay crisp, and the rest of the outer
        // hadith ring remains calm and dimmed.
        if (hasJourney) {
          if (isJourneyActive) {
            baseSize *= n.type === "ayah" ? 2.45 : 2.1;
          } else if (isJourneySupport) {
            baseSize *= 2.25;
          } else if (isJourneyMilestone) {
            baseSize *= 1.65;
          } else if (n.type === "hadith") {
            baseSize *= 0.8;
          }
        }

        sizes[i] = baseSize;

        if (!vis) {
          targetAlphas[i] = 0.0;
        } else if (hasJourney) {
          if (isJourneyActive || isJourneySupport) {
            targetAlphas[i] = 1.0;
          } else if (isJourneyMilestone) {
            targetAlphas[i] = 0.92;
          } else if (n.type === "hadith") {
            targetAlphas[i] = 0.055;
          } else if (n.type === "narrator") {
            targetAlphas[i] = 0.05;
          } else {
            targetAlphas[i] = 0.13;
          }
        } else if (isBookActive) {
          if (isBookTarget) {
            targetAlphas[i] =
              isSel || isHov || isPath || isQueryHit || isSupplement
                ? 1.0
                : n.type === "hadith"
                  ? 0.98
                  : 0.9;
          } else {
            targetAlphas[i] = 0.07;
          }
        } else if (isSel || isPath || isHov || isQueryHit || isSupplement) {
          targetAlphas[i] = 1.0;
        } else if (hasFocus) {
          targetAlphas[i] =
            isNeighbor || isRevealedNarrator ? 0.96 : 0.12;
        } else if (n.type === "hadith") {
          // Phase 23 — Quran-first startup glow: thousands of hadith dots
          // stay discoverable but recede behind golden/blue ayah rosettes
          // until selected, searched, isolated or highlighted by a query.
          targetAlphas[i] = 0.36;
          sizes[i] *= 0.85;
        } else {
          targetAlphas[i] =
            n.type === "ayah"
              ? n.deg > 2
                ? 0.82
                : 0.58
              : n.type === "narrator"
                ? 0.86
                : 0.94;
        }

        pulses[i] =
          isSel || isPath || isQueryHit || isJourneyActive || isJourneySupport
            ? 1.0
            : 0.0;
        highlights[i] =
          isQueryHit ||
          (isSel && n.type === "hadith") ||
          (hasJourney && (isJourneyActive || isJourneySupport))
            ? 1.0
            : 0.0;

        // Phase 28 — Focus Surah: matching surah/ayah arc beams brightly (with a
        // short highlight pulse on activation), while every non-matching ayah and
        // background node is clearly dimmed so the chosen surah reads instantly.
        if (sFilter !== null) {
          const isAyahOrSurah = n.type === "ayah" || n.type === "surah";
          const matchesSurah = isAyahOrSurah && n.surah === sFilter;
          const keepExplicit =
            isSel ||
            isPath ||
            isSupplement ||
            isQueryHit ||
            isJourneyActive ||
            isJourneyMilestone ||
            isJourneySupport ||
            (isBookActive && isBookTarget);
          if (matchesSurah) {
            targetAlphas[i] = 1.0;
            sizes[i] *= surahFlashActive ? 1.46 : 1.16;
            pulses[i] = surahFlashActive ? 1.0 : isSel || isPath || isQueryHit ? 1.0 : 0.0;
            highlights[i] = surahFlashActive ? 1.0 : 0.0;
          } else if (keepExplicit) {
            targetAlphas[i] = 1.0;
          } else {
            targetAlphas[i] = isAyahOrSurah ? 0.045 : 0.06;
            sizes[i] *= 0.86;
            pulses[i] = 0.0;
            highlights[i] = 0.0;
          }
        }
      }

      starGeo.attributes.aSize.needsUpdate = true;
      starGeo.attributes.aPulse.needsUpdate = true;
      starGeo.attributes.aHighlight.needsUpdate = true;
    };

    const clearGroup = (group: THREE.Group) => {
      while (group.children.length > 0) {
        const child = group.children[0] as THREE.Mesh;
        group.remove(child);
        child.geometry?.dispose();
        const mat = child.material as
          | THREE.Material
          | THREE.Material[]
          | undefined;
        if (Array.isArray(mat)) mat.forEach((m) => m.dispose());
        else mat?.dispose();
      }
    };

    const rebuildEdges = () => {
      // Dispose old edge & journey geometries/materials
      clearGroup(edgeGroup);
      clearGroup(journeyGroup);

      const {
        selectedNodeId: selId,
        hoveredId: hovId,
        highlightedNodeIds: hSetArcs,
        highlightAsbabNuzul: highlightAsbabArcs,
        pathSteps: pSteps,
        adjacency: adj,
        chains: chainList,
        activeLayers: layers,
        nodesById: nMap,
        showIsnadChains: showIsnad,
        authenticityFilter: authFilter,
        bookIsolation: bIso,
        journey: jState,
      } = propsRef.current;
      const bookActiveNow = filterRef.current.bookActive;
      const bookTargetsNow = filterRef.current.bookTargetIds;

      const addArc = (
        a: GraphNode,
        b: GraphNode,
        colorHex: string,
        opacity: number,
        arcLift = 0.18,
        dashed = false,
        dashSize = 2.2,
        gapSize = 1.5
      ) => {
        const pa = a.pos;
        const pb = b.pos;
        const va = new THREE.Vector3(pa[0], pa[1], pa[2]);
        const vb = new THREE.Vector3(pb[0], pb[1], pb[2]);
        const mid = new THREE.Vector3().addVectors(va, vb).multiplyScalar(0.5);
        const dist = va.distanceTo(vb);
        const isHadithAyahArc =
          (a.type === "hadith" && b.type === "ayah") ||
          (a.type === "ayah" && b.type === "hadith");
        // Phase 24 — outer-ring hadith → inner-ayah provenance arcs arch a
        // little higher so they read as graceful bridges, not flat chords.
        const lift = isHadithAyahArc
          ? Math.min(68, Math.max(16, dist * Math.max(0.26, arcLift)))
          : Math.min(34, dist * arcLift);
        mid.y += lift;

        const curve = new THREE.QuadraticBezierCurve3(va, mid, vb);
        const pts = curve.getPoints(dashed ? 36 : 24);
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        if (dashed) {
          const mat = new THREE.LineDashedMaterial({
            color: colorHex,
            transparent: true,
            opacity,
            dashSize,
            gapSize,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          const line = new THREE.Line(geo, mat);
          line.computeLineDistances();
          edgeGroup.add(line);
        } else {
          const mat = new THREE.LineBasicMaterial({
            color: colorHex,
            transparent: true,
            opacity,
            depthWrite: false,
            blending: THREE.AdditiveBlending,
          });
          edgeGroup.add(new THREE.Line(geo, mat));
        }
      };

      /** Draw an arc with Phase 9 edge-kind styling, falling back to layer colors. */
      const drawEdgeArc = (a: GraphNode, b: GraphNode, edge: GraphEdge, multiplier = 1) => {
        if (edge.kind) {
          const style = EDGE_KIND_STYLES[edge.kind];
          addArc(
            a,
            b,
            style.color,
            style.opacity * multiplier,
            style.arcLift,
            style.dashed,
            style.dashSize,
            style.gapSize
          );
          if (
            !lowPower &&
            style.glow &&
            (multiplier >= 0.8 || edge.kind === "asbab_nuzul")
          ) {
            addArc(
              a,
              b,
              style.glowColor ?? "#bae6fd",
              (edge.kind === "asbab_nuzul" ? 0.42 : 0.3) * multiplier,
              style.arcLift + (edge.kind === "asbab_nuzul" ? 0.03 : 0.02)
            );
          }
          return;
        }
        addArc(a, b, LAYER_COLORS[edge.l], 0.58 * multiplier, 0.16);
      };

      // Total transmitted_to arcs rendered at once are hard-capped for 60 FPS.
      let isnadArcBudget = MAX_3D_ISNAD_ARCS;

      // Draw active node's provenance-colored edges (suppressed during the
      // guided journey so only the journey's own arcs glow).
      const inspectId = jState ? null : selId || hovId;
      if (inspectId) {
        const list = adj.get(inspectId) || [];
        const srcNode = nMap.get(inspectId);
        if (srcNode) {
          const isSelected = selId === inspectId;
          const allowChainArcs =
            showIsnad ||
            (Boolean(selId) && (srcNode.type === "hadith" || srcNode.type === "narrator"));
          const maxArcs = 100;
          let drawn = 0;
          for (const { neighbor, edge } of list) {
            if (!layers.has(edge.l)) continue;
            if (edge.kind === "transmitted_to") {
              if (!allowChainArcs || isnadArcBudget <= 0) continue;
            }
            const dstNode = nMap.get(neighbor);
            if (!dstNode) continue;
            const dstIdx = nodeIndexMap.get(dstNode.id);
            if (dstIdx === undefined || filterRef.current.visibleMask[dstIdx] === 0) continue;
            // In book isolation mode only arcs to isolated book targets stay lit.
            if (bookActiveNow && !bookTargetsNow.has(dstNode.id)) continue;
            drawEdgeArc(srcNode, dstNode, edge, isSelected ? 1 : 0.6);
            if (edge.kind === "transmitted_to") isnadArcBudget--;
            drawn++;
            if (drawn >= maxArcs) break;
          }
        }
      }

      // Full isnad chain arcs for a focused hadith or narrator (drawn across the
      // chain, never across an explicit muʿallaq gap). When Show Isnad Chains is
      // on, also connect the visible LOD narrators within the arc budget.
      if (!jState && layers.has("hadith") && (selId || showIsnad)) {
        const anchorId = selId || inspectId;
        const anchor = anchorId ? nMap.get(anchorId) : null;
        const style = EDGE_KIND_STYLES.transmitted_to;
        const drawnChainKeys = new Set<string>();
        const drawChainSegments = (chain: IsnadChain, opacity: number) => {
          if (isnadArcBudget <= 0) return;
          const gapIdx = chain.complete
            ? -1
            : chain.narratorIds.indexOf(chain.gapAfterNarratorId ?? "");
          for (
            let j = 0;
            j < chain.narratorIds.length - 1 && isnadArcBudget > 0;
            j++
          ) {
            if (j === gapIdx) continue;
            const a = nMap.get(chain.narratorIds[j]);
            const b = nMap.get(chain.narratorIds[j + 1]);
            if (!a || !b) continue;
            const aIdx = nodeIndexMap.get(a.id);
            const bIdx = nodeIndexMap.get(b.id);
            if (
              aIdx === undefined ||
              bIdx === undefined ||
              filterRef.current.visibleMask[aIdx] === 0 ||
              filterRef.current.visibleMask[bIdx] === 0
            ) {
              continue;
            }
            const key =
              a.id < b.id ? `${a.id}|${b.id}` : `${b.id}|${a.id}`;
            if (drawnChainKeys.has(key)) continue;
            drawnChainKeys.add(key);
            addArc(
              a,
              b,
              style.color,
              opacity,
              style.arcLift,
              true,
              style.dashSize,
              style.gapSize
            );
            isnadArcBudget--;
          }
        };

        const anchorApplies =
          anchor && (anchor.type === "hadith" || anchor.type === "narrator");
        if (anchor && anchorApplies) {
          for (const chain of chainList) {
            if (isnadArcBudget <= 0) break;
            const applies =
              anchor.type === "hadith"
                ? Boolean(anchor.hadithRef?.chainIds.includes(chain.id))
                : chain.narratorIds.includes(anchor.id);
            if (!applies) continue;
            drawChainSegments(chain, 0.78);
          }
        } else if (showIsnad && isnadArcBudget > 0) {
          // Context arcs among the capped LOD narrator set (preview / filtered
          // generation / path without a focused hadith or narrator anchor).
          for (const chain of chainList) {
            if (isnadArcBudget <= 0) break;
            drawChainSegments(chain, 0.48);
          }
        }
      }

      // Phase 16/24 — Book isolation arcs: always map the selected book's
      // hadiths inward onto their linked Quranic ayahs (asbab_nuzul / explains
      // / confirms), evenly sampled so the fan stays clean and readable rather
      // than over-saturating; when linked isolation is enabled also draw the
      // other linked concept/person arcs. Capped for a steady 60 FPS.
      if (!jState && bookActiveNow && bIso && layers.has("hadith")) {
        type BookArc = { hid: string; neighbor: string; edge: GraphEdge };
        const ayahArcs: BookArc[] = [];
        const relatedArcs: BookArc[] = [];
        for (const hid of bIso.hadithIds) {
          if (hid === selId || hid === hovId) continue;
          const hIdx = nodeIndexMap.get(hid);
          if (hIdx === undefined || filterRef.current.visibleMask[hIdx] === 0) {
            continue;
          }
          if (!nMap.get(hid)) continue;
          for (const { neighbor, edge } of adj.get(hid) || []) {
            if (!layers.has(edge.l)) continue;
            const dst = nMap.get(neighbor);
            if (!dst) continue;
            const dstIdx = nodeIndexMap.get(dst.id);
            if (
              dstIdx === undefined ||
              filterRef.current.visibleMask[dstIdx] === 0
            ) {
              continue;
            }
            const isAyahLink =
              dst.type === "ayah" &&
              (edge.kind === "asbab_nuzul" ||
                edge.kind === "explains" ||
                edge.kind === "confirms");
            if (isAyahLink) {
              ayahArcs.push({ hid, neighbor, edge });
            } else if (
              bIso.isolateLinked &&
              bIso.linkedIds.has(neighbor)
            ) {
              relatedArcs.push({ hid, neighbor, edge });
            }
          }
        }
        const ayahBudget = bIso.isolateLinked ? 110 : 48;
        const ayahStride = Math.max(1, Math.ceil(ayahArcs.length / ayahBudget));
        for (let i = 0; i < ayahArcs.length; i += ayahStride) {
          const { hid, neighbor, edge } = ayahArcs[i];
          const hNode = nMap.get(hid);
          const dst = nMap.get(neighbor);
          if (!hNode || !dst) continue;
          drawEdgeArc(hNode, dst, edge, bIso.isolateLinked ? 0.56 : 0.5);
        }
        if (bIso.isolateLinked) {
          const relatedStride = Math.max(1, Math.ceil(relatedArcs.length / 80));
          for (let i = 0; i < relatedArcs.length; i += relatedStride) {
            const { hid, neighbor, edge } = relatedArcs[i];
            const hNode = nMap.get(hid);
            const dst = nMap.get(neighbor);
            if (!hNode || !dst) continue;
            drawEdgeArc(hNode, dst, edge, 0.36);
          }
        }
      }

      // Smart-query Asbab al-Nuzul: emphasize every curved arc from the outer
      // hadith ring inward to its linked Quranic ayah among the highlighted set.
      if (
        !jState &&
        highlightAsbabArcs &&
        layers.has("hadith") &&
        hSetArcs &&
        hSetArcs.size > 0
      ) {
        const style = EDGE_KIND_STYLES.asbab_nuzul;
        for (const n of nodes) {
          if (n.type !== "hadith" || !hSetArcs.has(n.id)) continue;
          for (const { neighbor, edge } of adj.get(n.id) || []) {
            if (edge.kind !== "asbab_nuzul" || !hSetArcs.has(neighbor)) continue;
            const ayahNode = nMap.get(neighbor);
            if (!ayahNode || ayahNode.type !== "ayah") continue;
            const aIdx = nodeIndexMap.get(ayahNode.id);
            if (
              aIdx === undefined ||
              filterRef.current.visibleMask[aIdx] === 0
            ) {
              continue;
            }
            // Warm white halo + gold base arc + rose companion glow.
            addArc(n, ayahNode, "#fff7ed", 0.42, style.arcLift + 0.078);
            addArc(n, ayahNode, style.color, 1.0, style.arcLift + 0.02);
            addArc(
              n,
              ayahNode,
              style.glowColor ?? "#fb7185",
              0.58,
              style.arcLift + 0.055
            );
          }
        }
      }

      // Draw highlighted Connect path arcs brightly
      if (!jState && pSteps && pSteps.length > 1) {
        for (let i = 0; i < pSteps.length - 1; i++) {
          const a = pSteps[i].node;
          const b = pSteps[i + 1].node;
          const edge = pSteps[i + 1].viaEdge;
          if (edge?.kind) {
            const style = EDGE_KIND_STYLES[edge.kind];
            addArc(a, b, "#ffffff", 0.5, style.arcLift + 0.006);
            drawEdgeArc(a, b, edge, 1.0);
          } else {
            const edgeLayer = edge?.l || "narrative";
            addArc(a, b, "#ffffff", 0.92, 0.22);
            addArc(a, b, LAYER_COLORS[edgeLayer], 0.85, 0.22);
          }
        }
      }

      // Subtle secondary arcs from path ayahs to their attached supplementary
      // hadiths (bayan / tatbik). These never replace the Quranic backbone.
      if (!jState && pSteps && layers.has("hadith")) {
        for (const step of pSteps) {
          const attached = step.supplementaryHadiths;
          if (!attached || attached.length === 0) continue;
          const ayahNode = nMap.get(step.node.id) ?? step.node;
          for (const sup of attached) {
            if (
              authFilter !== "all" &&
              sup.node.hadithRef?.authenticity !== authFilter
            ) {
              continue;
            }
            if (
              sup.edge.kind !== "asbab_nuzul" &&
              sup.edge.kind !== "explains" &&
              sup.edge.kind !== "confirms"
            ) {
              continue;
            }
            const hadithNode = nMap.get(sup.node.id) ?? sup.node;
            const hIdx = nodeIndexMap.get(hadithNode.id);
            if (hIdx === undefined || filterRef.current.visibleMask[hIdx] === 0) {
              continue;
            }
            const style = EDGE_KIND_STYLES[sup.edge.kind];
            const isAsbab = sup.edge.kind === "asbab_nuzul";
            addArc(
              ayahNode,
              hadithNode,
              style.color,
              isAsbab ? 0.55 : 0.4,
              style.arcLift + 0.04,
              style.dashed,
              style.dashSize,
              style.gapSize
            );
            if (isAsbab) {
              // Warm gold base arc + rose companion glow for asbab_nuzul.
              addArc(
                ayahNode,
                hadithNode,
                style.glowColor ?? "#fb7185",
                0.24,
                style.arcLift + 0.065
              );
            }
          }
        }
      }

      // ── Phase 25: guided Sîret journey overlays ──────────────────────────
      if (jState) {
        // 1) Smooth glowing chronological arc through all milestone ayahs,
        //    gradient-shifting from Meccan gold to Medinan blue.
        const milestoneNodes: GraphNode[] = [];
        for (const m of jState.milestones) {
          const mn = nMap.get(m.nodeId);
          if (mn) milestoneNodes.push(mn);
        }
        if (milestoneNodes.length >= 2) {
          const curvePoints = milestoneNodes.map((n) => {
            const p = n.pos;
            return new THREE.Vector3(p[0], p[1], p[2]);
          });
          const curve = new THREE.CatmullRomCurve3(
            curvePoints,
            false,
            "centripetal",
            0.5
          );
          const tubularSegments = 240;
          const radialSegments = 5;
          const gold = new THREE.Color(0xf0c15a);
          const warm = new THREE.Color(0xfff0c2);
          const blue = new THREE.Color(0x5bc0f8);
          const tmpColor = new THREE.Color();

          const addJourneyTube = (
            radius: number,
            opacity: number,
            renderOrder: number
          ) => {
            const geo = new THREE.TubeGeometry(
              curve,
              tubularSegments,
              radius,
              radialSegments,
              false
            );
            const posAttr = geo.attributes.position;
            const colorArr = new Float32Array(posAttr.count * 3);
            for (let vi = 0; vi < posAttr.count; vi++) {
              const ring = Math.floor(vi / (radialSegments + 1));
              const t = Math.min(1, Math.max(0, ring / tubularSegments));
              if (t <= 0.3) {
                tmpColor.copy(gold).lerp(warm, (t / 0.3) * 0.45);
              } else {
                const blend = THREE.MathUtils.smoothstep(t, 0.3, 0.5);
                tmpColor.copy(gold).lerp(blue, blend);
              }
              colorArr[vi * 3] = tmpColor.r;
              colorArr[vi * 3 + 1] = tmpColor.g;
              colorArr[vi * 3 + 2] = tmpColor.b;
            }
            geo.setAttribute(
              "color",
              new THREE.BufferAttribute(colorArr, 3)
            );
            const mat = new THREE.MeshBasicMaterial({
              vertexColors: true,
              transparent: true,
              opacity,
              depthWrite: false,
              depthTest: false,
              blending: THREE.AdditiveBlending,
            });
            const mesh = new THREE.Mesh(geo, mat);
            mesh.renderOrder = renderOrder;
            journeyGroup.add(mesh);
          };

          // Soft outer halo, mid bloom and crisp core for a luminous arc.
          // Low-Power Mode draws only the crisp core to save fill-rate.
          if (!lowPower) {
            addJourneyTube(2.2, 0.08, 20);
            addJourneyTube(0.9, 0.17, 21);
          }
          addJourneyTube(0.5, 0.9, 22);
        }

        // 2) Light up only the curved arcs from the active milestone ayah to
        //    its supporting hadiths; everything else stays calm.
        const activeNode = nMap.get(jState.activeNodeId);
        if (activeNode) {
          const activeLinks = adj.get(activeNode.id) || [];
          const addSupportGlowTube = (
            a: GraphNode,
            b: GraphNode,
            arcLift: number,
            colorHex: string,
            kind: GraphEdge["kind"],
            companionColor?: string
          ) => {
            const pa = a.pos;
            const pb = b.pos;
            const va = new THREE.Vector3(pa[0], pa[1], pa[2]);
            const vb = new THREE.Vector3(pb[0], pb[1], pb[2]);
            const mid = new THREE.Vector3()
              .addVectors(va, vb)
              .multiplyScalar(0.5);
            const dist = va.distanceTo(vb);
            mid.y += Math.min(
              68,
              Math.max(16, dist * Math.max(0.26, arcLift))
            );
            const curve = new THREE.QuadraticBezierCurve3(va, mid, vb);
            const addTube = (
              radius: number,
              opacity: number,
              color: string
            ) => {
              const geo = new THREE.TubeGeometry(curve, 48, radius, 4, false);
              const mat = new THREE.MeshBasicMaterial({
                color,
                transparent: true,
                opacity,
                depthWrite: false,
                depthTest: false,
                blending: THREE.AdditiveBlending,
              });
              const mesh = new THREE.Mesh(geo, mat);
              mesh.renderOrder = 18;
              journeyGroup.add(mesh);
            };
            if (!lowPower) {
              addTube(1.6, kind === "confirms" ? 0.05 : 0.13, colorHex);
            }
            addTube(0.52, kind === "confirms" ? 0.3 : 0.88, colorHex);
            if (!lowPower && kind === "asbab_nuzul") {
              addTube(0.95, 0.2, companionColor ?? "#fb7185");
            }
          };

          for (const supId of jState.supportIds) {
            const supNode = nMap.get(supId);
            if (!supNode) continue;
            let bestEdge: GraphEdge | undefined;
            let bestPriority = 99;
            for (const { neighbor, edge } of activeLinks) {
              if (neighbor !== supId) continue;
              if (
                edge.kind !== "asbab_nuzul" &&
                edge.kind !== "explains" &&
                edge.kind !== "confirms"
              ) {
                continue;
              }
              const priority =
                edge.kind === "asbab_nuzul"
                  ? 0
                  : edge.kind === "explains"
                    ? 1
                    : 2;
              if (priority < bestPriority) {
                bestPriority = priority;
                bestEdge = edge;
              }
            }
            if (!bestEdge || !bestEdge.kind) continue;
            const style = EDGE_KIND_STYLES[bestEdge.kind];
            // Warm white halo underneath the provenance-colored arc.
            if (!lowPower) {
              addArc(
                activeNode,
                supNode,
                "#ffffff",
                0.22,
                style.arcLift + 0.07,
                false
              );
            }
            drawEdgeArc(activeNode, supNode, bestEdge, 1.0);
            addSupportGlowTube(
              activeNode,
              supNode,
              style.arcLift,
              style.color,
              bestEdge.kind,
              style.glowColor
            );
          }
        }
      }
    };

    sceneRefs.current = {
      camera,
      controls,
      starGeo,
      edgeGroup,
      currentPositions,
      updateAttributes,
      rebuildEdges,
    };

    updateAttributes();
    rebuildEdges();

    // Pointer interaction (screen-space picking for crisp selection at any distance)
    let pointerDownPos = { x: 0, y: 0 };
    let pointerDownButton = -1;
    // Track active touch pointers so pinch gestures never fire a stray tap
    // selection when the fingers lift.
    const activeTouchIds = new Set<number>();
    let multiTouchGesture = false;
    const primaryHitRadius = isCoarsePointer ? 28 : 18;
    const outerHitRadius = isCoarsePointer ? 18 : 12;
    const projVec = new THREE.Vector3();

    const pickNearestStar = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const w = rect.width;
      const h = rect.height;
      const {
        visibleMask: mask,
        bookActive: pickBookActive,
        bookTargetIds: pickBookTargets,
      } = filterRef.current;

      // Phase 28 — explicit floating labels get an expanded hit preference so
      // clicking a label always resolves to that exact node even when a nearby
      // root/dot sits slightly closer to the cursor.
      let labelHitId: string | null = null;
      let labelHitPriority = -1;
      for (const lbl of labelsRef.current) {
        const labelWidth = Math.max(46, lbl.text.length * 6.6 + 34);
        const labelHeight = 24;
        const left = lbl.x - labelWidth / 2 - 5;
        const right = lbl.x + labelWidth / 2 + 5;
        const top = lbl.y - 14 - labelHeight - 5;
        const bottom = lbl.y - 14 + 5;
        if (px < left || px > right || py < top || py > bottom) continue;
        const priority =
          lbl.emphasis === "selected"
            ? 5
            : lbl.emphasis === "hover"
              ? 4
              : lbl.emphasis === "query" || lbl.emphasis === "path"
                ? 3
                : lbl.emphasis === "journey"
                  ? 2
                  : 1;
        if (priority > labelHitPriority) {
          labelHitPriority = priority;
          labelHitId = lbl.id;
        }
      }
      if (labelHitId) return labelHitId;

      // Phase 24 — two-tier hit testing: inner Quranic nodes always win over
      // the outer hadith/narrator bands so those rings can never steal hover or
      // click hits from ayahs, concepts, persons or stories.
      let bestPrimaryId: string | null = null;
      let bestPrimaryScore = primaryHitRadius * primaryHitRadius;
      let bestOuterId: string | null = null;
      let bestOuterScore = outerHitRadius * outerHitRadius;

      for (let i = 0; i < count; i++) {
        if (mask[i] === 0) continue;
        projVec.set(
          currentPositions[i * 3],
          currentPositions[i * 3 + 1],
          currentPositions[i * 3 + 2]
        );
        projVec.project(camera);
        if (projVec.z < -1 || projVec.z > 1) continue;

        const sx = (projVec.x * 0.5 + 0.5) * w;
        const sy = (-projVec.y * 0.5 + 0.5) * h;
        const dx = sx - px;
        const dy = sy - py;
        const dSq = dx * dx + dy * dy;
        const node = nodes[i];
        const isOuterBand =
          node.type === "hadith" || node.type === "narrator";
        // In book isolation mode the selected book's bright hadiths stay
        // directly selectable; everything else in the outer bands stays
        // strictly lower priority than the inner Quranic constellation.
        const isPrimary =
          !isOuterBand ||
          (pickBookActive && node.type === "hadith" && pickBookTargets.has(node.id));
        // Prefer non-ayah hubs slightly on tight overlap.
        const hubBonus = node.type === "ayah" ? 1.0 : 0.65;
        // In book isolation mode bright targets win over dimmed background stars.
        const bookBonus =
          pickBookActive && !pickBookTargets.has(node.id) ? 6.0 : 1.0;

        if (isPrimary) {
          const weighted = dSq * hubBonus * bookBonus;
          if (weighted < bestPrimaryScore) {
            bestPrimaryScore = weighted;
            bestPrimaryId = node.id;
          }
        } else if (dSq < outerHitRadius * outerHitRadius) {
          const outerPenalty =
            node.type === "narrator" ? 1.15 : 1.0;
          const outerScore =
            dSq * outerPenalty * (pickBookActive && !pickBookTargets.has(node.id) ? 2.0 : 1.0);
          if (outerScore < bestOuterScore) {
            bestOuterScore = outerScore;
            bestOuterId = node.id;
          }
        }
      }
      return bestPrimaryId ?? bestOuterId;
    };

    const forceReleaseControls = (pointerId?: number) => {
      if (!isControlsActive) return;
      const pid = pointerId ?? activePointerId;
      isControlsActive = false;
      activePointerId = null;
      if (pid !== null && pid !== undefined) {
        try {
          if (renderer.domElement.hasPointerCapture(pid)) {
            renderer.domElement.releasePointerCapture(pid);
          }
        } catch {
          // ignore if capture already released
        }
        renderer.domElement.dispatchEvent(
          new PointerEvent("pointerup", {
            pointerId: pid,
            bubbles: false,
            cancelable: true,
          })
        );
      }
    };

    const onContextMenu = (e: MouseEvent) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const onPointerDown = (e: PointerEvent) => {
      activePointerId = e.pointerId;
      pointerDownButton = e.button;
      pointerDownPos = { x: e.clientX, y: e.clientY };
      if (e.pointerType === "touch") {
        activeTouchIds.add(e.pointerId);
        if (activeTouchIds.size > 1) multiTouchGesture = true;
      } else {
        multiTouchGesture = false;
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      // Guard against OrbitControls getting stuck in pan/orbit if pointerup was swallowed
      if (isControlsActive && e.pointerType === "mouse" && e.buttons === 0) {
        forceReleaseControls(e.pointerId);
      }
      if (isControlsActive) {
        renderer.domElement.style.cursor = "grabbing";
        return;
      }
      // Hover picking is mouse-only; touch drags are handled by OrbitControls.
      if (e.pointerType !== "mouse") return;
      // Guided journey mode suppresses star hover/selection so the outer
      // hadith ring stays calm; orbit, zoom and pan remain available.
      if (propsRef.current.journey) {
        renderer.domElement.style.cursor = "grab";
        if (propsRef.current.hoveredId) setHoveredId(null);
        return;
      }
      const hit = pickNearestStar(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hit ? "pointer" : "grab";
      if (hit !== propsRef.current.hoveredId) {
        setHoveredId(hit);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      if (e.pointerType === "touch") {
        activeTouchIds.delete(e.pointerId);
        if (multiTouchGesture) {
          // A pinch / two-finger gesture just ended: never treat it as a tap.
          if (activeTouchIds.size === 0) multiTouchGesture = false;
          pointerDownButton = -1;
          return;
        }
      }
      const wasLeftClick = e.button === 0 && pointerDownButton === 0;
      pointerDownButton = -1;
      if (!wasLeftClick) return; // Never select stars on right-click pan or middle-click
      if (propsRef.current.journey) return;

      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      const tapSlop = e.pointerType === "touch" ? 10 : 5;
      if (dist > tapSlop) return; // Was an orbit drag
      const hit = pickNearestStar(e.clientX, e.clientY);
      if (hit) {
        propsRef.current.onSelectNode(hit);
      }
    };

    const onPointerCancel = (e: PointerEvent) => {
      pointerDownButton = -1;
      if (e.pointerType === "touch") {
        activeTouchIds.delete(e.pointerId);
        if (activeTouchIds.size === 0) multiTouchGesture = false;
      }
    };

    const onWindowBlur = () => {
      pointerDownButton = -1;
      forceReleaseControls();
    };

    const onWindowPointerUp = (e: PointerEvent) => {
      if (isControlsActive && e.target !== renderer.domElement) {
        forceReleaseControls(e.pointerId);
      }
    };

    renderer.domElement.addEventListener("contextmenu", onContextMenu);
    renderer.domElement.addEventListener("pointerdown", onPointerDown);
    renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp);
    renderer.domElement.addEventListener("pointercancel", onPointerCancel);
    window.addEventListener("blur", onWindowBlur);
    window.addEventListener("pointerup", onWindowPointerUp);

    // Resize observer
    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    // Animation loop
    let animId = 0;
    let lastLabelTime = 0;
    let lastFrameStamp = -Infinity;
    const clock = new THREE.Clock();
    // Low-Power Mode targets ~30 FPS and projects labels at ~10 Hz.
    const minFrameMs = lowPower ? 1000 / 30 : 0;
    const labelInterval = lowPower ? 0.1 : 0.05;

    const animate = (frameStamp = performance.now()) => {
      animId = requestAnimationFrame(animate);
      if (lowPower && frameStamp - lastFrameStamp < minFrameMs - 1) return;
      lastFrameStamp = frameStamp;
      const elapsed = clock.getElapsedTime();
      starMat.uniforms.uTime.value = elapsed;

      // Smoothly interpolate per-star alpha so book isolation / focus dimming
      // fades instead of snapping.
      let alphaChanged = false;
      for (let i = 0; i < alphas.length; i++) {
        const diff = targetAlphas[i] - alphas[i];
        if (Math.abs(diff) > 0.002) {
          alphas[i] += diff * 0.16;
          alphaChanged = true;
        } else if (alphas[i] !== targetAlphas[i]) {
          alphas[i] = targetAlphas[i];
          alphaChanged = true;
        }
      }
      if (alphaChanged) {
        starGeo.attributes.aAlpha.needsUpdate = true;
      }

      // Smooth camera fly-to animation
      if (cameraAnimRef.current && cameraAnimRef.current.active) {
        const anim = cameraAnimRef.current;
        anim.progress = Math.min(1, anim.progress + 0.032);
        const ease = 1 - Math.pow(1 - anim.progress, 3);
        camera.position.lerpVectors(anim.startPos, anim.endPos, ease);
        controls.target.lerpVectors(anim.startTarget, anim.endTarget, ease);
        if (anim.progress >= 1) anim.active = false;
      }

      controls.update();
      renderer.render(scene, camera);

      // Update projected HTML labels at ~20Hz (10Hz low-power) to keep DOM light
      if (elapsed - lastLabelTime > labelInterval) {
        lastLabelTime = elapsed;
        const rect = renderer.domElement.getBoundingClientRect();
        const w = rect.width;
        const h = rect.height;
        const {
          selectedNodeId: selId,
          hoveredId: hovId,
          pathSteps: pSteps,
          highlightedNodeIds: hSetLabels,
          showLabels: sLabels,
          locale: loc,
          journey: jStateLabel,
          surahFilter: sFilterLabels,
        } = propsRef.current;
        const { pathNodeIds: pSet } = filterRef.current;

        const nextLabels: FloatingLabel[] = [];
        const usedCoords: { x: number; y: number }[] = [];

        const tryProject = (
          node: GraphNode,
          emphasis: FloatingLabel["emphasis"],
          textOverride?: string
        ) => {
          const idx = nodeIndexMap.get(node.id);
          if (idx === undefined) return;
          projVec.set(
            currentPositions[idx * 3],
            currentPositions[idx * 3 + 1],
            currentPositions[idx * 3 + 2]
          );
          projVec.project(camera);
          if (projVec.z < -1 || projVec.z > 1) return;
          const sx = (projVec.x * 0.5 + 0.5) * w;
          const sy = (-projVec.y * 0.5 + 0.5) * h;
          if (sx < 40 || sx > w - 40 || sy < 60 || sy > h - 50) return;

          if (
            emphasis === "hub" ||
            emphasis === "query" ||
            emphasis === "journey"
          ) {
            const minDistance =
              emphasis === "hub" ? 92 : emphasis === "query" ? 54 : 88;
            for (const u of usedCoords) {
              if (Math.hypot(u.x - sx, u.y - sy) < minDistance) return;
            }
          }
          usedCoords.push({ x: sx, y: sy });
          nextLabels.push({
            id: node.id,
            text:
              textOverride ??
              (loc === "tr" ? node.nameTr : node.nameEn),
            x: sx,
            y: sy,
            color: getNodeColorHex(node),
            emphasis,
          });
        };

        if (jStateLabel) {
          // Journey mode labels every milestone (`1 · İlk Vahiy`, ...) with
          // the active station rendered in the selected emphasis.
          const active = jStateLabel.milestones.find(
            (m) => m.nodeId === jStateLabel.activeNodeId
          );
          const ordered = active
            ? [
                active,
                ...jStateLabel.milestones.filter((m) => m !== active),
              ]
            : jStateLabel.milestones;
          for (const m of ordered) {
            const mn = propsRef.current.nodesById.get(m.nodeId);
            if (!mn) continue;
            tryProject(
              mn,
              m.nodeId === jStateLabel.activeNodeId ? "selected" : "journey",
              `${m.order} · ${loc === "tr" ? m.titleTr : m.titleEn}`
            );
          }
        } else {
          if (selId) {
            const sn = propsRef.current.nodesById.get(selId);
            if (sn) tryProject(sn, "selected");
          }
          if (hovId && hovId !== selId) {
            const hn = propsRef.current.nodesById.get(hovId);
            if (hn) tryProject(hn, "hover");
          }
          if (pSteps) {
            for (const step of pSteps) {
              if (step.node.id !== selId && step.node.id !== hovId) {
                tryProject(step.node, "path");
              }
            }
          }
          if (hSetLabels && hSetLabels.size > 0) {
            let queryLabelCount = 0;
            for (const id of hSetLabels) {
              if (queryLabelCount >= 24) break;
              if (id === selId || id === hovId || pSet.has(id)) continue;
              const n = propsRef.current.nodesById.get(id);
              if (!n) continue;
              const before = nextLabels.length;
              tryProject(n, "query");
              if (nextLabels.length > before) queryLabelCount++;
            }
          }
          if (sFilterLabels !== null) {
            // Focus Surah: label the focused surah node itself instead of
            // unrelated background hubs.
            const surahNode = propsRef.current.nodesById.get(
              `s:${sFilterLabels}`
            );
            if (
              surahNode &&
              surahNode.id !== selId &&
              surahNode.id !== hovId &&
              !nextLabels.some((l) => l.id === surahNode.id)
            ) {
              tryProject(surahNode, "selected");
            }
          } else if (sLabels) {
            let hubCount = 0;
            for (const n of nodes) {
              if (hubCount >= 18) break;
              if (n.id === selId || n.id === hovId || pSet.has(n.id)) continue;
              if (
                (n.type === "person" ||
                  n.type === "concept" ||
                  n.type === "story") &&
                n.deg >= 8
              ) {
                const before = nextLabels.length;
                tryProject(n, "hub");
                if (nextLabels.length > before) hubCount++;
              }
            }
          }
        }
        setLabels(nextLabels);
      }
    };

    animate();

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("blur", onWindowBlur);
      window.removeEventListener("pointerup", onWindowPointerUp);
      controls.removeEventListener("start", onControlsStart);
      controls.removeEventListener("end", onControlsEnd);
      renderer.domElement.removeEventListener("contextmenu", onContextMenu);
      renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove);
      renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerCancel);
      controls.dispose();
      clearGroup(ringGroup);
      clearGroup(edgeGroup);
      clearGroup(journeyGroup);
      bgGeo.dispose();
      bgMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
      // Explicitly release the WebGL context so switching to List / 2D mode
      // never leaves a GPU context behind.
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
      sceneRefs.current = null;
    };
  }, [nodes, lowPower]);

  // Refresh attributes & edges on filter, selection, hover, or path updates
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    refs.updateAttributes();
    refs.rebuildEdges();
  }, [
    visibleMask,
    neighborIds,
    pathNodeIds,
    selectedNodeId,
    highlightedNodeIds,
    highlightAsbabNuzul,
    hoveredId,
    activeLayers,
    pathSteps,
    showIsnadChains,
    chains,
    bookIsolation,
    journey,
    surahFilter,
  ]);

  // Gently frame a highlighted constellation (e.g. smart-query hadith cluster)
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs || !highlightedNodeIds || highlightedNodeIds.size < 2) return;
    const pts: THREE.Vector3[] = [];
    for (const id of highlightedNodeIds) {
      const node = nodesById.get(id);
      if (!node) continue;
      const p = node.pos;
      if (!p) continue;
      pts.push(new THREE.Vector3(p[0], p[1], p[2]));
    }
    if (pts.length === 0) return;
    const box = new THREE.Box3().setFromPoints(pts);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const center = sphere.center;
    const radius = Math.max(sphere.radius, 12);
    const vFov = THREE.MathUtils.degToRad(refs.camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * refs.camera.aspect);
    const fitFov = Math.min(vFov, hFov);
    const fitDist = (radius / Math.sin(fitFov / 2)) * 1.18;
    const dist = THREE.MathUtils.clamp(fitDist, 58, 430);
    const dir = new THREE.Vector3().subVectors(
      refs.camera.position,
      refs.controls.target
    );
    if (dir.lengthSq() < 0.01) dir.set(0, 0.45, 0.9);
    dir.normalize();
    if (dir.y < 0.18) dir.y = 0.18;
    dir.normalize();
    const endPos = center.clone().addScaledVector(dir, dist);
    cameraAnimRef.current = {
      active: true,
      startPos: refs.camera.position.clone(),
      endPos,
      startTarget: refs.controls.target.clone(),
      endTarget: center.clone(),
      progress: 0,
    };
  }, [highlightedNodeIds, nodesById]);

  // Phase 28 — Focus Surah: pulse the matching surah arc briefly, then smoothly
  // frame the camera around the selected surah's ayahs + surah hub.
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    if (surahFilter === null) {
      surahFlashRef.current = { surah: null, until: 0 };
      refs.updateAttributes();
      return;
    }
    surahFlashRef.current = {
      surah: surahFilter,
      until: performance.now() + 2400,
    };
    refs.updateAttributes();
    const timer = window.setTimeout(() => {
      if (surahFlashRef.current.surah === surahFilter) {
        surahFlashRef.current = { surah: null, until: 0 };
        sceneRefs.current?.updateAttributes();
      }
    }, 2450);

    const pts: THREE.Vector3[] = [];
    for (const n of nodes) {
      if (
        (n.type === "ayah" || n.type === "surah") &&
        n.surah === surahFilter
      ) {
        const p = n.pos;
        pts.push(new THREE.Vector3(p[0], p[1], p[2]));
      }
    }
    if (pts.length === 0) return () => window.clearTimeout(timer);
    const box = new THREE.Box3().setFromPoints(pts);
    const sphere = box.getBoundingSphere(new THREE.Sphere());
    const center = sphere.center.clone();
    const radius = Math.max(sphere.radius, 15);
    const vFov = THREE.MathUtils.degToRad(refs.camera.fov);
    const hFov = 2 * Math.atan(Math.tan(vFov / 2) * refs.camera.aspect);
    const fitFov = Math.min(vFov, hFov);
    const fitDist = (radius / Math.sin(fitFov / 2)) * 1.16;
    const dist = THREE.MathUtils.clamp(fitDist, 42, 240);
    const dir = new THREE.Vector3().subVectors(
      refs.camera.position,
      refs.controls.target
    );
    if (dir.lengthSq() < 0.01) dir.set(0, 0.45, 0.9);
    dir.normalize();
    if (dir.y < 0.2) dir.y = 0.2;
    dir.normalize();
    const endPos = center.clone().addScaledVector(dir, dist);
    endPos.y += 4;
    cameraAnimRef.current = {
      active: true,
      startPos: refs.camera.position.clone(),
      endPos,
      startTarget: refs.controls.target.clone(),
      endTarget: center,
      progress: 0,
    };
    return () => window.clearTimeout(timer);
  }, [surahFilter, nodes]);

  // Fly camera to focused node. For ayah/hadith selections, frame the outer
  // hadith ring together with its linked Quranic ayah(s) so the inward
  // asbab_nuzul / explains / confirms arcs are clearly visible.
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs || !selectedNodeId || focusSeq === 0) return;
    const node = nodesById.get(selectedNodeId);
    if (!node) return;
    const p = node.pos;
    const target = new THREE.Vector3(p[0], p[1], p[2]);
    const offsetDir = new THREE.Vector3()
      .subVectors(refs.camera.position, refs.controls.target)
      .normalize();
    if (offsetDir.lengthSq() < 0.01) offsetDir.set(0, 0.45, 0.9).normalize();

    let endTarget = target.clone();
    let endPos: THREE.Vector3;
    let framedArc = false;

    if (node.type === "ayah" || node.type === "hadith") {
      const arcPoints: THREE.Vector3[] = [target.clone()];
      for (const { neighbor, edge } of adjacency.get(node.id) || []) {
        if (
          edge.kind !== "asbab_nuzul" &&
          edge.kind !== "explains" &&
          edge.kind !== "confirms"
        ) {
          continue;
        }
        const linked = nodesById.get(neighbor);
        if (!linked) continue;
        if (
          (node.type === "ayah" && linked.type !== "hadith") ||
          (node.type === "hadith" && linked.type !== "ayah")
        ) {
          continue;
        }
        const lp = linked.pos;
        arcPoints.push(new THREE.Vector3(lp[0], lp[1], lp[2]));
      }
      if (arcPoints.length > 1) {
        const box = new THREE.Box3().setFromPoints(arcPoints);
        const sphere = box.getBoundingSphere(new THREE.Sphere());
        const vFov = THREE.MathUtils.degToRad(refs.camera.fov);
        const hFov = 2 * Math.atan(Math.tan(vFov / 2) * refs.camera.aspect);
        const fitFov = Math.min(vFov, hFov);
        const radius = Math.max(sphere.radius, 20);
        const fitDist = (radius / Math.sin(fitFov / 2)) * 1.1;
        const framedDist = THREE.MathUtils.clamp(fitDist, 44, 460);
        endTarget = sphere.center.clone();
        endPos = endTarget.clone().addScaledVector(offsetDir, framedDist);
        endPos.y += 6;
        framedArc = true;
      }
    }

    if (!framedArc) {
      const zoomDist =
        node.type === "ayah" ? 42 : node.type === "narrator" ? 68 : 76;
      endPos = target.clone().addScaledVector(offsetDir, zoomDist);
      endPos.y += 8;
    }

    cameraAnimRef.current = {
      active: true,
      startPos: refs.camera.position.clone(),
      endPos: endPos!,
      startTarget: refs.controls.target.clone(),
      endTarget,
      progress: 0,
    };
  }, [focusSeq, selectedNodeId, nodesById, adjacency]);

  // Reset camera view
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs || resetSeq === 0) return;
    cameraAnimRef.current = {
      active: true,
      startPos: refs.camera.position.clone(),
      endPos: new THREE.Vector3(0, 140, 300),
      startTarget: refs.controls.target.clone(),
      endTarget: new THREE.Vector3(0, 0, 0),
      progress: 0,
    };
  }, [resetSeq]);

  // Phase 25 — guided journey camera: fly smoothly to the active milestone and
  // frame its supporting hadiths on the outer ring so the lit arcs are visible.
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs || !journey) return;
    const activeNode = nodesById.get(journey.activeNodeId);
    if (!activeNode) return;
    const ap = activeNode.pos;
    const activeTarget = new THREE.Vector3(ap[0], ap[1], ap[2]);
    const pts: THREE.Vector3[] = [activeTarget.clone()];
    for (const sid of journey.supportIds) {
      const sn = nodesById.get(sid);
      if (!sn) continue;
      const sp = sn.pos;
      pts.push(new THREE.Vector3(sp[0], sp[1], sp[2]));
    }

    const dir = new THREE.Vector3().subVectors(
      refs.camera.position,
      refs.controls.target
    );
    if (dir.lengthSq() < 0.01) dir.set(0, 0.45, 0.9);
    dir.normalize();
    if (dir.y < 0.22) dir.y = 0.22;
    dir.normalize();

    let center = activeTarget.clone();
    let dist = 190;
    if (pts.length > 1) {
      const box = new THREE.Box3().setFromPoints(pts);
      const sphere = box.getBoundingSphere(new THREE.Sphere());
      center = sphere.center.clone();
      const radius = Math.max(sphere.radius, 26);
      const vFov = THREE.MathUtils.degToRad(refs.camera.fov);
      const hFov = 2 * Math.atan(Math.tan(vFov / 2) * refs.camera.aspect);
      const fitFov = Math.min(vFov, hFov);
      const fitDist = (radius / Math.sin(fitFov / 2)) * 1.08;
      dist = THREE.MathUtils.clamp(fitDist, 86, 430);
    }

    // The journey player floats on the right; shift the look-at point along
    // the camera's right vector so the active milestone and its lit arcs sit
    // left of the card. Skip the shift on narrow portrait viewports.
    const endTarget = center.clone();
    endTarget.y -= dist * 0.03;
    if (refs.camera.aspect > 1.15) {
      const forward = dir.clone().negate();
      const right = new THREE.Vector3()
        .crossVectors(forward, new THREE.Vector3(0, 1, 0))
        .normalize();
      endTarget.addScaledVector(right, dist * 0.32);
    }
    const endPos = endTarget.clone().addScaledVector(dir, dist);
    endPos.y += 8;

    cameraAnimRef.current = {
      active: true,
      startPos: refs.camera.position.clone(),
      endPos,
      startTarget: refs.controls.target.clone(),
      endTarget,
      progress: 0,
    };
  }, [journey, nodesById]);

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#040711]"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div
        ref={containerRef}
        className="h-full w-full touch-none"
        style={{ touchAction: "none" }}
      />

      {/* Projected 3D Celestial Labels */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden">
        {labels.map((lbl) => (
          <div
            key={lbl.id}
            style={{
              transform: `translate(${lbl.x}px, ${lbl.y - 14}px) translate(-50%, -100%)`,
            }}
            className={`absolute left-0 top-0 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[11px] font-medium tracking-wide backdrop-blur-md transition-opacity ${
              lbl.emphasis === "selected"
                ? "border border-amber-300/60 bg-slate-950/90 text-amber-100 shadow-[0_0_16px_rgba(246,196,83,0.45)]"
                : lbl.emphasis === "path"
                  ? "border border-cyan-300/50 bg-slate-950/85 text-cyan-100 shadow-[0_0_12px_rgba(62,242,200,0.35)]"
                  : lbl.emphasis === "journey"
                    ? "border border-white/20 bg-slate-950/80 text-slate-100 shadow-[0_0_10px_rgba(148,197,255,0.22)]"
                    : lbl.emphasis === "query"
                    ? "border border-emerald-300/70 bg-slate-950/90 text-emerald-100 shadow-[0_0_16px_rgba(52,211,153,0.55)]"
                    : lbl.emphasis === "hover"
                      ? "border border-white/30 bg-slate-950/85 text-white"
                      : "border border-white/10 bg-slate-950/55 text-slate-200/85"
            }`}
          >
            <span
              className="mr-1.5 inline-block h-1.5 w-1.5 rounded-full align-middle"
              style={{ backgroundColor: lbl.color }}
            />
            {lbl.text}
          </div>
        ))}
      </div>
    </div>
  );
}
