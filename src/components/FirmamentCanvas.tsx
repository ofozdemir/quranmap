"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import type {
  GraphEdge,
  GraphNode,
  LayoutMode,
  Locale,
  NodeType,
  PathStep,
  ProvenanceLayer,
  RevelationFilter,
} from "@/types/firmament";
import {
  AYAH_MEDINAN_COLOR,
  LAYER_COLORS,
  NODE_COLORS,
} from "@/lib/i18n";

interface FirmamentCanvasProps {
  nodes: GraphNode[];
  nodesById: Map<string, GraphNode>;
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>;
  layoutMode: LayoutMode;
  locale: Locale;
  visibleTypes: Set<NodeType>;
  activeLayers: Set<ProvenanceLayer>;
  revelationFilter: RevelationFilter;
  surahFilter: number | null;
  selectedNodeId: string | null;
  highlightedNodeIds?: Set<string> | null;
  focusSeq: number;
  resetSeq: number;
  pathSteps: PathStep[] | null;
  showLabels: boolean;
  onSelectNode: (nodeId: string | null) => void;
}

interface FloatingLabel {
  id: string;
  text: string;
  x: number;
  y: number;
  color: string;
  emphasis: "selected" | "hover" | "path" | "hub";
}

const STAR_VERTEX_SHADER = `
  attribute float aSize;
  attribute float aAlpha;
  attribute float aPulse;
  attribute vec3 aColor;
  uniform float uTime;
  uniform float uPixelRatio;
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    vColor = aColor;
    vAlpha = aAlpha;
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    float pulse = aPulse > 0.5 ? (1.0 + 0.22 * sin(uTime * 3.4)) : 1.0;
    float dist = max(18.0, -mvPosition.z);
    gl_PointSize = clamp((aSize * pulse * uPixelRatio * 240.0) / dist, 2.0, 56.0);
    gl_Position = projectionMatrix * mvPosition;
  }
`;

const STAR_FRAGMENT_SHADER = `
  varying vec3 vColor;
  varying float vAlpha;

  void main() {
    if (vAlpha < 0.01) discard;
    vec2 uv = gl_PointCoord - vec2(0.5);
    float d = length(uv) * 2.0;
    if (d > 1.0) discard;

    // Sharp glowing core + soft atmospheric halo
    float core = exp(-d * d * 9.5);
    float halo = exp(-d * 3.1) * 0.55;
    float intensity = core + halo;
    vec3 finalColor = mix(vColor, vec3(1.0, 0.99, 0.95), core * 0.72);
    gl_FragColor = vec4(finalColor, intensity * vAlpha);
  }
`;

function getNodeColorHex(node: GraphNode): string {
  if (node.type === "ayah") {
    return node.rev === "medinan" ? AYAH_MEDINAN_COLOR : NODE_COLORS.ayah;
  }
  return NODE_COLORS[node.type] || "#ffffff";
}

export default function FirmamentCanvas({
  nodes,
  nodesById,
  adjacency,
  layoutMode,
  locale,
  visibleTypes,
  activeLayers,
  revelationFilter,
  surahFilter,
  selectedNodeId,
  highlightedNodeIds = null,
  focusSeq,
  resetSeq,
  pathSteps,
  showLabels,
  onSelectNode,
}: FirmamentCanvasProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [labels, setLabels] = useState<FloatingLabel[]>([]);

  // Refs synced with React state for zero-allocation animation loop
  const propsRef = useRef({
    nodes,
    nodesById,
    adjacency,
    layoutMode,
    locale,
    visibleTypes,
    activeLayers,
    revelationFilter,
    surahFilter,
    selectedNodeId,
    highlightedNodeIds,
    pathSteps,
    showLabels,
    hoveredId,
    onSelectNode,
  });
  propsRef.current = {
    nodes,
    nodesById,
    adjacency,
    layoutMode,
    locale,
    visibleTypes,
    activeLayers,
    revelationFilter,
    surahFilter,
    selectedNodeId,
    highlightedNodeIds,
    pathSteps,
    showLabels,
    hoveredId,
    onSelectNode,
  };

  // Precompute filter mask + neighbor highlight + path sets
  const { visibleMask, neighborIds, pathNodeIds } = useMemo(() => {
    const mask = new Uint8Array(nodes.length);
    const nSet = new Set<string>();
    const pSet = new Set<string>();

    if (pathSteps) {
      for (const s of pathSteps) pSet.add(s.node.id);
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

    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      let ok = visibleTypes.has(n.type);
      if (ok && revelationFilter !== "all" && (n.type === "ayah" || n.type === "surah")) {
        ok = n.rev === revelationFilter;
      }
      if (ok && surahFilter !== null && (n.type === "ayah" || n.type === "surah")) {
        ok = n.surah === surahFilter;
      }
      // Always show nodes on active path, query highlights, or directly connected to selected node
      if (pSet.has(n.id) || nSet.has(n.id) || highlightedNodeIds?.has(n.id)) ok = true;
      mask[i] = ok ? 1 : 0;
    }

    return { visibleMask: mask, neighborIds: nSet, pathNodeIds: pSet };
  }, [nodes, adjacency, visibleTypes, activeLayers, revelationFilter, surahFilter, selectedNodeId, highlightedNodeIds, pathSteps]);

  const filterRef = useRef({ visibleMask, neighborIds, pathNodeIds });
  filterRef.current = { visibleMask, neighborIds, pathNodeIds };

  // Camera fly-to target ref
  const cameraAnimRef = useRef<{
    active: boolean;
    startPos: THREE.Vector3;
    endPos: THREE.Vector3;
    startTarget: THREE.Vector3;
    endTarget: THREE.Vector3;
    progress: number;
  } | null>(null);

  const sceneRefs = useRef<{
    camera: THREE.PerspectiveCamera;
    controls: OrbitControls;
    starGeo: THREE.BufferGeometry;
    edgeGroup: THREE.Group;
    ringGroup: THREE.Group;
    targetPositions: Float32Array;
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

    const scene = new THREE.Scene();
    scene.fog = new THREE.FogExp2(0x040711, 0.0011);

    const camera = new THREE.PerspectiveCamera(52, width / height, 0.5, 2200);
    camera.position.set(0, 125, 255);

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x040711, 1);
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.065;
    controls.rotateSpeed = 0.65;
    controls.zoomSpeed = 0.95;
    controls.panSpeed = 0.85;
    controls.screenSpacePanning = true;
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

    // 1. Ambient deep-space starfield
    const bgCount = 1300;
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
      opacity: 0.42,
      depthWrite: false,
    });
    scene.add(new THREE.Points(bgGeo, bgMat));

    // 2. Cosmic guide rings for Firmament mode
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
    scene.add(ringGroup);

    // 3. Main 6,516+ Star Particle System
    const count = nodes.length;
    const nodeIndexMap = new Map<string, number>();
    for (let i = 0; i < count; i++) nodeIndexMap.set(nodes[i].id, i);
    const currentPositions = new Float32Array(count * 3);
    const targetPositions = new Float32Array(count * 3);
    const colors = new Float32Array(count * 3);
    const sizes = new Float32Array(count);
    const alphas = new Float32Array(count);
    const pulses = new Float32Array(count);

    const tmpColor = new THREE.Color();
    for (let i = 0; i < count; i++) {
      const n = nodes[i];
      const p = n.pos[propsRef.current.layoutMode];
      currentPositions[i * 3] = p[0];
      currentPositions[i * 3 + 1] = p[1];
      currentPositions[i * 3 + 2] = p[2];
      targetPositions[i * 3] = p[0];
      targetPositions[i * 3 + 1] = p[1];
      targetPositions[i * 3 + 2] = p[2];

      tmpColor.set(getNodeColorHex(n));
      colors[i * 3] = tmpColor.r;
      colors[i * 3 + 1] = tmpColor.g;
      colors[i * 3 + 2] = tmpColor.b;
    }

    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute("position", new THREE.BufferAttribute(currentPositions, 3));
    starGeo.setAttribute("aColor", new THREE.BufferAttribute(colors, 3));
    starGeo.setAttribute("aSize", new THREE.BufferAttribute(sizes, 1));
    starGeo.setAttribute("aAlpha", new THREE.BufferAttribute(alphas, 1));
    starGeo.setAttribute("aPulse", new THREE.BufferAttribute(pulses, 1));

    const starMat = new THREE.ShaderMaterial({
      vertexShader: STAR_VERTEX_SHADER,
      fragmentShader: STAR_FRAGMENT_SHADER,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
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

    const updateAttributes = () => {
      const {
        selectedNodeId: selId,
        hoveredId: hovId,
        pathSteps: pSteps,
        highlightedNodeIds: hSet,
      } = propsRef.current;
      const { visibleMask: mask, neighborIds: nSet, pathNodeIds: pSet } = filterRef.current;
      const hasHighlightSet = Boolean(hSet && hSet.size > 0);
      const hasFocus = Boolean(selId || (pSteps && pSteps.length > 0) || hasHighlightSet);

      for (let i = 0; i < count; i++) {
        const n = nodes[i];
        const vis = mask[i] === 1;
        const isSel = n.id === selId;
        const isHov = n.id === hovId;
        const isPath = pSet.has(n.id);
        const isQueryHit = Boolean(hSet && hSet.has(n.id));
        const isNeighbor = nSet.has(n.id);

        let baseSize = 1.9;
        if (n.type === "surah") baseSize = 4.2;
        else if (n.type === "concept" || n.type === "person") baseSize = 5.6 + Math.min(3.5, n.deg * 0.08);
        else if (n.type === "story" || n.type === "place" || n.type === "nation") baseSize = 4.8;
        else if (n.type === "root") baseSize = 4.4;
        else if (n.type === "ayah") baseSize = n.deg > 2 ? 2.8 : 1.7;

        if (isSel || isPath) baseSize *= 1.85;
        else if (isQueryHit) baseSize *= 1.75;
        else if (isHov || isNeighbor) baseSize *= 1.45;

        sizes[i] = baseSize;

        if (!vis) {
          alphas[i] = 0.0;
        } else if (isSel || isPath || isHov || isQueryHit) {
          alphas[i] = 1.0;
        } else if (hasFocus) {
          alphas[i] = isNeighbor ? 0.96 : 0.12;
        } else {
          alphas[i] = n.type === "ayah" ? (n.deg > 2 ? 0.72 : 0.48) : 0.92;
        }

        pulses[i] = isSel || isPath || isQueryHit ? 1.0 : 0.0;
      }

      starGeo.attributes.aSize.needsUpdate = true;
      starGeo.attributes.aAlpha.needsUpdate = true;
      starGeo.attributes.aPulse.needsUpdate = true;
    };

    const rebuildEdges = () => {
      // Dispose old edge geometries/materials
      while (edgeGroup.children.length > 0) {
        const child = edgeGroup.children[0] as THREE.Line;
        edgeGroup.remove(child);
        child.geometry.dispose();
        (child.material as THREE.Material).dispose();
      }

      const {
        selectedNodeId: selId,
        hoveredId: hovId,
        pathSteps: pSteps,
        adjacency: adj,
        activeLayers: layers,
        layoutMode: lMode,
        nodesById: nMap,
      } = propsRef.current;

      const addArc = (
        a: GraphNode,
        b: GraphNode,
        colorHex: string,
        opacity: number,
        arcLift = 0.18
      ) => {
        const pa = a.pos[lMode];
        const pb = b.pos[lMode];
        const va = new THREE.Vector3(pa[0], pa[1], pa[2]);
        const vb = new THREE.Vector3(pb[0], pb[1], pb[2]);
        const mid = new THREE.Vector3().addVectors(va, vb).multiplyScalar(0.5);
        const dist = va.distanceTo(vb);
        mid.y += Math.min(34, dist * arcLift);

        const curve = new THREE.QuadraticBezierCurve3(va, mid, vb);
        const pts = curve.getPoints(24);
        const geo = new THREE.BufferGeometry().setFromPoints(pts);
        const mat = new THREE.LineBasicMaterial({
          color: colorHex,
          transparent: true,
          opacity,
          depthWrite: false,
          blending: THREE.AdditiveBlending,
        });
        edgeGroup.add(new THREE.Line(geo, mat));
      };

      // Draw active node's provenance-colored edges
      const inspectId = selId || hovId;
      if (inspectId) {
        const list = adj.get(inspectId) || [];
        const srcNode = nMap.get(inspectId);
        if (srcNode) {
          const maxArcs = 90;
          let drawn = 0;
          for (const { neighbor, edge } of list) {
            if (!layers.has(edge.l)) continue;
            const dstNode = nMap.get(neighbor);
            if (!dstNode) continue;
            addArc(srcNode, dstNode, LAYER_COLORS[edge.l], selId ? 0.58 : 0.35, 0.16);
            drawn++;
            if (drawn >= maxArcs) break;
          }
        }
      }

      // Draw highlighted Connect path arcs brightly
      if (pSteps && pSteps.length > 1) {
        for (let i = 0; i < pSteps.length - 1; i++) {
          const a = pSteps[i].node;
          const b = pSteps[i + 1].node;
          const edgeLayer = pSteps[i + 1].viaEdge?.l || "narrative";
          addArc(a, b, "#ffffff", 0.92, 0.22);
          addArc(a, b, LAYER_COLORS[edgeLayer], 0.85, 0.22);
        }
      }
    };

    sceneRefs.current = {
      camera,
      controls,
      starGeo,
      edgeGroup,
      ringGroup,
      targetPositions,
      currentPositions,
      updateAttributes,
      rebuildEdges,
    };

    updateAttributes();
    rebuildEdges();

    // Pointer interaction (screen-space picking for crisp selection at any distance)
    let pointerDownPos = { x: 0, y: 0 };
    let pointerDownButton = -1;
    const projVec = new THREE.Vector3();

    const pickNearestStar = (clientX: number, clientY: number): string | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      const px = clientX - rect.left;
      const py = clientY - rect.top;
      const w = rect.width;
      const h = rect.height;
      const { visibleMask: mask } = filterRef.current;

      let bestId: string | null = null;
      let bestDistSq = 18 * 18;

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
        // Prefer non-ayah hubs slightly on tight overlap
        const hubBonus = nodes[i].type === "ayah" ? 1.0 : 0.65;
        if (dSq * hubBonus < bestDistSq) {
          bestDistSq = dSq * hubBonus;
          bestId = nodes[i].id;
        }
      }
      return bestId;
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
      const hit = pickNearestStar(e.clientX, e.clientY);
      renderer.domElement.style.cursor = hit ? "pointer" : "grab";
      if (hit !== propsRef.current.hoveredId) {
        setHoveredId(hit);
      }
    };

    const onPointerUp = (e: PointerEvent) => {
      const wasLeftClick = e.button === 0 && pointerDownButton === 0;
      pointerDownButton = -1;
      if (!wasLeftClick) return; // Never select stars on right-click pan or middle-click

      const dist = Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y);
      if (dist > 5) return; // Was an orbit drag
      const hit = pickNearestStar(e.clientX, e.clientY);
      if (hit) {
        propsRef.current.onSelectNode(hit);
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
    const clock = new THREE.Clock();

    const animate = () => {
      animId = requestAnimationFrame(animate);
      const elapsed = clock.getElapsedTime();
      starMat.uniforms.uTime.value = elapsed;

      // Smoothly interpolate star coordinates when switching layouts
      let posChanged = false;
      for (let i = 0; i < currentPositions.length; i++) {
        const diff = targetPositions[i] - currentPositions[i];
        if (Math.abs(diff) > 0.04) {
          currentPositions[i] += diff * 0.085;
          posChanged = true;
        }
      }
      if (posChanged) {
        starGeo.attributes.position.needsUpdate = true;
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

      // Update projected HTML labels at ~20Hz to keep DOM light
      if (elapsed - lastLabelTime > 0.05) {
        lastLabelTime = elapsed;
        const rect = renderer.domElement.getBoundingClientRect();
        const w = rect.width;
        const h = rect.height;
        const {
          selectedNodeId: selId,
          hoveredId: hovId,
          pathSteps: pSteps,
          showLabels: sLabels,
          locale: loc,
        } = propsRef.current;
        const { pathNodeIds: pSet } = filterRef.current;

        const nextLabels: FloatingLabel[] = [];
        const usedCoords: { x: number; y: number }[] = [];

        const tryProject = (
          node: GraphNode,
          emphasis: FloatingLabel["emphasis"]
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

          if (emphasis === "hub") {
            for (const u of usedCoords) {
              if (Math.hypot(u.x - sx, u.y - sy) < 92) return;
            }
          }
          usedCoords.push({ x: sx, y: sy });
          nextLabels.push({
            id: node.id,
            text: loc === "tr" ? node.nameTr : node.nameEn,
            x: sx,
            y: sy,
            color: getNodeColorHex(node),
            emphasis,
          });
        };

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
        if (sLabels) {
          let hubCount = 0;
          for (const n of nodes) {
            if (hubCount >= 18) break;
            if (n.id === selId || n.id === hovId || pSet.has(n.id)) continue;
            if (
              (n.type === "person" || n.type === "concept" || n.type === "story") &&
              n.deg >= 8
            ) {
              const before = nextLabels.length;
              tryProject(n, "hub");
              if (nextLabels.length > before) hubCount++;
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
      controls.dispose();
      bgGeo.dispose();
      bgMat.dispose();
      starGeo.dispose();
      starMat.dispose();
      renderer.dispose();
      sceneRefs.current = null;
    };
  }, [nodes]);

  // Update target 3D coordinates & guide ring visibility when layoutMode changes
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    for (let i = 0; i < nodes.length; i++) {
      const p = nodes[i].pos[layoutMode];
      refs.targetPositions[i * 3] = p[0];
      refs.targetPositions[i * 3 + 1] = p[1];
      refs.targetPositions[i * 3 + 2] = p[2];
    }
    refs.ringGroup.visible = layoutMode === "firmament";
    refs.rebuildEdges();
  }, [layoutMode, nodes]);

  // Refresh attributes & edges on filter, selection, hover, or path updates
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs) return;
    refs.updateAttributes();
    refs.rebuildEdges();
  }, [visibleMask, neighborIds, pathNodeIds, selectedNodeId, highlightedNodeIds, hoveredId, activeLayers, pathSteps]);

  // Fly camera to focused node
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs || !selectedNodeId || focusSeq === 0) return;
    const node = nodesById.get(selectedNodeId);
    if (!node) return;
    const p = node.pos[layoutMode];
    const target = new THREE.Vector3(p[0], p[1], p[2]);
    const offsetDir = new THREE.Vector3()
      .subVectors(refs.camera.position, refs.controls.target)
      .normalize();
    if (offsetDir.lengthSq() < 0.01) offsetDir.set(0, 0.45, 0.9).normalize();

    const zoomDist = node.type === "ayah" ? 42 : 76;
    const endPos = target.clone().addScaledVector(offsetDir, zoomDist);
    endPos.y += 8;

    cameraAnimRef.current = {
      active: true,
      startPos: refs.camera.position.clone(),
      endPos,
      startTarget: refs.controls.target.clone(),
      endTarget: target,
      progress: 0,
    };
  }, [focusSeq, selectedNodeId, nodesById, layoutMode]);

  // Reset camera view
  useEffect(() => {
    const refs = sceneRefs.current;
    if (!refs || resetSeq === 0) return;
    cameraAnimRef.current = {
      active: true,
      startPos: refs.camera.position.clone(),
      endPos: new THREE.Vector3(0, 125, 255),
      startTarget: refs.controls.target.clone(),
      endTarget: new THREE.Vector3(0, 0, 0),
      progress: 0,
    };
  }, [resetSeq]);

  return (
    <div
      className="relative h-full w-full overflow-hidden bg-[#040711]"
      onContextMenu={(e) => e.preventDefault()}
    >
      <div ref={containerRef} className="h-full w-full" />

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
