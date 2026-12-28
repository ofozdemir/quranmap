#!/usr/bin/env python3
"""
Build and validate the Sahih al-Bukhari provenance layer.

Inputs (source of truth):
  scripts/hadith/manifest.json
  scripts/hadith/bukhari-seed.json
  public/data/firmament-graph.json   (only read for targets and positions)

Outputs:
  public/data/hadith/bukhari-meta.json       (compact startup graph metadata)
  public/data/hadith/books-index.json        (bookNo -> chunk path + count)
  public/data/hadith/books/<book>.json       (lazy per-book text chunks)
  public/data/hadith/bukhari-narrators.json  (lazy narrator biographies)
  public/data/hadith/bukhari-search.json     (lazy full-text search index)

Usage:
  python scripts/build_hadith_layer.py
  python scripts/build_hadith_layer.py --check
"""
from __future__ import annotations

import hashlib
import json
import math
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SEED_PATH = ROOT / "scripts" / "hadith" / "bukhari-seed.json"
MANIFEST_PATH = ROOT / "scripts" / "hadith" / "manifest.json"
BASE_GRAPH_PATH = ROOT / "public" / "data" / "firmament-graph.json"
OUT_DIR = ROOT / "public" / "data" / "hadith"
META_PATH = OUT_DIR / "bukhari-meta.json"
BOOKS_DIR = OUT_DIR / "books"
BOOKS_INDEX_PATH = OUT_DIR / "books-index.json"
NARRATORS_PATH = OUT_DIR / "bukhari-narrators.json"
SEARCH_PATH = OUT_DIR / "bukhari-search.json"
LEGACY_TEXTS_PATH = OUT_DIR / "bukhari-texts.json"

LAYOUTS = ("firmament", "spiral", "sphere")
GENERATIONS = {"sahabe", "tabiin", "etbaut-tabiin", "other"}
AUTHENTICITIES = {"sahih", "muallak"}
AYAH_LINK_KINDS = {"asbab_nuzul", "explains", "confirms"}
VERIFICATION_STATUSES = ("curated", "cross_verified", "machine_linked")
RELATED_TYPES = {"concept", "root", "person", "place", "story"}
GOLDEN_ANGLE = math.pi * (3.0 - math.sqrt(5.0))

# Compact startup schema (schemaVersion 2). The runtime decodes these compact
# records back into GraphNode / GraphEdge / IsnadChain shapes in src/lib/hadith.ts.
COMPACT_EDGE_KIND_CODES = {
    "asbab_nuzul": 0,
    "explains": 1,
    "confirms": 2,
    "transmitted_to": 3,
    "related_concept": 4,
}
COMPACT_EDGE_DEFAULT_WEIGHTS = (1.08, 1.05, 1.0, 1.15, 1.0)

# Stable, cache-friendly slugs for all 97 books of Sahih al-Bukhari.
# Unknown/future book numbers fall back to a slug derived from bookNameEn.
BOOK_SLUGS: dict[int, str] = {
    1: "revelation",
    2: "belief",
    3: "knowledge",
    4: "ablutions",
    5: "bathing",
    6: "menstrual-periods",
    7: "tayammum",
    8: "prayer",
    9: "prayer-times",
    10: "adhan",
    11: "friday-prayer",
    12: "fear-prayer",
    13: "eids",
    14: "witr",
    15: "rain-prayer",
    16: "eclipses",
    17: "prostration",
    18: "shortening-prayer",
    19: "night-prayer",
    20: "prayer-places",
    21: "actions-in-prayer",
    22: "forgetfulness",
    23: "funerals",
    24: "zakah",
    25: "hajj",
    26: "umrah",
    27: "prevented-pilgrimage",
    28: "hunting-penalty",
    29: "virtues-of-madinah",
    30: "fasting",
    31: "taraweeh",
    32: "qadr",
    33: "itikaf",
    34: "sales",
    35: "salam",
    36: "shufa",
    37: "hiring",
    38: "hawala",
    39: "kafalah",
    40: "representation",
    41: "agriculture",
    42: "water",
    43: "loans",
    44: "disputes",
    45: "lost-things",
    46: "oppressions",
    47: "partnership",
    48: "mortgaging",
    49: "manumission",
    50: "makatib",
    51: "gifts",
    52: "witnesses",
    53: "peacemaking",
    54: "conditions",
    55: "wills",
    56: "jihad",
    57: "khumus",
    58: "jizyah",
    59: "creation",
    60: "prophets",
    61: "virtues-of-prophet",
    62: "companions",
    63: "ansar",
    64: "maghazi",
    65: "tafsir",
    66: "virtues-of-the-quran",
    67: "marriage",
    68: "divorce",
    69: "family-support",
    70: "food",
    71: "aqiqa",
    72: "hunting",
    73: "sacrifice",
    74: "drinks",
    75: "patients",
    76: "medicine",
    77: "dress",
    78: "good-manners",
    79: "permission",
    80: "invocations",
    81: "riqaq",
    82: "qadar",
    83: "oaths",
    84: "oath-expiation",
    85: "inheritance",
    86: "hudud",
    87: "blood-money",
    88: "apostates",
    89: "coercion",
    90: "tricks",
    91: "dreams",
    92: "afflictions",
    93: "judgments",
    94: "wishes",
    95: "single-reports",
    96: "holding-fast-to-the-quran-and-sunnah",
    97: "tawhid",
}


def book_slug(book_no: int, book_name_en: str = "") -> str:
    if book_no in BOOK_SLUGS:
        return BOOK_SLUGS[book_no]
    # Fallback for unexpected book numbers: derive a readable slug from the title.
    name = re.sub(r"\([^)]*\)", " ", book_name_en)
    name = re.sub(r"^\s*(?:the\s+)?book\s+of\s+", "", name, flags=re.IGNORECASE)
    name = name.lower().replace("'", "").replace("`", "").replace("’", "")
    name = re.sub(r"[^a-z0-9]+", "-", name).strip("-")
    return name[:48] or f"book-{book_no}"


def book_filename(book_no: int, book_name_en: str = "") -> str:
    return f"{book_no:02d}-{book_slug(book_no, book_name_en)}.json"


def book_chunk_path(book_no: int, book_name_en: str = "") -> str:
    return f"/data/hadith/books/{book_filename(book_no, book_name_en)}"


def verification_edge_key(hadith_id: str, kind: str, target: str) -> str:
    return f"{hadith_id}|{kind}|{target}"


def compact_pos(pos: dict) -> list[float]:
    """Round 3D coordinates to 2 decimals; share one triple when layouts match."""
    coords: list[list[float]] = []
    for layout in LAYOUTS:
        triple: list[float] = []
        for value in pos[layout]:
            rounded = round(float(value), 2)
            if rounded == 0:
                rounded = 0.0
            triple.append(rounded)
        coords.append(triple)
    if coords[0] == coords[1] == coords[2]:
        return coords[0]
    return [value for triple in coords for value in triple]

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


def load_ingested_datasets(manifest: dict, errors: list[str]) -> list[tuple[dict, dict, Path]]:
    """Load the raw normalized book datasets declared in manifest.ingestion."""
    ing = manifest.get("ingestion")
    if not isinstance(ing, dict):
        errors.append("manifest.ingestion must be an object describing the ingested books")
        return []
    books_dir_rel = str(ing.get("booksDir", "")).strip()
    if books_dir_rel != "scripts/hadith/books":
        errors.append("manifest.ingestion.booksDir must be scripts/hadith/books")
        return []
    entries = ing.get("books")
    if not isinstance(entries, list) or not entries:
        errors.append("manifest.ingestion.books must be a non-empty array")
        return []
    books_dir = ROOT / books_dir_rel
    expected_files: set[str] = set()
    results: list[tuple[dict, dict, Path]] = []
    for entry in entries:
        if not isinstance(entry, dict):
            errors.append("manifest.ingestion.books entries must be objects")
            continue
        file_name = str(entry.get("file", "")).strip()
        if not file_name or "/" in file_name or "\\" in file_name:
            errors.append(f"manifest.ingestion.books entry has invalid file name: {entry!r}")
            continue
        expected_files.add(file_name)
        path = books_dir / file_name
        if not path.exists():
            errors.append(f"missing ingested book dataset: {path.relative_to(ROOT)}")
            continue
        try:
            data = load_json(path)
        except Exception as exc:  # noqa: BLE001
            errors.append(f"could not read ingested book dataset {path.relative_to(ROOT)}: {exc}")
            continue
        results.append((entry, data, path))
    if books_dir.exists():
        extra = sorted(p.name for p in books_dir.glob("*.json") if p.name not in expected_files)
        if extra:
            errors.append(f"unlisted/stale ingested book files present: {extra}")
    return results


def merge_datasets(
    seed: dict,
    ingested: list[tuple[dict, dict, Path]],
    manifest: dict,
    errors: list[str],
) -> tuple[dict, dict]:
    """Merge authoritative curated seed + ingested book records without overwriting seed."""
    commit = manifest.get("source", {}).get("commit", "")
    seed_hadiths = seed.get("hadiths", [])
    seed_nums = {h.get("hadithNo") for h in seed_hadiths}
    seed_narrators = seed.get("narrators", [])
    seed_narrator_ids = {n.get("id") for n in seed_narrators}

    narrator_by_id: dict[str, dict] = {}
    merged_narrators: list[dict] = []
    for n in seed_narrators:
        nid = n.get("id", "?")
        narrator_by_id[nid] = n
        merged_narrators.append(n)

    merged_hadiths: list[dict] = list(seed_hadiths)
    added_nums: set[int] = set()
    skipped_curated_overrides = 0
    ingested_auto_count = 0

    for entry, data, path in ingested:
        rel = path.relative_to(ROOT)
        if data.get("schemaVersion") != 1:
            errors.append(f"{rel}: schemaVersion must be 1")
        src = data.get("source", {})
        if src.get("sourceCommit") != commit:
            errors.append(f"{rel}: source.sourceCommit must equal manifest.source.commit ({commit})")
        if str(src.get("collection", "")) != "Sahih al-Bukhari":
            errors.append(f"{rel}: source.collection must be Sahih al-Bukhari")
        book = data.get("book", {})
        if book.get("bookNo") != entry.get("bookNo"):
            errors.append(f"{rel}: book.bookNo must match manifest.ingestion entry ({entry.get('bookNo')})")
        if book.get("slug") != entry.get("slug"):
            errors.append(f"{rel}: book.slug must match manifest.ingestion entry ({entry.get('slug')})")
        if not str(book.get("bookNameTr", "")).strip() or not str(book.get("bookNameEn", "")).strip():
            errors.append(f"{rel}: book names are required")
        hadiths = data.get("hadiths")
        if not isinstance(hadiths, list):
            errors.append(f"{rel}: hadiths must be an array")
            continue
        if book.get("hadithCount") != len(hadiths):
            errors.append(f"{rel}: book.hadithCount ({book.get('hadithCount')}) does not match hadiths length ({len(hadiths)})")
        narrators = data.get("narrators", [])
        if not isinstance(narrators, list):
            errors.append(f"{rel}: narrators must be an array")
            narrators = []
        for n in narrators:
            nid = n.get("id", "?")
            if nid in narrator_by_id:
                if narrator_by_id[nid] != n:
                    errors.append(f"{rel}: conflicting narrator definition for {nid}")
                continue
            narrator_by_id[nid] = n
            merged_narrators.append(n)
        for h in hadiths:
            hid = h.get("id", "?")
            num = h.get("hadithNo")
            if h.get("origin") != "automated":
                errors.append(f"{rel}: {hid} must be marked origin='automated'")
            if h.get("bookNo") != entry.get("bookNo"):
                errors.append(f"{rel}: {hid} bookNo {h.get('bookNo')!r} does not match dataset bookNo {entry.get('bookNo')!r}")
            if not isinstance(num, int) or isinstance(num, bool):
                errors.append(f"{rel}: {hid} hadithNo must be an integer")
                continue
            if num in seed_nums:
                # Authoritative curated seed entry is preserved verbatim.
                skipped_curated_overrides += 1
                continue
            if num in added_nums:
                errors.append(f"{rel}: duplicate ingested hadith number {num}")
                continue
            added_nums.add(num)
            ingested_auto_count += 1
            merged_hadiths.append(h)

    # Drop auto-narrator definitions that ended up referenced by no merged hadith
    # (for example narrators only used by an ingested record overridden by seed).
    used_narrator_ids: set[str] = set()
    for h in merged_hadiths:
        for ch in h.get("chains", []):
            for nid in ch.get("narratorIds", []):
                used_narrator_ids.add(nid)
    final_narrators = [
        n for n in merged_narrators
        if n.get("id") in used_narrator_ids or n.get("id") in seed_narrator_ids
    ]

    merged = {
        "narrators": final_narrators,
        "hadiths": merged_hadiths,
    }
    merge_info = {
        "curatedCount": len(seed_hadiths),
        "curatedNarratorCount": len(seed_narrators),
        "automatedCount": ingested_auto_count,
        "skippedCuratedOverrides": skipped_curated_overrides,
        "seedNarratorIds": seed_narrator_ids,
    }
    return merged, merge_info


def validate(
    seed: dict,
    merged: dict,
    manifest: dict,
    base: dict,
    errors: list[str],
    merge_info: dict,
) -> dict:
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
    require(manifest.get("outputs", {}).get("booksIndex") == "public/data/hadith/books-index.json", "manifest.outputs.booksIndex mismatch")
    require(manifest.get("outputs", {}).get("booksDir") == "public/data/hadith/books", "manifest.outputs.booksDir mismatch")
    require(manifest.get("outputs", {}).get("narrators") == "public/data/hadith/bukhari-narrators.json", "manifest.outputs.narrators mismatch")
    require(manifest.get("outputs", {}).get("search") == "public/data/hadith/bukhari-search.json", "manifest.outputs.search mismatch")
    ingestion_cfg = manifest.get("ingestion", {})
    require(isinstance(ingestion_cfg, dict), "manifest.ingestion must be an object")
    if isinstance(ingestion_cfg, dict):
        require(ingestion_cfg.get("booksDir") == "scripts/hadith/books", "manifest.ingestion.booksDir mismatch")
        require(isinstance(ingestion_cfg.get("books"), list) and bool(ingestion_cfg.get("books")), "manifest.ingestion.books required")
        require(ingestion_cfg.get("sourceCommit", commit) == commit, "manifest.ingestion.sourceCommit mismatch")

    # ── Verification manifest ──────────────────────────────────────────────
    verification_cfg = manifest.get("verification", {})
    require(isinstance(verification_cfg, dict), "manifest.verification must be an object")
    require(verification_cfg.get("field") == "verificationStatus", "manifest.verification.field must be verificationStatus")
    declared_statuses = set(verification_cfg.get("values", []))
    require(
        declared_statuses == set(VERIFICATION_STATUSES),
        f"manifest.verification.values must be {list(VERIFICATION_STATUSES)}",
    )
    definitions = verification_cfg.get("definitions", {})
    for status in VERIFICATION_STATUSES:
        require(bool(str(definitions.get(status, "")).strip()), f"manifest.verification.definitions.{status} is required")
    default_status = verification_cfg.get("default")
    require(default_status in VERIFICATION_STATUSES, "manifest.verification.default must be a verificationStatus value")
    manifest_edge_status = verification_cfg.get("edgeVerificationStatus", {})
    require(isinstance(manifest_edge_status, dict), "manifest.verification.edgeVerificationStatus must be an object")
    for edge_key, status in manifest_edge_status.items():
        require(status in VERIFICATION_STATUSES, f"manifest.verification.edgeVerificationStatus[{edge_key!r}] has invalid status {status!r}")

    base_nodes = {n["id"]: n for n in base["nodes"]}
    base_edges = base["edges"]

    # ── Narrators ──────────────────────────────────────────────────────────
    narrators = merged.get("narrators", [])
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
    hadiths = merged.get("hadiths", [])
    require(1 <= len(hadiths) <= 7563, f"merged corpus must contain 1-7563 hadiths, found {len(hadiths)}")
    hadith_by_id: dict[str, dict] = {}
    seen_numbers: set[int] = set()
    books_seen: set[int] = set()
    book_names: dict[int, tuple[str, str]] = {}
    auth_seen: set[str] = set()
    link_kinds_seen: set[str] = set()
    node_edges: list[dict] = []
    chains_out: list[dict] = []
    chain_ids: set[str] = set()
    transmitted_adj: dict[str, set[str]] = defaultdict(set)
    used_narrators: set[str] = set()
    raw_hadith_links: dict[str, list[str]] = {}
    link_edge_keys_seen: set[str] = set()

    edge_dedupe: set[tuple[str, str, str]] = set()
    verification_counts = {status: 0 for status in VERIFICATION_STATUSES}
    automated_chain_count = 0
    skipped_automated_transmission_edges = 0

    def narrator_reaches(src: str, target: str) -> bool:
        if src == target:
            return True
        stack = [src]
        seen = {src}
        while stack:
            cur = stack.pop()
            for nxt in transmitted_adj.get(cur, ()):
                if nxt == target:
                    return True
                if nxt not in seen:
                    seen.add(nxt)
                    stack.append(nxt)
        return False

    def add_edge(
        s: str,
        t: str,
        kind: str,
        tr: str,
        en: str,
        w: float = 1.0,
        verification_status: str | None = None,
    ) -> None:
        key = (s, t, kind)
        # Shared isnad segments (e.g. Musaddad -> al-Bukhari) are emitted once.
        if key in edge_dedupe:
            return
        edge_dedupe.add(key)
        edge = {"s": s, "t": t, "l": "hadith", "kind": kind, "tr": tr, "en": en, "w": round(float(w), 3)}
        if verification_status is not None:
            edge["verificationStatus"] = verification_status
        node_edges.append(edge)

    for h in hadiths:
        automated = h.get("origin") == "automated"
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
        if isinstance(h.get("bookNo"), int):
            book_names_seen = book_names.setdefault(h["bookNo"], (str(h.get("bookNameTr", "")), str(h.get("bookNameEn", ""))))
            require(
                book_names_seen == (str(h.get("bookNameTr", "")), str(h.get("bookNameEn", ""))),
                f"hadith {hid}: inconsistent book names for bookNo {h['bookNo']}",
            )
        require(h.get("authenticity") in AUTHENTICITIES, f"hadith {hid}: invalid authenticity")
        if h.get("bookNo") is not None:
            books_seen.add(h["bookNo"])
        if h.get("authenticity") in AUTHENTICITIES:
            auth_seen.add(h["authenticity"])

        ar = str(h.get("arabicText", "")).strip()
        tr = str(h.get("turkishText", "")).strip()
        en = str(h.get("englishText", "")).strip()
        if automated:
            # The pinned API occasionally omits a translation (or supplies a
            # short cross-reference like "See hadith"); preserve it verbatim
            # instead of inventing text. Arabic is always present.
            require(len(ar) >= 40 and bool(ARABIC_PROBE.search(ar)), f"hadith {hid}: Arabic text is missing or too short")
            require(isinstance(h.get("turkishText"), str) and isinstance(h.get("englishText"), str), f"hadith {hid}: translation fields must be strings")
        else:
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
        require(isinstance(links, list), f"hadith {hid}: links must be an array")
        if not automated:
            require(isinstance(links, list) and len(links) >= 1, f"hadith {hid}: at least one asbab_nuzul/explains/confirms link is required")
        link_targets: set[str] = set()
        raw_hadith_links[hid] = []
        for link in links:
            kind = link.get("kind")
            target = link.get("target", "")
            require(kind in AYAH_LINK_KINDS, f"hadith {hid}: invalid link kind {kind!r}")
            if automated:
                require(kind != "asbab_nuzul", f"hadith {hid}: automated ingestion must not infer asbab_nuzul links")
            if kind in AYAH_LINK_KINDS:
                link_kinds_seen.add(kind)
            require(target in base_nodes, f"hadith {hid}: dangling link target {target}")
            if target in base_nodes:
                require(base_nodes[target]["type"] == "ayah", f"hadith {hid}: {kind} must target an ayah, got {base_nodes[target]['type']} ({target})")
                require(target not in link_targets, f"hadith {hid}: duplicate link target {target}")
                link_targets.add(target)
                raw_hadith_links[hid].append(target)
            require(bool(str(link.get("noteTr", "")).strip()) and bool(str(link.get("noteEn", "")).strip()), f"hadith {hid}: every {kind} link needs a note in both languages ({target})")
            link_key = verification_edge_key(hid, str(kind), target)
            link_edge_keys_seen.add(link_key)
            seed_status = link.get("verificationStatus")
            manifest_status = manifest_edge_status.get(link_key)
            if seed_status is not None:
                require(seed_status in VERIFICATION_STATUSES, f"hadith {hid}: link {target} has invalid verificationStatus {seed_status!r}")
            if manifest_status is not None:
                require(manifest_status in VERIFICATION_STATUSES, f"manifest verificationStatus for {link_key} is invalid: {manifest_status!r}")
            if seed_status is not None and manifest_status is not None:
                require(seed_status == manifest_status, f"hadith {hid}: link {target} verificationStatus disagrees between seed ({seed_status!r}) and manifest ({manifest_status!r})")
            status = seed_status or manifest_status or default_status
            require(status in VERIFICATION_STATUSES, f"hadith {hid}: link {target} has no valid verificationStatus")
            if automated:
                require(status in ("cross_verified", "machine_linked"), f"hadith {hid}: automated link may not be curated")
            if status in verification_counts:
                verification_counts[status] += 1
            kind_weight = {"asbab_nuzul": 1.08, "explains": 1.05, "confirms": 1.0}.get(kind, 1.0)
            add_edge(hid, target, kind, link.get("noteTr", ""), link.get("noteEn", ""), link.get("w", kind_weight), verification_status=status)

        # ── Related ontology nodes ─────────────────────────────────────────
        related = h.get("related", [])
        rel_targets: set[str] = set()
        require(isinstance(related, list), f"hadith {hid}: related must be an array")
        if not automated:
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

            if ch.get("automated") is True:
                automated_chain_count += 1

            # Ordered isnad match: Arabic text lists the latest transmitter first.
            evidence_ids = [x for x in ids if x != "n:bukhari"]
            cleaned_ar = strip_arabic(ar)
            cursor = -1
            for nid in reversed(evidence_ids):
                narr = narrator_by_id.get(nid)
                if not narr:
                    continue
                if narr.get("unparsed"):
                    # Explicit placeholder for an unparsed automated chain; never
                    # presented as a named historical narrator.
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
            is_automated_chain = ch.get("automated") is True
            for i in range(len(ids) - 1):
                if complete is False and i == gap_idx:
                    # Explicit muʿallaq gap: never draw a transmission edge across it.
                    continue
                s, t = ids[i], ids[i + 1]
                if is_automated_chain and narrator_reaches(t, s):
                    # Heuristic name extraction can place the same pair in
                    # conflicting textual orders across narrations. Keep the
                    # transmission graph a strict DAG; the chain timeline still
                    # shows the extracted order in the inspector.
                    skipped_automated_transmission_edges += 1
                    continue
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
                **({"automated": True} if ch.get("automated") is True else {}),
            })

        hadith_by_id[hid] = h

    unknown_manifest_edges = sorted(set(manifest_edge_status) - link_edge_keys_seen)
    require(not unknown_manifest_edges, f"manifest.verification.edgeVerificationStatus references unknown links: {unknown_manifest_edges[:5]}")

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

    curated_ids = {h["id"] for h in seed.get("hadiths", [])}
    incomplete_chains = [c for c in chains_out if c.get("complete") is False]
    incomplete_curated = sum(1 for c in incomplete_chains if c["hadithId"] in curated_ids)
    incomplete_automated = sum(1 for c in incomplete_chains if c["hadithId"] not in curated_ids)
    muallaq_count = sum(1 for h in hadiths if h.get("authenticity") == "muallak")
    per_book_counts = Counter(int(h["bookNo"]) for h in hadiths if isinstance(h.get("bookNo"), int))
    stats = {
        "totalHadiths": len(hadiths),
        "curatedCount": len(curated_ids),
        "automatedCount": len(hadiths) - len(curated_ids),
        "skippedCuratedOverrides": merge_info.get("skippedCuratedOverrides", 0),
        "narratorCount": len(narrators),
        "curatedNarratorCount": merge_info.get("curatedNarratorCount", 0),
        "automatedNarratorCount": len(narrators) - merge_info.get("curatedNarratorCount", 0),
        "bookCount": len(per_book_counts),
        "perBookCounts": dict(sorted(per_book_counts.items())),
        "edgeCount": len(node_edges),
        "verificationCounts": verification_counts,
        "chainCount": len(chains_out),
        "incompleteChainCount": len(incomplete_chains),
        "incompleteCuratedChains": incomplete_curated,
        "incompleteAutomatedChains": incomplete_automated,
        "automatedChainCount": automated_chain_count,
        "skippedAutomatedTransmissionEdges": skipped_automated_transmission_edges,
        "muallaqCount": muallaq_count,
    }

    return {
        "base_nodes": base_nodes,
        "narrator_by_id": narrator_by_id,
        "hadith_by_id": hadith_by_id,
        "node_edges": node_edges,
        "chains": chains_out,
        "raw_hadith_links": raw_hadith_links,
        "seed": seed,
        "merged": merged,
        "stats": stats,
        "curatedIds": curated_ids,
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


class SpatialOccupancy:
    """Spatial hash for deterministic non-overlapping placement of generated nodes."""

    def __init__(self, min_distance: float = 2.5, bound: float = 319.0):
        self.min_distance = min_distance
        self.bound = bound
        self.cell_size = min_distance
        self.cells: dict[tuple[int, int, int], list[tuple[str, tuple[float, float, float]]]] = defaultdict(list)

    def _cell(self, p: tuple[float, float, float]) -> tuple[int, int, int]:
        return (
            math.floor(p[0] / self.cell_size),
            math.floor(p[1] / self.cell_size),
            math.floor(p[2] / self.cell_size),
        )

    def _is_free(self, p: tuple[float, float, float]) -> bool:
        if not all(isinstance(v, (int, float)) and math.isfinite(v) for v in p):
            return False
        if max(abs(v) for v in p) > self.bound:
            return False
        cx, cy, cz = self._cell(p)
        for dx in (-1, 0, 1):
            for dy in (-1, 0, 1):
                for dz in (-1, 0, 1):
                    for _other_id, other in self.cells.get((cx + dx, cy + dy, cz + dz), ()):
                        if math.dist(p, other) < self.min_distance:
                            return False
        return True

    def insert_existing(self, node_id: str, p: tuple[float, float, float], layout: str) -> None:
        rp = (round(float(p[0]), 2), round(float(p[1]), 2), round(float(p[2]), 2))
        if not self._is_free(rp):
            raise ValidationError(f"overlapping generated positions for {node_id} in {layout}: {rp}")
        self.cells[self._cell(rp)].append((node_id, rp))

    def place(self, node_id: str, candidate: tuple[float, float, float], layout: str) -> list[float]:
        rp = (round(float(candidate[0]), 2), round(float(candidate[1]), 2), round(float(candidate[2]), 2))
        if self._is_free(rp):
            self.cells[self._cell(rp)].append((node_id, rp))
            return [rp[0], rp[1], rp[2]]
        h = int(hashlib.sha1(f"{node_id}|{layout}".encode("utf-8")).hexdigest()[:8], 16)
        base_theta = (h % 628) / 100.0
        for attempt in range(1, 5000):
            frac = ((h % 977) / 977.0 + attempt * 0.6180339887498949) % 1.0
            z = 2.0 * frac - 1.0
            theta = GOLDEN_ANGLE * attempt + base_theta
            r_xy = math.sqrt(max(0.0, 1.0 - z * z))
            radius = 2.6 * math.sqrt(attempt)
            p = (
                round(float(candidate[0]) + radius * r_xy * math.cos(theta), 2),
                round(float(candidate[1]) + radius * z, 2),
                round(float(candidate[2]) + radius * r_xy * math.sin(theta), 2),
            )
            if self._is_free(p):
                self.cells[self._cell(p)].append((node_id, p))
                return [p[0], p[1], p[2]]
        raise ValidationError(f"could not place generated node {node_id} in layout {layout} without overlap")


# Phase 24 — dedicated outer orbital ring for the hadith layer.
# All hadiths sit in concentric lanes just outside the outermost Quranic node,
# ordered around the circle by (bookNo, hadithNo); narrators form a fainter
# halo one band further out so the Quranic center stays fully unobstructed.
HADITH_RING_LANES = 9
HADITH_BAND_MIN_FACTOR = 1.18
HADITH_BAND_MAX_FACTOR = 1.31
NARRATOR_HALO_LANES = 5
NARRATOR_HALO_MIN_FACTOR = 1.36
NARRATOR_HALO_MAX_FACTOR = 1.45
BOOK_ARC_GAP_RAD = math.radians(0.35)
NARRATOR_ANGLE_OFFSET = 0.19


def _quran_outer_radius(base_nodes: dict, layout: str) -> float:
    """Return the outermost 3D radius of any Quranic/base-graph node in a layout."""
    radius = 0.0
    for node in base_nodes.values():
        if node.get("type") in ("hadith", "narrator"):
            continue
        p = node["pos"][layout]
        r = math.sqrt(p[0] * p[0] + p[1] * p[1] + p[2] * p[2])
        if r > radius:
            radius = r
    if radius <= 0:
        raise ValidationError(f"could not compute Quranic outer radius for layout {layout}")
    return radius


def _outer_band_y(layout: str, theta: float, lane: int, lanes: int) -> float:
    """Gentle, flattened orbital undulation on Y for elegant perspective."""
    if layout == "firmament":
        center, amplitude, phase = 0.0, 4.5, 0.35
    elif layout == "spiral":
        center, amplitude, phase = 16.0, 7.0, 0.2
    else:  # sphere: flattened equatorial halo around the celestial sphere
        center, amplitude, phase = 0.0, 5.0, 0.0
    lane_offset = (lane - (lanes - 1) / 2.0) * 0.16
    return center + amplitude * math.sin(2.0 * theta + phase) + lane_offset


def compute_positions(ctx: dict) -> dict[str, dict]:
    """
    Deterministic outer-orbit positions for every hadith and narrator node.

    The Quranic nodes in firmament-graph.json are never moved. Every hadith is
    placed on a dedicated concentric band outside the outermost Quranic radius
    in all three layouts, with angular order grouped sequentially by
    (bookNo, hadithNo) so each Bukhari book forms one coherent arc. Narrators
    sit on a fainter halo just beyond the hadith band.
    """
    base_nodes = ctx["base_nodes"]
    merged = ctx["merged"]

    hadiths_sorted = sorted(
        merged["hadiths"],
        key=lambda h: (int(h["bookNo"]), int(h["hadithNo"]), str(h["id"])),
    )
    narrators_sorted = sorted(merged["narrators"], key=lambda n: str(n["id"]))

    # Pre-compute each book's angular arc: proportional to its hadith count,
    # separated by a small breathing gap, giving even visual density around 360°.
    per_book: dict[int, list[dict]] = defaultdict(list)
    for h in hadiths_sorted:
        per_book[int(h["bookNo"])].append(h)
    book_nos = sorted(per_book)
    total_hadiths = len(hadiths_sorted)
    usable_angle = max(0.0, 2.0 * math.pi - BOOK_ARC_GAP_RAD * len(book_nos))
    book_spans: dict[int, tuple[float, float]] = {}
    cursor = 0.0
    for book_no in book_nos:
        count = len(per_book[book_no])
        span = usable_angle * (count / total_hadiths) if total_hadiths else 0.0
        book_spans[book_no] = (cursor, span)
        cursor += span + BOOK_ARC_GAP_RAD

    positions: dict[str, dict] = {hid: {} for hid in ctx["hadith_by_id"]}
    positions.update({nid: {} for nid in ctx["narrator_by_id"]})

    for layout in LAYOUTS:
        max_quran_radius = _quran_outer_radius(base_nodes, layout)

        hadith_inner = max_quran_radius * HADITH_BAND_MIN_FACTOR
        hadith_outer = max_quran_radius * HADITH_BAND_MAX_FACTOR
        hadith_lane_step = (
            (hadith_outer - hadith_inner) / (HADITH_RING_LANES - 1)
            if HADITH_RING_LANES > 1
            else 0.0
        )

        global_hidx = 0
        for book_no in book_nos:
            book_list = per_book[book_no]
            start, span = book_spans[book_no]
            count = len(book_list)
            for j, h in enumerate(book_list):
                hid = h["id"]
                theta = start + span * ((j + 0.5) / count)
                lane = global_hidx % HADITH_RING_LANES
                radius = hadith_inner + lane * hadith_lane_step
                x = radius * math.cos(theta)
                z = radius * math.sin(theta)
                y = _outer_band_y(layout, theta, lane, HADITH_RING_LANES)
                positions[hid][layout] = [round(x, 2), round(y, 2), round(z, 2)]
                global_hidx += 1

        narrator_inner = max_quran_radius * NARRATOR_HALO_MIN_FACTOR
        narrator_outer = max_quran_radius * NARRATOR_HALO_MAX_FACTOR
        narrator_lane_step = (
            (narrator_outer - narrator_inner) / (NARRATOR_HALO_LANES - 1)
            if NARRATOR_HALO_LANES > 1
            else 0.0
        )
        narrator_count = len(narrators_sorted)
        for ni, n in enumerate(narrators_sorted):
            nid = n["id"]
            theta = (2.0 * math.pi * (ni + 0.5) / max(1, narrator_count)) + NARRATOR_ANGLE_OFFSET
            lane = ni % NARRATOR_HALO_LANES
            radius = narrator_inner + lane * narrator_lane_step
            x = radius * math.cos(theta)
            z = radius * math.sin(theta)
            y = _outer_band_y(layout, theta, lane, NARRATOR_HALO_LANES) * 1.15
            positions[nid][layout] = [round(x, 2), round(y, 2), round(z, 2)]

        missing = [
            nid for nid, layouts in positions.items()
            if layout not in layouts
        ]
        if missing:
            raise ValidationError(f"missing generated positions in {layout}: {missing[:5]}")
    return positions


def build(seed: dict, merged: dict, manifest: dict, base: dict, ctx: dict) -> tuple[dict, dict, dict, dict, dict]:
    positions = compute_positions(ctx)

    # ── Compact startup nodes ───────────────────────────────────────────────
    # Startup nodes keep only display/identity/position fields plus the minimal
    # references needed for filtering, Connect and LOD. Summaries, aliases,
    # repeated book names, derived references/chain ids and degrees are either
    # held in books-index.json / bukhari-search.json or recomputed at decode
    # time. Narrator reliability/death/bio/alias/isnad-match fields are moved
    # to the lazy bukhari-narrators.json file.
    nodes_out: list[dict] = []
    for h in merged["hadiths"]:
        hid = h["id"]
        num = h["hadithNo"]
        nodes_out.append({
            "id": hid,
            "type": "hadith",
            "nameTr": f"Buhârî {num}",
            "nameEn": f"Sahih al-Bukhari {num}",
            "nameAr": f"صحيح البخاري {num}",
            "pos": compact_pos(positions[hid]),
            "hadithRef": {
                "bookNo": h["bookNo"],
                "inBookNo": h["inBookNo"],
                "authenticity": h["authenticity"],
            },
        })

    for n in merged["narrators"]:
        nodes_out.append({
            "id": n["id"],
            "type": "narrator",
            "nameTr": n["nameTr"],
            "nameEn": n["nameEn"],
            "nameAr": n["nameAr"],
            "pos": compact_pos(positions[n["id"]]),
            "narratorRef": {"generation": n["generation"]},
        })

    # ── Deduplicated note pool + compact edges/chains ───────────────────────
    notes: list[list[str]] = []
    note_index: dict[tuple[str, str], int] = {}

    def note_ref(tr: str, en: str) -> int:
        key = (tr, en)
        idx = note_index.get(key)
        if idx is None:
            idx = len(notes)
            note_index[key] = idx
            notes.append([tr, en])
        return idx

    node_index = {node["id"]: i for i, node in enumerate(nodes_out)}

    def node_ref(node_id: str):
        return node_index.get(node_id, node_id)

    edges_compact: list[list] = []
    for e in ctx["node_edges"]:
        code = COMPACT_EDGE_KIND_CODES[e["kind"]]
        weight = round(float(e["w"]), 3)
        row: list = [
            node_ref(e["s"]),
            node_ref(e["t"]),
            code,
            note_ref(str(e["tr"]), str(e["en"])),
        ]
        if weight != COMPACT_EDGE_DEFAULT_WEIGHTS[code]:
            row.append(weight)
        status = e.get("verificationStatus")
        if status is not None:
            if len(row) == 4:
                row.append(None)
            row.append(status)
        edges_compact.append(row)

    chains_compact: list[list] = []
    for c in ctx["chains"]:
        complete = bool(c["complete"])
        note_idx = (
            note_ref(str(c.get("noteTr", "")), str(c.get("noteEn", "")))
            if c.get("noteTr") or c.get("noteEn")
            else None
        )
        chains_compact.append([
            node_ref(c["hadithId"]),
            [node_ref(nid) for nid in c["narratorIds"]],
            1 if complete else 0,
            None if complete else node_ref(c["gapAfterNarratorId"]),
            note_idx,
            1 if c.get("automated") is True else 0,
        ])

    source_name = "Sahih al-Bukhari — Fawaz Ahmed Hadith API (Unlicense)"
    source_commit = manifest["source"]["commit"]
    stats = ctx["stats"]

    meta_out = {
        "schemaVersion": 2,
        "meta": {
            "seedCount": stats["totalHadiths"],
            "totalHadiths": stats["totalHadiths"],
            "curatedCount": stats["curatedCount"],
            "automatedCount": stats["automatedCount"],
            "narratorCount": stats["narratorCount"],
            "bookCount": stats["bookCount"],
            "edgeCount": stats["edgeCount"],
            "chainCount": stats["chainCount"],
            "incompleteChainCount": stats["incompleteChainCount"],
            "sourceName": source_name,
            "sourceCommit": source_commit,
        },
        "layouts": list(LAYOUTS),
        "notes": notes,
        "nodes": nodes_out,
        "edges": edges_compact,
        "chains": chains_compact,
    }

    narrators_out = {
        "meta": {
            "narratorCount": stats["narratorCount"],
            "sourceName": source_name,
            "sourceCommit": source_commit,
        },
        "narrators": {
            n["id"]: {
                "id": n["id"],
                "bioTr": n["bioTr"],
                "bioEn": n["bioEn"],
                **({"deathAh": n["deathAh"]} if n.get("deathAh") else {}),
                "reliability": n["reliability"],
                "reliabilityTr": n["reliabilityTr"],
                **({"aliases": n.get("aliases", [])} if n.get("aliases") else {}),
                **({"isnadMatchForms": n.get("isnadMatchForms", [])} if n.get("isnadMatchForms") else {}),
            }
            for n in merged["narrators"]
        },
    }

    # Per-book text chunks + a lightweight book index. The startup meta file
    # never carries the full Arabic/Turkish/English texts.
    books: dict[int, list[dict]] = defaultdict(list)
    for h in merged["hadiths"]:
        books[h["bookNo"]].append(h)

    books_index_out: dict[str, dict] = {}
    book_chunks_out: dict[str, dict] = {}
    for book_no in sorted(books):
        book_hadiths = sorted(books[book_no], key=lambda item: item["hadithNo"])
        first = book_hadiths[0]
        filename = book_filename(book_no, str(first["bookNameEn"]))
        chunk_path = book_chunk_path(book_no, str(first["bookNameEn"]))
        books_index_out[str(book_no)] = {
            "bookNo": book_no,
            "bookNameTr": first["bookNameTr"],
            "bookNameEn": first["bookNameEn"],
            "chunkPath": chunk_path,
            "hadithCount": len(book_hadiths),
        }
        book_chunks_out[filename] = {
            "meta": {
                "bookNo": book_no,
                "bookNameTr": first["bookNameTr"],
                "bookNameEn": first["bookNameEn"],
                "hadithCount": len(book_hadiths),
                "sourceName": source_name,
                "sourceCommit": source_commit,
            },
            "texts": {
                h["id"]: {
                    "id": h["id"],
                    "bookNo": book_no,
                    "arabicText": h["arabicText"],
                    "turkishText": h["turkishText"],
                    "englishText": h["englishText"],
                    "translationTr": (
                        "Türkçe tercüme (otomatik içe aktarım)"
                        if h.get("origin") == "automated"
                        else "Türkçe tercüme (editoryal düzenleme)"
                    ),
                    "translationEn": "Dr. Muhammad Muhsin Khan",
                }
                for h in book_hadiths
            },
        }

    entries = []
    alias_map: dict[str, str] = {}
    for h in merged["hadiths"]:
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
    return meta_out, narrators_out, books_index_out, book_chunks_out, search_out


def dump(path: Path, data: dict) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(json.dumps(data, ensure_ascii=False, separators=(",", ":")) + "\n", encoding="utf-8")


def print_summary(label: str, meta_out: dict, ctx: dict) -> None:
    stats = ctx["stats"]
    vc = stats["verificationCounts"]
    print(
        f"{label}: {stats['totalHadiths']} hadiths "
        f"({stats['curatedCount']} curated + {stats['automatedCount']} automated; "
        f"{stats['skippedCuratedOverrides']} ingested rows skipped because the curated seed wins)"
    )
    per_book = ", ".join(f"book {book:02d}={count}" for book, count in stats["perBookCounts"].items())
    print(f"  per-book hadith counts: {per_book}")
    print(
        f"  narrators: {stats['narratorCount']} "
        f"(curated {stats['curatedNarratorCount']}, automated {stats['automatedNarratorCount']})"
    )
    print(
        f"  hadith-layer edges: {stats['edgeCount']}; ayah-link verification: "
        f"curated={vc['curated']}, cross_verified={vc['cross_verified']}, machine_linked={vc['machine_linked']}"
    )
    print(
        f"  chains: {stats['chainCount']} total; incomplete/muallaq chains: {stats['incompleteChainCount']} "
        f"(curated muallaq {stats['incompleteCuratedChains']}, automated incomplete {stats['incompleteAutomatedChains']}); "
        f"muallaq-authenticity narrations: {stats['muallaqCount']}"
    )
    print(
        f"  startup meta payload: {meta_out['meta']['totalHadiths']} hadith nodes, "
        f"{stats['narratorCount']} narrator nodes, {len(meta_out['chains'])} chains"
    )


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

    ingested = load_ingested_datasets(manifest, errors)
    if errors:
        print(f"Hadith layer validation FAILED with {len(errors)} error(s):")
        for e in errors:
            print(f"  - {e}")
        return 1

    merged, merge_info = merge_datasets(seed, ingested, manifest, errors)
    if errors:
        print(f"Hadith layer validation FAILED with {len(errors)} error(s):")
        for e in errors:
            print(f"  - {e}")
        return 1

    ctx = validate(seed, merged, manifest, base, errors, merge_info)
    if errors:
        print(f"Hadith layer validation FAILED with {len(errors)} error(s):")
        for e in errors:
            print(f"  - {e}")
        return 1

    try:
        meta_out, narrators_out, books_index_out, book_chunks_out, search_out = build(
            seed, merged, manifest, base, ctx
        )
    except ValidationError as exc:
        print(f"Hadith layer build FAILED: {exc}")
        return 1

    expected_files: list[tuple[Path, dict]] = [
        (META_PATH, meta_out),
        (NARRATORS_PATH, narrators_out),
        (BOOKS_INDEX_PATH, books_index_out),
        (SEARCH_PATH, search_out),
    ]
    expected_files.extend((BOOKS_DIR / name, data) for name, data in sorted(book_chunks_out.items()))

    if check_only:
        for path, expected in expected_files:
            if not path.exists():
                print(f"CHECK FAILED: missing generated file {path.relative_to(ROOT)}")
                return 1
            if load_json(path) != expected:
                print(f"CHECK FAILED: {path.relative_to(ROOT)} is stale; run python scripts/build_hadith_layer.py")
                return 1
        if BOOKS_DIR.exists():
            expected_names = set(book_chunks_out)
            stale_chunks = sorted(p.name for p in BOOKS_DIR.glob("*.json") if p.name not in expected_names)
            if stale_chunks:
                print(f"CHECK FAILED: stale book chunks present: {stale_chunks}")
                return 1
        print(
            f"Hadith layer OK: {meta_out['meta']['seedCount']} hadiths across {len(book_chunks_out)} book chunks, "
            f"{meta_out['meta']['narratorCount']} narrators, {meta_out['meta']['edgeCount']} hadith-layer edges, "
            f"{len(meta_out['chains'])} chains."
        )
        print_summary("Summary", meta_out, ctx)
        return 0

    for path, data in expected_files:
        dump(path, data)
    if BOOKS_DIR.exists():
        expected_names = set(book_chunks_out)
        for stale in BOOKS_DIR.glob("*.json"):
            if stale.name not in expected_names:
                stale.unlink()
    if LEGACY_TEXTS_PATH.exists():
        LEGACY_TEXTS_PATH.unlink()
    print(
        f"Wrote {META_PATH.relative_to(ROOT)} ({META_PATH.stat().st_size:,} bytes), "
        f"{BOOKS_INDEX_PATH.relative_to(ROOT)} ({BOOKS_INDEX_PATH.stat().st_size:,} bytes), "
        f"{NARRATORS_PATH.relative_to(ROOT)} ({NARRATORS_PATH.stat().st_size:,} bytes), "
        f"{len(book_chunks_out)} book chunks under {BOOKS_DIR.relative_to(ROOT)}, "
        f"{SEARCH_PATH.relative_to(ROOT)} ({SEARCH_PATH.stat().st_size:,} bytes)."
    )
    print_summary("Validated", meta_out, ctx)
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
