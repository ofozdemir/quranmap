# -*- coding: utf-8 -*-
"""
Builds the complete Quran Firmament dataset:
  1. public/data/quran-verses.json  (All 6,236 ayahs: Arabic, Turkish, English, Juz, Page, Roots)
  2. public/data/firmament-graph.json (Surahs, Ontology Nodes, Roots, Edges with Provenance, 3D Coordinates for 3 layouts, Guided Journeys)
"""

import json
import math
import os
import re
from collections import defaultdict

from quran_surah_meta import SURAH_META
from quran_ontology import ONTOLOGY_NODES, CURATED_ROOTS, CURATED_EDGES, GUIDED_JOURNEYS

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
RAW_DIR = os.path.join(BASE_DIR, "scripts", "raw")
OUT_DIR = os.path.join(BASE_DIR, "public", "data")


def parse_morphology(path: str):
    """Extract ordered unique Arabic roots per ayah key ('s:a') and root occurrences."""
    ayah_roots = defaultdict(list)
    ayah_root_sets = defaultdict(set)
    root_to_ayahs = defaultdict(list)
    root_seen_ayah = defaultdict(set)

    root_re = re.compile(r"ROOT:([^\|\s]+)")
    with open(path, encoding="utf-8") as f:
        for line in f:
            line = line.strip()
            if not line or line.startswith("#"):
                continue
            parts = line.split("\t")
            if len(parts) < 4:
                continue
            loc = parts[0]  # e.g. 1:1:3:2
            feats = parts[3]
            m = root_re.search(feats)
            if not m:
                continue
            root = m.group(1)
            loc_parts = loc.split(":")
            if len(loc_parts) < 2:
                continue
            key = f"{loc_parts[0]}:{loc_parts[1]}"
            if root not in ayah_root_sets[key]:
                ayah_root_sets[key].add(root)
                ayah_roots[key].append(root)
            if key not in root_seen_ayah[root]:
                root_seen_ayah[root].add(key)
                root_to_ayahs[root].append(key)

    return ayah_roots, root_to_ayahs


def fibonacci_sphere(idx: int, total: int, radius: float):
    if total <= 1:
        return (0.0, radius, 0.0)
    phi = math.acos(1.0 - 2.0 * (idx + 0.5) / total)
    theta = math.pi * (1.0 + 5.0 ** 0.5) * idx
    x = radius * math.sin(phi) * math.cos(theta)
    y = radius * math.cos(phi)
    z = radius * math.sin(phi) * math.sin(theta)
    return (round(x, 3), round(y, 3), round(z, 3))


def seeded_jitter(seed_int: int, scale: float):
    # Deterministic pseudo-random offset in [-scale, scale]
    a = math.sin(seed_int * 12.9898 + 78.233) * 43758.5453
    b = math.sin(seed_int * 93.9898 + 19.133) * 24634.6345
    c = math.sin(seed_int * 45.1640 + 61.731) * 19283.4123
    fx = (a - math.floor(a)) * 2.0 - 1.0
    fy = (b - math.floor(b)) * 2.0 - 1.0
    fz = (c - math.floor(c)) * 2.0 - 1.0
    return (fx * scale, fy * scale, fz * scale)


def main():
    os.makedirs(OUT_DIR, exist_ok=True)

    with open(os.path.join(RAW_DIR, "quran_uthmani.json"), encoding="utf-8") as f:
        ar_surahs = json.load(f)["data"]["surahs"]
    with open(os.path.join(RAW_DIR, "quran_tr_diyanet.json"), encoding="utf-8") as f:
        tr_surahs = json.load(f)["data"]["surahs"]
    with open(os.path.join(RAW_DIR, "quran_en_sahih.json"), encoding="utf-8") as f:
        en_surahs = json.load(f)["data"]["surahs"]

    assert len(ar_surahs) == 114 and len(tr_surahs) == 114 and len(en_surahs) == 114

    print("Parsing Quranic Arabic Corpus morphology...")
    ayah_roots, root_to_ayahs = parse_morphology(os.path.join(RAW_DIR, "quran_morphology.txt"))

    surah_meta_map = {row[0]: row for row in SURAH_META}

    # 1. Build 114 surahs & 6,236 ayahs
    surahs_out = []
    verses_out = {}
    ayah_list = []

    for s_idx in range(114):
        s_ar = ar_surahs[s_idx]
        s_tr = tr_surahs[s_idx]
        s_en = en_surahs[s_idx]
        s_num = s_ar["number"]
        _, name_tr, name_en, meaning_tr, meaning_en, rev_type, nuzul_order = surah_meta_map[s_num]

        ayahs_ar = s_ar["ayahs"]
        ayahs_tr = s_tr["ayahs"]
        ayahs_en = s_en["ayahs"]
        assert len(ayahs_ar) == len(ayahs_tr) == len(ayahs_en), f"Mismatch in surah {s_num}"

        juz_set = sorted({a["juz"] for a in ayahs_ar})
        surahs_out.append({
            "number": s_num,
            "nameAr": s_ar["name"],
            "nameTr": name_tr,
            "nameEn": name_en,
            "meaningTr": meaning_tr,
            "meaningEn": meaning_en,
            "rev": rev_type,
            "nuzul": nuzul_order,
            "ayahCount": len(ayahs_ar),
            "juz": juz_set,
        })

        for a_idx in range(len(ayahs_ar)):
            aa = ayahs_ar[a_idx]
            at = ayahs_tr[a_idx]
            ae = ayahs_en[a_idx]
            num_in_surah = aa["numberInSurah"]
            key = f"{s_num}:{num_in_surah}"
            ar_text = aa["text"].lstrip("\ufeff").strip()
            tr_text = at["text"].strip()
            en_text = ae["text"].strip()
            roots = ayah_roots.get(key, [])
            is_sajda = bool(aa.get("sajda"))

            verses_out[key] = {
                "k": key,
                "s": s_num,
                "n": num_in_surah,
                "j": aa["juz"],
                "p": aa["page"],
                "ar": ar_text,
                "tr": tr_text,
                "en": en_text,
                "r": roots,
                **({"sj": 1} if is_sajda else {}),
            }
            ayah_list.append({
                "key": key,
                "s": s_num,
                "n": num_in_surah,
                "j": aa["juz"],
                "rev": rev_type,
                "nuzul": nuzul_order,
                "ayahCount": len(ayahs_ar),
                "roots": roots,
                "sajda": is_sajda,
            })

    assert len(verses_out) == 6236, f"Expected 6236 ayahs, got {len(verses_out)}"
    print(f"Verified 114 surahs and {len(verses_out)} ayahs.")

    # Compute Surah DNA (top 8 distinctive roots by TF-IDF) & full root index stats
    total_ayahs_n = len(ayah_list)
    root_df = {r: len(occs) for r, occs in root_to_ayahs.items()}
    root_idf = {
        r: math.log((total_ayahs_n + 1.0) / (df + 1.0)) + 1.0
        for r, df in root_df.items()
    }
    ayah_rev_map = {a["key"]: a["rev"] for a in ayah_list}

    all_roots_meta = {}
    for r, occs in root_to_ayahs.items():
        mec_c = sum(1 for ak in occs if ayah_rev_map.get(ak) == "meccan")
        med_c = len(occs) - mec_c
        all_roots_meta[r] = [len(occs), mec_c, med_c]

    surah_root_counts = defaultdict(lambda: defaultdict(int))
    for a in ayah_list:
        for r in a["roots"]:
            surah_root_counts[a["s"]][r] += 1

    for s in surahs_out:
        rc = surah_root_counts[s["number"]]
        scored = []
        for r, cnt in rc.items():
            # Slightly penalize ultra-common particles/pronoun-like roots if df > 900
            df = root_df.get(r, 1)
            idf_w = root_idf.get(r, 1.0) * (0.45 if df > 900 else 1.0)
            scored.append((cnt * idf_w, r, cnt, df))
        scored.sort(reverse=True)
        s["dna"] = [[r, cnt, df] for _, r, cnt, df in scored[:8]]

    # 2. Build Nodes (Surah hubs + Ontology + Roots + Ayahs)
    nodes = []
    node_ids = set()

    # Surah hub nodes (114)
    for s in surahs_out:
        nid = f"s:{s['number']}"
        node_ids.add(nid)
        nodes.append({
            "id": nid,
            "type": "surah",
            "surah": s["number"],
            "rev": s["rev"],
            "nuzul": s["nuzul"],
            "nameTr": f"{s['number']}. {s['nameTr']} Suresi",
            "nameEn": f"{s['number']}. Surah {s['nameEn']}",
            "nameAr": s["nameAr"],
            "descTr": f"{s['meaningTr']} • {'Mekkî' if s['rev'] == 'meccan' else 'Medenî'} (Nüzul: {s['nuzul']}. sure) • {s['ayahCount']} ayet",
            "descEn": f"{s['meaningEn']} • {'Meccan' if s['rev'] == 'meccan' else 'Medinan'} (Revelation #{s['nuzul']}) • {s['ayahCount']} verses",
            "aliases": [s["nameTr"], s["nameEn"], s["meaningTr"], s["meaningEn"], s["nameAr"], str(s["number"])],
        })

    # Curated ontology nodes
    for on in ONTOLOGY_NODES:
        nid = on["id"]
        assert nid not in node_ids, f"Duplicate node id {nid}"
        for ka in on.get("keyAyahs", []):
            assert ka in verses_out, f"Invalid keyAyah {ka} on node {nid}"
        node_ids.add(nid)
        nodes.append({
            "id": nid,
            "type": on["type"],
            "nameTr": on["nameTr"],
            "nameEn": on["nameEn"],
            "nameAr": on["nameAr"],
            "descTr": on["descTr"],
            "descEn": on["descEn"],
            "aliases": on.get("aliases", []),
            "keyAyahs": on.get("keyAyahs", []),
        })

    # Curated Arabic root nodes
    root_ayah_full = {}
    for root_ar, (translit, gloss_tr, gloss_en) in CURATED_ROOTS.items():
        occ = root_to_ayahs.get(root_ar, [])
        if not occ:
            print(f"WARNING: Root {root_ar} had 0 occurrences in morphology!")
            continue
        nid = f"r:{root_ar}"
        node_ids.add(nid)
        root_ayah_full[nid] = occ
        # Pick up to 6 diverse sample ayahs across different surahs for keyAyahs
        seen_s = set()
        sample_ayahs = []
        for ak in occ:
            sn = ak.split(":")[0]
            if sn not in seen_s:
                seen_s.add(sn)
                sample_ayahs.append(ak)
            if len(sample_ayahs) >= 8:
                break
        nodes.append({
            "id": nid,
            "type": "root",
            "nameTr": f"Kök: {root_ar} ({translit})",
            "nameEn": f"Root: {root_ar} ({translit})",
            "nameAr": root_ar,
            "descTr": f"Kuran'da {len(occ)} ayette geçer — Anlam alanı: {gloss_tr}.",
            "descEn": f"Occurs in {len(occ)} ayahs — Semantic field: {gloss_en}.",
            "aliases": [root_ar, translit, translit.replace("-", ""), gloss_tr, gloss_en],
            "keyAyahs": sample_ayahs,
            "occCount": len(occ),
        })

    # Ayah nodes (6,236)
    for a in ayah_list:
        nid = f"a:{a['key']}"
        node_ids.add(nid)
        s_meta = surah_meta_map[a["s"]]
        nodes.append({
            "id": nid,
            "type": "ayah",
            "key": a["key"],
            "surah": a["s"],
            "ayah": a["n"],
            "juz": a["j"],
            "rev": a["rev"],
            "nuzul": a["nuzul"],
            "nameTr": f"{s_meta[1]} {a['key']}",
            "nameEn": f"{s_meta[2]} {a['key']}",
            "nameAr": f"{s_meta[0]}:{a['n']}",
            **({"sajda": True} if a["sajda"] else {}),
        })

    # 3. Build Edges with Provenance Layers
    edges = []
    edge_dedup = set()

    def add_edge(src, dst, layer, rel_tr, rel_en, weight=1.0):
        assert src in node_ids, f"Missing edge source: {src}"
        assert dst in node_ids, f"Missing edge target: {dst}"
        if src == dst:
            return
        pair = tuple(sorted((src, dst))) + (layer,)
        if pair in edge_dedup:
            return
        edge_dedup.add(pair)
        edges.append({
            "s": src,
            "t": dst,
            "l": layer,
            "tr": rel_tr,
            "en": rel_en,
            "w": weight,
        })

    # 3a. Curated cross-ontology edges
    for src, dst, layer, rtr, ren in CURATED_EDGES:
        if src in node_ids and dst in node_ids:
            add_edge(src, dst, layer, rtr, ren, 1.0)

    # 3b. Ontology keyAyahs -> Ayah nodes
    for on in ONTOLOGY_NODES:
        nid = on["id"]
        ntype = on["type"]
        layer = "thematic" if ntype == "concept" else "narrative"
        rel_tr = "Kavram Ayeti" if ntype == "concept" else "İlgili Ayet"
        rel_en = "Thematic Verse" if ntype == "concept" else "Referenced Verse"
        for ak in on.get("keyAyahs", []):
            add_edge(nid, f"a:{ak}", layer, rel_tr, rel_en, 0.9)

    # 3c. Root -> Ayah linguistic edges (diverse spread up to 48 ayahs per curated root)
    for root_ar in CURATED_ROOTS:
        nid = f"r:{root_ar}"
        if nid not in node_ids:
            continue
        occ = root_ayah_full[nid]
        # Pick evenly distributed occurrences across the Quran (max 48 per root to keep graph crisp & fast)
        if len(occ) <= 48:
            chosen = occ
        else:
            step = len(occ) / 48.0
            chosen = [occ[int(i * step)] for i in range(48)]
        for ak in chosen:
            add_edge(nid, f"a:{ak}", "linguistic", f"Kök: {root_ar}", f"Root: {root_ar}", 0.75)

    # 3d. Structural Surah -> Surah sequences & classic groups
    # Nuzul progression chain along the 114 surahs? Better: key structural groups + surah->first/landmark ayahs
    # Connect each surah to its opening ayah (a:S:1) so Surah hubs smoothly bridge to verses in BFS!
    for s in surahs_out:
        add_edge(f"s:{s['number']}", f"a:{s['number']}:1", "structural", "Sure Açılışı", "Surah Opening", 0.6)

    # Also connect key thematic surah clusters (structural provenance)
    surah_clusters = [
        ([113, 114], "Muavvizeteyn (Koruyucu Sureler)", "Al-Mu'awwidhatayn"),
        ([2, 3], "Zehrâveyn (İki Parlak Sure)", "Al-Zahrawayn"),
        ([40, 41, 42, 43, 44, 45, 46], "Havâmîm (Hâ-Mîm Sureleri)", "Al-Hawamim Series"),
        ([57, 59, 61, 62, 64], "Müsebbihât (Tesbih Sureleri)", "Al-Musabbihat Series"),
        ([105, 106], "Fîl & Kureyş Bütünlüğü", "Paired Surahs (105–106)"),
        ([93, 94], "Duhâ & İnşirâh Bütünlüğü", "Paired Surahs (93–94)"),
    ]
    for group, rtr, ren in surah_clusters:
        for i in range(len(group) - 1):
            add_edge(f"s:{group[i]}", f"s:{group[i+1]}", "structural", rtr, ren, 0.8)

    # 3e. Ayah <-> Ayah TF-IDF Semantic Root Cross-References ("crossref")
    # Build weighted TF-IDF vector per ayah using roots with df <= 450
    print("Computing Ayah <-> Ayah TF-IDF root cross-references...")
    ayah_vec = {}
    ayah_norm = {}
    inv_index = defaultdict(list)

    for idx, a in enumerate(ayah_list):
        vec = {}
        for r in a["roots"]:
            df = root_df.get(r, 0)
            if 2 <= df <= 450:
                w = root_idf[r]
                vec[r] = w
        if len(vec) >= 2:
            norm = math.sqrt(sum(v * v for v in vec.values()))
            if norm > 0:
                ayah_vec[idx] = vec
                ayah_norm[idx] = norm
                for r in vec:
                    inv_index[r].append(idx)

    crossref_count = 0
    for idx_a, vec_a in ayah_vec.items():
        norm_a = ayah_norm[idx_a]
        dot_map = defaultdict(float)
        shared_map = defaultdict(list)
        for r, w_a in vec_a.items():
            for idx_b in inv_index[r]:
                if idx_b == idx_a:
                    continue
                dot_map[idx_b] += w_a * ayah_vec[idx_b][r]
                shared_map[idx_b].append(r)

        # Score candidates sharing >= 2 non-trivial roots; slight bonus for cross-surah parallels
        scored_cands = []
        a_surah = ayah_list[idx_a]["s"]
        a_num = ayah_list[idx_a]["n"]
        for idx_b, dot in dot_map.items():
            shared = shared_map[idx_b]
            if len(shared) < 2:
                continue
            b_surah = ayah_list[idx_b]["s"]
            b_num = ayah_list[idx_b]["n"]
            if a_surah == b_surah and abs(a_num - b_num) <= 2:
                continue
            cos = dot / (norm_a * ayah_norm[idx_b])
            if cos >= 0.44 or (len(shared) >= 3 and cos >= 0.28):
                # Prioritize cross-surah parallels slightly
                rank = cos + (0.04 if a_surah != b_surah else 0.0) + (0.03 * min(3, len(shared) - 2))
                scored_cands.append((rank, cos, idx_b, shared))

        scored_cands.sort(reverse=True)
        for _, cos, idx_b, shared in scored_cands[:2]:
            ak_a = ayah_list[idx_a]["key"]
            ak_b = ayah_list[idx_b]["key"]
            pct = min(99, int(round(cos * 100)))
            shared_sorted = sorted(shared, key=lambda r: root_df[r])[:3]
            roots_str = "، ".join(shared_sorted)
            add_edge(
                f"a:{ak_a}",
                f"a:{ak_b}",
                "crossref",
                f"Ortak Kökler (%{pct}): {roots_str}",
                f"Shared Roots ({pct}%): {roots_str}",
                round(cos, 3),
            )
            crossref_count += 1

    print(f"Generated {crossref_count} candidate cross-reference links.")

    # Compute node degrees
    degree_map = defaultdict(int)
    for e in edges:
        degree_map[e["s"]] += 1
        degree_map[e["t"]] += 1

    # 4. Compute 3D Spatial Coordinates for all 3 Layouts!
    # Map surah positions first for each layout
    meccan_surahs = [s for s in surahs_out if s["rev"] == "meccan"]   # 86
    medinan_surahs = [s for s in surahs_out if s["rev"] == "medinan"] # 28

    surah_pos_firmament = {}
    surah_pos_spiral = {}
    surah_pos_sphere = {}

    # Layout A: Firmament (Dual / Concentric Cosmic Rings like Anselm Firmament)
    # Meccan Ring: radius ~135 on outer tilted ring; Medinan Ring: radius ~95 on tilted complementary ring
    for idx, s in enumerate(meccan_surahs):
        ang = (idx / len(meccan_surahs)) * math.pi * 2.0
        r = 140.0
        x = r * math.cos(ang)
        z = r * math.sin(ang)
        y = 14.0 * math.sin(ang * 2.0) + 10.0
        surah_pos_firmament[s["number"]] = (x, y, z, ang)

    for idx, s in enumerate(medinan_surahs):
        ang = (idx / len(medinan_surahs)) * math.pi * 2.0 + 0.15
        r = 96.0
        x = r * math.cos(ang)
        z = r * math.sin(ang)
        y = -14.0 * math.cos(ang * 2.0) - 10.0
        surah_pos_firmament[s["number"]] = (x, y, z, ang)

    # Layout B: Revelation Spiral (Nuzul Order 1..114)
    for s in surahs_out:
        t = (s["nuzul"] - 1) / 113.0
        ang = t * math.pi * 7.5  # ~3.75 turns
        r = 26.0 + t * 130.0
        x = r * math.cos(ang)
        z = r * math.sin(ang)
        y = (t - 0.5) * 46.0
        surah_pos_spiral[s["number"]] = (x, y, z, ang)

    # Layout C: Celestial Sphere
    for idx, s in enumerate(surahs_out):
        x, y, z = fibonacci_sphere(idx, 114, 128.0)
        surah_pos_sphere[s["number"]] = (x, y, z, math.atan2(z, x))

    # Group non-ayah, non-surah nodes for inner orbital shells
    core_types = {
        "concept": [n for n in nodes if n["type"] == "concept"],
        "person": [n for n in nodes if n["type"] == "person"],
        "story": [n for n in nodes if n["type"] == "story"],
        "place": [n for n in nodes if n["type"] == "place"],
        "nation": [n for n in nodes if n["type"] == "nation"],
        "root": [n for n in nodes if n["type"] == "root"],
    }

    shell_radii = {
        "concept": 28.0,
        "person": 44.0,
        "story": 58.0,
        "place": 64.0,
        "nation": 68.0,
        "root": 78.0,
    }

    core_pos = {}
    for ntype, group in core_types.items():
        rad = shell_radii[ntype]
        for idx, n in enumerate(group):
            fx, fy, fz = fibonacci_sphere(idx, len(group), rad)
            core_pos[n["id"]] = (fx, fy, fz)

    # Assign 3D coordinates [x, y, z] for all 3 layouts on every node
    for idx, n in enumerate(nodes):
        ntype = n["type"]
        deg = degree_map.get(n["id"], 0)
        n["deg"] = deg

        if ntype == "surah":
            sn = n["surah"]
            fx, fy, fz, _ = surah_pos_firmament[sn]
            sx, sy, sz, _ = surah_pos_spiral[sn]
            bx, by, bz, _ = surah_pos_sphere[sn]
            n["pos"] = {
                "firmament": [round(fx, 2), round(fy, 2), round(fz, 2)],
                "spiral": [round(sx, 2), round(sy, 2), round(sz, 2)],
                "sphere": [round(bx, 2), round(by, 2), round(bz, 2)],
            }
        elif ntype == "ayah":
            sn = n["surah"]
            an = n["ayah"]
            # Look up surah ayahCount
            ac = surahs_out[sn - 1]["ayahCount"]
            frac = (an - 1) / max(1, ac - 1)
            jx, jy, jz = seeded_jitter(sn * 1000 + an, 4.5)

            # Firmament: radiate outward & vertically in an organic ribbon/constellation around the surah's ring anchor
            fx, fy, fz, fang = surah_pos_firmament[sn]
            radial_dir_x = math.cos(fang)
            radial_dir_z = math.sin(fang)
            perp_x = -radial_dir_z
            perp_z = radial_dir_x
            spread_r = 6.0 + frac * 24.0
            spread_w = math.sin(an * 0.7) * 5.0
            spread_y = (math.cos(an * 0.5) * 6.0) + (frac - 0.5) * 14.0
            p_firm = [
                round(fx + radial_dir_x * spread_r + perp_x * spread_w + jx * 0.4, 2),
                round(fy + spread_y + jy * 0.5, 2),
                round(fz + radial_dir_z * spread_r + perp_z * spread_w + jz * 0.4, 2),
            ]

            # Spiral: helical ribbon trailing around surah anchor
            sx, sy, sz, sang = surah_pos_spiral[sn]
            s_dir_x, s_dir_z = math.cos(sang), math.sin(sang)
            p_spir = [
                round(sx + s_dir_x * (frac * 14.0) + jx * 0.6, 2),
                round(sy + (frac - 0.5) * 12.0 + jy * 0.6, 2),
                round(sz + s_dir_z * (frac * 14.0) + jz * 0.6, 2),
            ]

            # Sphere: small star cluster right outside surah anchor on the celestial dome
            bx, by, bz, _ = surah_pos_sphere[sn]
            norm = math.sqrt(bx * bx + by * by + bz * bz) or 1.0
            ux, uy, uz = bx / norm, by / norm, bz / norm
            p_sph = [
                round(bx + ux * (4.0 + frac * 18.0) + jx * 0.9, 2),
                round(by + uy * (4.0 + frac * 18.0) + jy * 0.9, 2),
                round(bz + uz * (4.0 + frac * 18.0) + jz * 0.9, 2),
            ]

            n["pos"] = {
                "firmament": p_firm,
                "spiral": p_spir,
                "sphere": p_sph,
            }
        else:
            cx, cy, cz = core_pos[n["id"]]
            # In spiral & sphere modes, keep inner core centered nicely with subtle radial scaling
            n["pos"] = {
                "firmament": [round(cx, 2), round(cy, 2), round(cz, 2)],
                "spiral": [round(cx * 0.85, 2), round(cy * 0.85 + 22.0, 2), round(cz * 0.85, 2)],
                "sphere": [round(cx * 1.05, 2), round(cy * 1.05, 2), round(cz * 1.05, 2)],
            }

    # Verify guided journeys
    for gj in GUIDED_JOURNEYS:
        assert gj["from"] in node_ids, f"Journey invalid from: {gj['from']}"
        assert gj["to"] in node_ids, f"Journey invalid to: {gj['to']}"

    graph_payload = {
        "meta": {
            "totalSurahs": len(surahs_out),
            "totalAyahs": len(verses_out),
            "totalNodes": len(nodes),
            "totalEdges": len(edges),
        },
        "surahs": surahs_out,
        "nodes": nodes,
        "edges": edges,
        "rootAyahs": root_ayah_full,
        "allRoots": all_roots_meta,
        "journeys": GUIDED_JOURNEYS,
    }

    graph_path = os.path.join(OUT_DIR, "firmament-graph.json")
    verses_path = os.path.join(OUT_DIR, "quran-verses.json")

    with open(graph_path, "w", encoding="utf-8") as f:
        json.dump(graph_payload, f, ensure_ascii=False, separators=(",", ":"))
    with open(verses_path, "w", encoding="utf-8") as f:
        json.dump(verses_out, f, ensure_ascii=False, separators=(",", ":"))

    print(f"Wrote {graph_path} ({os.path.getsize(graph_path):,} bytes)")
    print(f"Wrote {verses_path} ({os.path.getsize(verses_path):,} bytes)")
    print(f"Nodes: {len(nodes)}, Edges: {len(edges)}, Curated Roots: {len(root_ayah_full)}")


if __name__ == "__main__":
    main()
