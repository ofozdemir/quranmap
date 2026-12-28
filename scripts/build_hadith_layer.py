#!/usr/bin/env python3
"""
Build and validate the Phase 9 Sahih al-Bukhari provenance layer.

Inputs (source of truth):
  scripts/hadith/manifest.json
  scripts/hadith/bukhari-seed.json
  public/data/firmament-graph.json   (only read for targets and positions)

Outputs:
  public/data/hadith/bukhari-meta.json
  public/data/hadith/bukhari-texts.json
  public/data/hadith/bukhari-search.json

Usage:
  python scripts/build_hadith_layer.py
  python scripts/build_hadith_layer.py --check
"""
from __future__ import annotations

import json
import math
import re
import sys
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEED_PATH = ROOT / "scripts" / "hadith" / "bukhari-seed.json"
MANIFEST_PATH = ROOT / "scripts" / "hadith" / "manifest.json"
BASE_GRAPH_PATH = ROOT / "public" / "data" / "firmament-graph.json"
OUT_DIR = ROOT / "public" / "data" / "hadith"
META_PATH = OUT_DIR / "bukhari-meta.json"
TEXTS_PATH = OUT_DIR / "bukhari-texts.json"
SEARCH_PATH = OUT_DIR / "bukhari-search.json"

LAYOUTS = ("firmament", "spiral", "sphere")
GENERATIONS = {"sahabe", "tabiin", "etbaut-tabiin", "other"}
AUTHENTICITIES = {"sahih", "muallak"}
AYAH_LINK_KINDS = {"asbab_nuzul", "explains", "confirms"}
RELATED_TYPES = {"concept", "root", "person", "place", "story"}
GOLDEN_ANGLE = math.pi * (3.0 - math.sqrt(5.0))

TR_LOWER = str.maketrans(
    {"â": "a", "ä": "a", "î": "i", "ï": "i", "ı": "i", "û": "u", "ü": "u", "ô": "o", "ö": "o", "ğ": "g", "ş": "s", "ç": "c"}
)
AR_DIACRITICS = re.compile(r"[\u064B-\u065F\u0670\u06D6-\u06ED\u0640]")
APOSTROPHES = re.compile(r"['’`‘ʿʾ]")
ARABIC_PROBE = re.compile(r"[\u0600-\u06FF]")
FORBIDDEN_TR_MARKERS = [
    "Fethu'l-Bari Açıklaması",
    "Fethu’l-Bari Açıklaması",
    "Fethu'l-Bari açıklaması",
    "Diğer tahric",
    "Hadisin geçtiği diğer yerler",
    "Tekrar:",
]


class ValidationError(Exception):
    pass


def normalize_text(value: str) -> str:
    """Mirror src/lib/graphUtils.ts normalizeText so build-time and runtime search agree."""
    # Turkish İ lowercases to "i" + combining dot above; drop it so "İmam" == "Imam".
    s = value.lower().replace("\u0307", "").translate(TR_LOWER)
    s = APOSTROPHES.sub("", s)
    s = AR_DIACRITICS.sub("", s)
    s = re.sub(r"[أإآٱ]", "ا", s)
    return re.sub(r"\s+", " ", s).strip()


def strip_arabic(value: str) -> str:
    return AR_DIACRITICS.sub("", value)


def load_json(path: Path):
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def validate(seed: dict, manifest: dict, base: dict, errors: list[str]) -> dict:
    def err(msg: str) -> None:
        errors.append(msg)

    def require(cond: bool, msg: str) -> None:
        if not cond:
            err(msg)

    # ── Manifest pinning ───────────────────────────────────────────────────
    source = manifest.get("source", {})
    commit = source.get("commit", "")
    require(bool(re.fullmatch(r"[0-9a-f]{40}", commit)), "manifest.source.commit must be a 40-character git SHA")
    require("unlicense" in str(source.get("license", "")).lower(), "manifest.source.license must pin the Unlicense")
    for edition in ("arabic", "turkish", "english"):
        entry = manifest.get("editions", {}).get(edition, {})
        require(entry.get("id") == f"{ {'arabic': 'ara', 'turkish': 'tur', 'english': 'eng'}[edition] }-bukhari", f"manifest.editions.{edition}.id is incorrect")
        require(commit in str(entry.get("url", "")), f"manifest.editions.{edition}.url must be pinned to source.commit")
    require(bool(manifest.get("numbering", {}).get("scheme")), "manifest.numbering.scheme is required")
    require(seed.get("source", {}).get("sourceCommit") == commit, "seed.source.sourceCommit must equal manifest.source.commit")
    require(manifest.get("outputs", {}).get("meta") == "public/data/hadith/bukhari-meta.json", "manifest.outputs.meta mismatch")
    require(manifest.get("outputs", {}).get("texts") == "public/data/hadith/bukhari-texts.json", "manifest.outputs.texts mismatch")
    require(manifest.get("outputs", {}).get("search") == "public/data/hadith/bukhari-search.json", "manifest.outputs.search mismatch")

    base_nodes = {n["id"]: n for n in base["nodes"]}
    base_edges = base["edges"]

    # ── Narrators ──────────────────────────────────────────────────────────
    narrators = seed.get("narrators", [])
    narrator_by_id: dict[str, dict] = {}
    for n in narrators:
        nid = n.get("id", "?")
        require(bool(re.fullmatch(r"n:[a-z0-9_]+", nid)), f"narrator id must match n:[a-z0-9_]+: {nid}")
        require(nid not in narrator_by_id, f"duplicate narrator id: {nid}")
        require(nid not in base_nodes, f"narrator id collides with base graph: {nid}")
        for field in ("nameTr", "nameEn", "nameAr", "reliability", "reliabilityTr", "bioTr", "bioEn"):
            require(bool(str(n.get(field, "")).strip()), f"narrator {nid}: missing {field}")
        require(n.get("generation") in GENERATIONS, f"narrator {nid}: invalid generation {n.get('generation')!r}")
        forms = n.get("isnadMatchForms", [])
        require(isinstance(forms, list), f"narrator {nid}: isnadMatchForms must be an array")
        for form in forms:
            require(bool(strip_arabic(str(form)).strip()), f"narrator {nid}: empty isnad match form")
        narrator_by_id[nid] = n
    require(len(narrators) >= 10, "expected a meaningful narrator set")

    # ── Hadiths ────────────────────────────────────────────────────────────
    hadiths = seed.get("hadiths", [])
    require(10 <= len(hadiths) <= 15, f"seed must contain 10-15 hadiths, found {len(hadiths)}")
    hadith_by_id: dict[str, dict] = {}
    seen_numbers: set[int] = set()
    books_seen: set[int] = set()
    auth_seen: set[str] = set()
    link_kinds_seen: set[str] = set()
    node_edges: list[dict] = []
    chains_out: list[dict] = []
    chain_ids: set[str] = set()
    transmitted_adj: dict[str, set[str]] = defaultdict(set)
    used_narrators: set[str] = set()
    raw_hadith_links: dict[str, list[str]] = {}

    edge_dedupe: set[tuple[str, str, str]] = set()

    def add_edge(s: str, t: str, kind: str, tr: str, en: str, w: float = 1.0) -> None:
        key = (s, t, kind)
        # Shared isnad segments (e.g. Musaddad -> al-Bukhari) are emitted once.
        if key in edge_dedupe:
            return
        edge_dedupe.add(key)
        node_edges.append({"s": s, "t": t, "l": "hadith", "kind": kind, "tr": tr, "en": en, "w": round(float(w), 3)})

    for h in hadiths:
        hid = h.get("id", "?")
        require(bool(re.fullmatch(r"h:bukhari:\d+", hid)), f"hadith id must match h:bukhari:<n>: {hid}")
        require(hid not in hadith_by_id, f"duplicate hadith id: {hid}")
        require(hid not in base_nodes, f"hadith id collides with base graph: {hid}")
        num = h.get("hadithNo")
        require(isinstance(num, int) and 1 <= num <= 7563, f"hadith {hid}: hadithNo must be an integer in 1-7563")
        if isinstance(num, int):
            require(hid == f"h:bukhari:{num}", f"hadith {hid}: id must equal h:bukhari:{num}")
            require(num not in seen_numbers, f"duplicate Bukhari number: {num}")
            seen_numbers.add(num)
        require(isinstance(h.get("bookNo"), int) and 1 <= h["bookNo"] <= 97, f"hadith {hid}: bookNo must be 1-97")
        require(isinstance(h.get("inBookNo"), int) and h["inBookNo"] >= 1, f"hadith {hid}: inBookNo must be a positive integer")
        require(bool(str(h.get("bookNameTr", "")).strip()) and bool(str(h.get("bookNameEn", "")).strip()), f"hadith {hid}: book names required")
        require(h.get("authenticity") in AUTHENTICITIES, f"hadith {hid}: invalid authenticity")
        if h.get("bookNo") is not None:
            books_seen.add(h["bookNo"])
        if h.get("authenticity") in AUTHENTICITIES:
            auth_seen.add(h["authenticity"])

        ar = str(h.get("arabicText", "")).strip()
        tr = str(h.get("turkishText", "")).strip()
        en = str(h.get("englishText", "")).strip()
        require(len(ar) >= 80 and bool(ARABIC_PROBE.search(ar)), f"hadith {hid}: Arabic text is missing or too short")
        require(len(tr) >= 40, f"hadith {hid}: Turkish text is missing or too short")
        require(len(en) >= 40, f"hadith {hid}: English text is missing or too short")
        for marker in FORBIDDEN_TR_MARKERS:
            require(marker not in tr, f"hadith {hid}: Turkish text still contains commentary/footnote marker {marker!r}")
        require(bool(str(h.get("summaryTr", "")).strip()) and bool(str(h.get("summaryEn", "")).strip()), f"hadith {hid}: summaries required")
        require(isinstance(h.get("aliases"), list) and len(h["aliases"]) >= 2, f"hadith {hid}: aliases required")
        require(isinstance(h.get("topics"), list) and len(h["topics"]) >= 2, f"hadith {hid}: topics required for search")
        require(isinstance(h.get("sourceEdits"), list) and bool(h["sourceEdits"]), f"hadith {hid}: document sourceEdits")
        aliases_norm = {normalize_text(a) for a in h.get("aliases", [])}
        require(normalize_text(f"bukhari {num}") in aliases_norm, f"hadith {hid}: alias 'Bukhari {num}' is required")
        require(normalize_text(f"buhari {num}") in aliases_norm, f"hadith {hid}: alias 'Buhari {num}' is required")

        # ── Links (asbab_nuzul / explains / confirms) ──────────────────────
        links = h.get("links", [])
        require(isinstance(links, list) and len(links) >= 1, f"hadith {hid}: at least one asbab_nuzul/explains/confirms link is required")
        link_targets: set[str] = set()
        raw_hadith_links[hid] = []
        for link in links:
            kind = link.get("kind")
            target = link.get("target", "")
            require(kind in AYAH_LINK_KINDS, f"hadith {hid}: invalid link kind {kind!r}")
            if kind in AYAH_LINK_KINDS:
                link_kinds_seen.add(kind)
            require(target in base_nodes, f"hadith {hid}: dangling link target {target}")
            if target in base_nodes:
                require(base_nodes[target]["type"] == "ayah", f"hadith {hid}: {kind} must target an ayah, got {base_nodes[target]['type']} ({target})")
                require(target not in link_targets, f"hadith {hid}: duplicate link target {target}")
                link_targets.add(target)
                raw_hadith_links[hid].append(target)
            require(bool(str(link.get("noteTr", "")).strip()) and bool(str(link.get("noteEn", "")).strip()), f"hadith {hid}: every {kind} link needs a note in both languages ({target})")
            kind_weight = {"asbab_nuzul": 1.08, "explains": 1.05, "confirms": 1.0}.get(kind, 1.0)
            add_edge(hid, target, kind, link.get("noteTr", ""), link.get("noteEn", ""), link.get("w", kind_weight))

        # ── Related ontology nodes ─────────────────────────────────────────
        related = h.get("related", [])
        rel_targets: set[str] = set()
        require(isinstance(related, list) and len(related) >= 1, f"hadith {hid}: at least one related_concept link is required")
        for rel in related:
            target = rel.get("target", "")
            require(target in base_nodes, f"hadith {hid}: dangling related target {target}")
            if target in base_nodes:
                require(base_nodes[target]["type"] in RELATED_TYPES, f"hadith {hid}: related_concept target has invalid type {base_nodes[target]['type']} ({target})")
                require(target not in rel_targets, f"hadith {hid}: duplicate related target {target}")
                require(target not in link_targets, f"hadith {hid}: target {target} cannot be both an ayah link and a related concept")
                rel_targets.add(target)
            require(bool(str(rel.get("noteTr", "")).strip()) and bool(str(rel.get("noteEn", "")).strip()), f"hadith {hid}: every related_concept link needs a note in both languages ({target})")
            add_edge(hid, target, "related_concept", rel.get("noteTr", ""), rel.get("noteEn", ""), 1.0)

        # ── Chains ─────────────────────────────────────────────────────────
        chains = h.get("chains", [])
        require(isinstance(chains, list) and len(chains) >= 1, f"hadith {hid}: at least one isnad chain is required")
        local_chain_ids: list[str] = []
        for ch in chains:
            cid = ch.get("id", "?")
            require(cid == f"isnad:bukhari:{num}", f"hadith {hid}: chain id must be isnad:bukhari:{num}, got {cid}")
            require(cid not in chain_ids, f"duplicate chain id: {cid}")
            chain_ids.add(cid)
            local_chain_ids.append(cid)
            ids = ch.get("narratorIds", [])
            require(isinstance(ids, list) and len(ids) >= 2, f"chain {cid}: narratorIds must contain at least two narrators")
            require(all(isinstance(x, str) for x in ids), f"chain {cid}: narratorIds must be strings")
            if not isinstance(ids, list) or len(ids) < 2:
                continue
            for nid in ids:
                require(nid in narrator_by_id, f"chain {cid}: dangling narrator id {nid}")
                if nid in narrator_by_id:
                    used_narrators.add(nid)
            require(len(set(ids)) == len(ids), f"chain {cid}: narratorIds contains duplicates (cycle/self-repeat)")
            require(ids[-1] == "n:bukhari", f"chain {cid}: chain must end with Imam al-Bukhari (n:bukhari)")
            complete = ch.get("complete")
            require(isinstance(complete, bool), f"chain {cid}: complete must be an explicit boolean")
            gap_after = ch.get("gapAfterNarratorId")
            if complete is True:
                require(gap_after is None, f"chain {cid}: complete chain must not define gapAfterNarratorId")
            elif complete is False:
                require(gap_after in ids, f"chain {cid}: muʿallaq chain must name gapAfterNarratorId among its narrators")
                if gap_after in ids:
                    gi = ids.index(gap_after)
                    require(0 <= gi < len(ids) - 1, f"chain {cid}: gapAfterNarratorId cannot be the final narrator")
                require(bool(str(ch.get("noteTr", "")).strip()) and bool(str(ch.get("noteEn", "")).strip()), f"chain {cid}: muʿallaq chain must explain the gap in both languages")

            # Ordered isnad match: Arabic text lists the latest transmitter first.
            evidence_ids = [x for x in ids if x != "n:bukhari"]
            cleaned_ar = strip_arabic(ar)
            cursor = -1
            for nid in reversed(evidence_ids):
                narr = narrator_by_id.get(nid)
                if not narr:
                    continue
                forms = [strip_arabic(str(f)) for f in narr.get("isnadMatchForms", []) if strip_arabic(str(f))]
                require(bool(forms), f"chain {cid}: narrator {nid} has no Arabic isnad match form")
                best = None
                for form in forms:
                    pos = cleaned_ar.find(form, cursor + 1)
                    if pos >= 0 and (best is None or pos < best):
                        best = pos
                require(best is not None, f"chain {cid}: Arabic text does not contain narrator {nid} ({narr.get('nameAr')}) in the expected isnad order")
                if best is not None:
                    cursor = best

            gap_idx = ids.index(gap_after) if gap_after in ids else -1
            for i in range(len(ids) - 1):
                if complete is False and i == gap_idx:
                    # Explicit muʿallaq gap: never draw a transmission edge across it.
                    continue
                s, t = ids[i], ids[i + 1]
                transmitted_adj[s].add(t)
                add_edge(s, t, "transmitted_to", "İsnad zincirinde rivayet aktarır", "Transmits the narration along the isnad chain", 1.15)
            last = ids[-1]
            transmitted_adj[last].add(hid)
            add_edge(last, hid, "transmitted_to", "Hadisi Sahih al-Bukhârî’de rivayet eder", "Records the narration in Sahih al-Bukhari", 1.15)

            chains_out.append({
                "id": cid,
                "hadithId": hid,
                "narratorIds": ids,
                "complete": complete,
                **({"gapAfterNarratorId": gap_after} if complete is False else {}),
                **({"noteTr": ch.get("noteTr", ""), "noteEn": ch.get("noteEn", "")} if complete is False else {}),
                **({"noteTr": ch["noteTr"], "noteEn": ch["noteEn"]} if complete is True and ch.get("noteTr") else {}),
            })

        hadith_by_id[hid] = h

    require({2, 8, 65}.issubset(books_seen), f"seed must cover Books 2, 8 and 65; found books {sorted(books_seen)}")
    require("sahih" in auth_seen, "seed must contain at least one sahih narration")
    require("muallak" in auth_seen, "seed must contain at least one muʿallaq narration with complete: false")
    require("asbab_nuzul" in link_kinds_seen, "seed must contain at least one asbab_nuzul link (occasion of revelation)")

    unused = sorted(set(narrator_by_id) - used_narrators)
    require(not unused, f"unused narrator nodes: {unused}")

    # ── Directed transmitted_to graph must be acyclic ──────────────────────
    state: dict[str, int] = {}

    def visit(node: str, stack: list[str]) -> None:
        state[node] = 1
        for nxt in transmitted_adj.get(node, ()):
            if state.get(nxt, 0) == 1:
                err(f"cycle in transmitted_to graph: {' -> '.join(stack + [node, nxt])}")
            elif state.get(nxt, 0) == 0:
                visit(nxt, stack + [node])
        state[node] = 2

    for node in list(transmitted_adj):
        if state.get(node, 0) == 0:
            visit(node, [])

    # ── No edge collisions within the new layer ────────────────────────────
    edge_keys: set[tuple[str, str, str]] = set()
    for e in node_edges:
        key = (e["s"], e["t"], e["kind"])
        require(key not in edge_keys, f"duplicate hadith-layer edge: {key}")
        edge_keys.add(key)
    for e in base_edges:
        if e.get("s") in hadith_by_id or e.get("t") in hadith_by_id:
            err(f"base graph unexpectedly references hadith id: {e.get('s')} -> {e.get('t')}")
    require(not errors, "validation aborted before emitting outputs") if errors else None

    return {
        "base_nodes": base_nodes,
        "narrator_by_id": narrator_by_id,
        "hadith_by_id": hadith_by_id,
        "node_edges": node_edges,
        "chains": chains_out,
        "raw_hadith_links": raw_hadith_links,
    }


def _normalize(vec: tuple[float, float, float]) -> tuple[float, float, float]:
    x, y, z = vec
    length = math.sqrt(x * x + y * y + z * z)
    if length < 1e-6:
        return (0.0, 1.0, 0.0)
    return (x / length, y / length, z / length)


def _cross(a: tuple[float, float, float], b: tuple[float, float, float]) -> tuple[float, float, float]:
    return (
        a[1] * b[2] - a[2] * b[1],
        a[2] * b[0] - a[0] * b[2],
        a[0] * b[1] - a[1] * b[0],
    )


def compute_positions(seed: dict, ctx: dict) -> dict[str, dict]:
    """Deterministic extra positions for hadith + narrator nodes in all three layouts."""
    base_nodes = ctx["base_nodes"]
    hadiths = seed["hadiths"]
    narrator_ids = [n["id"] for n in seed["narrators"]]
    links = ctx["raw_hadith_links"]
    positions: dict[str, dict] = {hid: {} for hid in ctx["hadith_by_id"]}
    positions.update({nid: {} for nid in narrator_ids})

    for layout in LAYOUTS:
        anchors: dict[str, tuple[float, float, float]] = {}
        for hi, h in enumerate(hadiths):
            hid = h["id"]
            targets = links.get(hid) or [r["target"] for r in h["related"]]
            pts = [base_nodes[t]["pos"][layout] for t in targets if t in base_nodes]
            ax = sum(p[0] for p in pts) / len(pts)
            ay = sum(p[1] for p in pts) / len(pts)
            az = sum(p[2] for p in pts) / len(pts)
            anchors[hid] = (ax, ay, az)
            direction = _normalize((ax, ay if abs(ay) > 4 else 0.0, az))
            up = (0.0, 1.0, 0.0)
            tangent = _normalize(_cross(direction, up))
            bitangent = _normalize(_cross(direction, tangent))
            angle = hi * GOLDEN_ANGLE + 0.65
            radius = 13.0 + (hi % 4) * 3.0
            lift = 9.0 + (hi % 3) * 3.0
            px = ax + direction[0] * lift + (tangent[0] * math.cos(angle) + bitangent[0] * math.sin(angle)) * radius
            py = ay + direction[1] * lift + (tangent[1] * math.cos(angle) + bitangent[1] * math.sin(angle)) * radius + 3.5
            pz = az + direction[2] * lift + (tangent[2] * math.cos(angle) + bitangent[2] * math.sin(angle)) * radius
            positions[hid][layout] = [round(px, 2), round(py, 2), round(pz, 2)]

        # Narrator anchors: centroid of the hadiths in whose chains they appear.
        narrator_hadiths: dict[str, list[str]] = defaultdict(list)
        for h in hadiths:
            for ch in h["chains"]:
                for nid in ch["narratorIds"]:
                    narrator_hadiths[nid].append(h["id"])
        for ni, nid in enumerate(narrator_ids):
            hids = narrator_hadiths.get(nid, [])
            if hids:
                pts = [positions[hid][layout] for hid in hids]
                cx = sum(p[0] for p in pts) / len(pts)
                cy = sum(p[1] for p in pts) / len(pts)
                cz = sum(p[2] for p in pts) / len(pts)
            else:
                cx, cy, cz = 0.0, 0.0, 0.0
            direction = _normalize((cx, cy, cz))
            up = (0.0, 1.0, 0.0)
            tangent = _normalize(_cross(direction, up))
            bitangent = _normalize(_cross(direction, tangent))
            angle = ni * GOLDEN_ANGLE + 0.25
            ring = 19.0 + (ni % 5) * 4.0
            # Spread narrators on a slightly tilted ring around their hadith cluster.
            px = cx + tangent[0] * math.cos(angle) * ring + bitangent[0] * math.sin(angle) * ring * 0.72 + direction[0] * 5.0
            py = cy + tangent[1] * math.cos(angle) * ring + bitangent[1] * math.sin(angle) * ring * 0.72 + direction[1] * 5.0 + ((ni % 3) - 1) * 4.0
            pz = cz + tangent[2] * math.cos(angle) * ring + bitangent[2] * math.sin(angle) * ring * 0.72 + direction[2] * 5.0
            positions[nid][layout] = [round(px, 2), round(py, 2), round(pz, 2)]

        # Structural sanity checks on the generated coordinates.
        new_ids = list(ctx["hadith_by_id"]) + narrator_ids
        seen: list[tuple[str, tuple[float, float, float]]] = []
        for nid in new_ids:
            p = positions[nid][layout]
            if not all(isinstance(v, (int, float)) and math.isfinite(v) for v in p):
                raise ValidationError(f"non-finite position for {nid} in layout {layout}")
            if max(abs(v) for v in p) > 320:
                raise ValidationError(f"position out of bounds for {nid} in layout {layout}: {p}")
            for other_id, other in seen:
                if math.dist(p, other) < 2.5:
                    raise ValidationError(f"overlapping generated positions for {nid} and {other_id} in {layout}")
            seen.append((nid, tuple(p)))
    return positions


def build(seed: dict, manifest: dict, base: dict, ctx: dict) -> tuple[dict, dict, dict]:
    # ── Aggregate degree and position data ─────────────────────────────────
    deg: dict[str, int] = defaultdict(int)
    for e in ctx["node_edges"]:
        deg[e["s"]] += 1
        deg[e["t"]] += 1
    positions = compute_positions(seed, ctx)

    nodes_out: list[dict] = []
    for h in seed["hadiths"]:
        hid = h["id"]
        num = h["hadithNo"]
        ref = f"Sahih al-Bukhari {num}"
        aliases = list(dict.fromkeys([
            f"Bukhari {num}", f"Buhari {num}", f"Buhârî {num}", ref,
            *h.get("aliases", []),
        ]))
        nodes_out.append({
            "id": hid,
            "type": "hadith",
            "nameTr": f"Buhârî {num}",
            "nameEn": ref,
            "nameAr": f"صحيح البخاري {num}",
            "descTr": h["summaryTr"],
            "descEn": h["summaryEn"],
            "aliases": aliases,
            "deg": deg[hid],
            "pos": positions[hid],
            "hadithRef": {
                "reference": ref,
                "bookNo": h["bookNo"],
                "bookNameTr": h["bookNameTr"],
                "bookNameEn": h["bookNameEn"],
                "hadithNo": num,
                "inBookNo": h["inBookNo"],
                "authenticity": h["authenticity"],
                "chainIds": [c["id"] for c in h["chains"]],
                "summaryTr": h["summaryTr"],
                "summaryEn": h["summaryEn"],
            },
        })

    for n in seed["narrators"]:
        nid = n["id"]
        nodes_out.append({
            "id": nid,
            "type": "narrator",
            "nameTr": n["nameTr"],
            "nameEn": n["nameEn"],
            "nameAr": n["nameAr"],
            "descTr": n["bioTr"],
            "descEn": n["bioEn"],
            "aliases": n.get("aliases", []),
            "deg": deg[nid],
            "pos": positions[nid],
            "narratorRef": {
                "generation": n["generation"],
                "reliability": n["reliability"],
                "reliabilityTr": n["reliabilityTr"],
                **({"deathAh": n["deathAh"]} if n.get("deathAh") else {}),
            },
            "isnadMatchForms": n.get("isnadMatchForms", []),
        })

    meta_out = {
        "meta": {
            "seedCount": len(seed["hadiths"]),
            "narratorCount": len(seed["narrators"]),
            "edgeCount": len(ctx["node_edges"]),
            "sourceName": "Sahih al-Bukhari — Fawaz Ahmed Hadith API (Unlicense)",
            "sourceCommit": manifest["source"]["commit"],
        },
        "nodes": nodes_out,
        "edges": ctx["node_edges"],
        "chains": ctx["chains"],
    }

    texts_out = {
        "meta": {
            "seedCount": len(seed["hadiths"]),
            "narratorCount": len(seed["narrators"]),
            "sourceName": "Sahih al-Bukhari — Fawaz Ahmed Hadith API (Unlicense)",
        },
        "texts": {
            h["id"]: {
                "id": h["id"],
                "arabicText": h["arabicText"],
                "turkishText": h["turkishText"],
                "englishText": h["englishText"],
                "translationTr": "Türkçe tercüme (editoryal düzenleme)",
                "translationEn": "Dr. Muhammad Muhsin Khan",
            }
            for h in seed["hadiths"]
        },
        "narrators": {
            n["id"]: {
                "id": n["id"],
                "bioTr": n["bioTr"],
                "bioEn": n["bioEn"],
                **({"deathAh": n["deathAh"]} if n.get("deathAh") else {}),
            }
            for n in seed["narrators"]
        },
    }

    entries = []
    alias_map: dict[str, str] = {}
    for h in seed["hadiths"]:
        hid = h["id"]
        num = h["hadithNo"]
        name_tr = f"Buhârî {num}"
        name_en = f"Sahih al-Bukhari {num}"
        norm_tr = normalize_text(" ".join([name_tr, str(num), "buhari", "bukhari", *h.get("aliases", []), *h.get("topics", []), h["turkishText"]]))
        norm_en = normalize_text(" ".join([name_en, str(num), "bukhari", "buhari", *h.get("aliases", []), *h.get("topics", []), h["englishText"]]))
        norm_ar = normalize_text(" ".join([f"صحيح البخاري {num}", h["arabicText"]]))
        entries.append({
            "id": hid,
            "reference": name_en,
            "normTr": norm_tr,
            "normEn": norm_en,
            "normAr": norm_ar,
            "snippetTr": h["summaryTr"],
            "snippetEn": h["summaryEn"],
        })
        for alias in h.get("aliases", []):
            a = normalize_text(alias)
            if a:
                alias_map[a] = hid
        for a in (f"bukhari {num}", f"buhari {num}", f"sahih al bukhari {num}", f"bukhari {num} hadith"):
            alias_map[normalize_text(a)] = hid
    search_out = {
        "entries": entries,
        "aliases": [{"alias": a, "nodeId": hid} for a, hid in sorted(alias_map.items())],
    }
    return meta_out, texts_out, search_out


def dump(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def main() -> int:
    check_only = "--check" in sys.argv[1:]
    errors: list[str] = []
    try:
        seed = load_json(SEED_PATH)
        manifest = load_json(MANIFEST_PATH)
        base = load_json(BASE_GRAPH_PATH)
    except Exception as exc:  # noqa: BLE001
        print(f"FATAL: could not read inputs: {exc}")
        return 1

    ctx = validate(seed, manifest, base, errors)
    if errors:
        print(f"Hadith layer validation FAILED with {len(errors)} error(s):")
        for e in errors:
            print(f"  - {e}")
        return 1

    try:
        meta_out, texts_out, search_out = build(seed, manifest, base, ctx)
    except ValidationError as exc:
        print(f"Hadith layer build FAILED: {exc}")
        return 1

    if check_only:
        for path, expected in ((META_PATH, meta_out), (TEXTS_PATH, texts_out), (SEARCH_PATH, search_out)):
            if not path.exists():
                print(f"CHECK FAILED: missing generated file {path.relative_to(ROOT)}")
                return 1
            if load_json(path) != expected:
                print(f"CHECK FAILED: {path.relative_to(ROOT)} is stale; run python scripts/build_hadith_layer.py")
                return 1
        print(
            f"Hadith layer OK: {meta_out['meta']['seedCount']} hadiths, "
            f"{meta_out['meta']['narratorCount']} narrators, {meta_out['meta']['edgeCount']} hadith-layer edges, "
            f"{len(meta_out['chains'])} chains."
        )
        return 0

    dump(META_PATH, meta_out)
    dump(TEXTS_PATH, texts_out)
    dump(SEARCH_PATH, search_out)
    print(
        f"Wrote {META_PATH.relative_to(ROOT)} ({META_PATH.stat().st_size:,} bytes), "
        f"{TEXTS_PATH.relative_to(ROOT)} ({TEXTS_PATH.stat().st_size:,} bytes), "
        f"{SEARCH_PATH.relative_to(ROOT)} ({SEARCH_PATH.stat().st_size:,} bytes)."
    )
    print(
        f"Validated {meta_out['meta']['seedCount']} hadiths, {meta_out['meta']['narratorCount']} narrators, "
        f"{meta_out['meta']['edgeCount']} hadith-layer edges, {len(meta_out['chains'])} chains."
    )
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
