#!/usr/bin/env python3
"""
Deterministic quality audit for automated ayah-hadith links.

Inspects every effective ``explains`` / ``confirms`` edge in the merged Sahih
al-Bukhari layer (curated seed wins over ingested rows, exactly like
``scripts/build_hadith_layer.py``) and emits a structured JSON report covering:

1. Short / generic Arabic quotation false-positive candidates.
2. Duplicate or conflicting links pointing to the same ayah from identical
   automated rules.
3. Unlinked Book 65 (Kitab al-Tafsir) narrations grouped by chapter (bab).
4. Cross-verification integrity: every ``cross_verified`` citation must parse
   to a valid ``a:surah:ayah`` node and match at least one language edition
   (Arabic, Turkish or English, including the pinned Book 65 chapter headings).

The script is read-only and deterministic: it has no timestamps, network
access or random ordering.

Usage:
    python scripts/audit_hadith_links.py
    python scripts/audit_hadith_links.py --out scripts/hadith/link-audit-report.json
    python scripts/audit_hadith_links.py --check
"""
from __future__ import annotations

import argparse
import json
import re
import sys
from collections import Counter, defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SCRIPTS_DIR = Path(__file__).resolve().parent
if str(SCRIPTS_DIR) not in sys.path:
    sys.path.insert(0, str(SCRIPTS_DIR))

import ingest_bukhari_books as ing  # noqa: E402

MANIFEST_PATH = ROOT / "scripts" / "hadith" / "manifest.json"
SEED_PATH = ROOT / "scripts" / "hadith" / "bukhari-seed.json"
CHAPTERS_PATH = ROOT / "scripts" / "hadith" / "chapters.json"
VERSES_PATH = ROOT / "public" / "data" / "quran-verses.json"
BASE_GRAPH_PATH = ROOT / "public" / "data" / "firmament-graph.json"

AYAH_KINDS = ("asbab_nuzul", "explains", "confirms")
AUTOMATED_STATUSES = ("cross_verified", "machine_linked")
SAFE_MIN_QUOTE_TOKENS = ing.SAFE_MIN_QUOTE_TOKENS
TARGET_RE = re.compile(r"^a:(\d{1,3}):(\d{1,3})$")


def load_json(path: Path):
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def load_effective_hadiths() -> tuple[dict, dict, list[dict], dict]:
    manifest = load_json(MANIFEST_PATH)
    seed = load_json(SEED_PATH)
    chapters = load_json(CHAPTERS_PATH)
    seed_hadiths = seed.get("hadiths", [])
    seed_nums = {h.get("hadithNo") for h in seed_hadiths}
    hadiths: list[dict] = []
    for h in seed_hadiths:
        hadiths.append({**h, "_origin": "curated"})
    books_dir = ROOT / manifest["ingestion"]["booksDir"]
    for entry in manifest["ingestion"]["books"]:
        data = load_json(books_dir / entry["file"])
        for h in data.get("hadiths", []):
            if h.get("hadithNo") in seed_nums:
                # Authoritative curated seed record wins; ingested row is skipped.
                continue
            hadiths.append({**h, "_origin": h.get("origin", "automated")})
    hadiths.sort(key=lambda h: (int(h.get("bookNo", 0)), int(h.get("hadithNo", 0))))
    return manifest, seed, hadiths, chapters


def build_edition_refs(
    hadith: dict,
    heading_info: dict | None,
    matcher: ing.VerseMatcher,
    base_nodes: dict[str, dict],
) -> dict[str, set[str]]:
    ar_text = str(hadith.get("arabicText", ""))
    tr_text = str(hadith.get("turkishText", ""))
    en_text = str(hadith.get("englishText", ""))
    embedded_heading = str(hadith.get("chapterHeading", ""))

    ar_refs: set[str] = set(matcher.extract_explicit(ar_text))
    ar_refs |= ing.extract_heading_refs_en(ar_text, matcher)
    tr_refs: set[str] = set(matcher.extract_explicit(tr_text, is_turkish=True))
    tr_refs |= ing.extract_heading_refs_en(tr_text, matcher)
    en_refs: set[str] = set(matcher.extract_explicit(en_text))
    en_refs |= ing.extract_heading_refs_en(en_text, matcher)

    if embedded_heading:
        ar_refs |= ing.extract_heading_quotes_ar(embedded_heading, matcher, base_nodes)
        for key in matcher.extract_explicit(embedded_heading):
            ar_refs.add(key)
        for key in matcher.extract_explicit(embedded_heading, is_turkish=True):
            tr_refs.add(key)
        for key in ing.extract_heading_refs_en(embedded_heading, matcher):
            en_refs.add(key)

    if heading_info:
        ctx = ing.resolve_heading_context(
            str(heading_info.get("ar", "")),
            str(heading_info.get("en", "")),
            matcher,
            base_nodes,
        )
        ar_refs |= set(ctx["arQuotes"])
        en_refs |= set(ctx["enRefs"])

    return {"ar": ar_refs, "tr": tr_refs, "en": en_refs}


def semantic_edition_overlap(
    hadith: dict, target_key: str, verses: dict[str, dict]
) -> dict[str, list[str]]:
    """
    Lightweight translation corroboration for legacy seed cross_verified links.

    Uses content tokens with a conservative prefix stem (>=4 chars) so Turkish
    suffixes and English inflection (e.g. oruç/orucunu, fasting/fast) match.
    """
    def tokens_en(text: str) -> set[str]:
        return {
            t for t in re.findall(r"[a-z]+", (text or "").lower())
            if len(t) >= 2 and t not in ing.EN_CORROB_STOP
        }

    def tokens_tr(text: str) -> set[str]:
        s = (text or "").lower().replace("\u0307", "").translate(ing.LATIN_FOLD)
        return {
            t for t in re.findall(r"[a-z]+", s)
            if len(t) >= 2 and t not in ing.TR_CORROB_STOP
        }

    def overlap(verse_tokens: set[str], hadith_tokens: set[str]) -> list[str]:
        out: set[str] = set()
        for vt in verse_tokens:
            for ht in hadith_tokens:
                if vt == ht:
                    out.add(vt)
                elif len(vt) >= 4 and len(ht) >= 4 and (
                    vt.startswith(ht) or ht.startswith(vt)
                ):
                    out.add(vt)
        return sorted(out)

    verse = verses.get(target_key, {})
    return {
        "en": overlap(tokens_en(verse.get("en", "")), tokens_en(hadith.get("englishText", ""))),
        "tr": overlap(tokens_tr(verse.get("tr", "")), tokens_tr(hadith.get("turkishText", ""))),
    }


def audit_cross_verification(
    hadiths: list[dict],
    headings: dict[str, dict],
    matcher: ing.VerseMatcher,
    base_nodes: dict[str, dict],
    verses: dict[str, dict],
) -> dict:
    checked = 0
    issues: list[dict] = []
    legacy_semantic: list[dict] = []
    matched_edition_counts: Counter[str] = Counter()
    explicit_passed = 0
    semantic_passed = 0
    for hadith in hadiths:
        links = [l for l in hadith.get("links", []) if l.get("kind") in AYAH_KINDS]
        cv_links = [l for l in links if l.get("verificationStatus") == "cross_verified"]
        if not cv_links:
            continue
        heading = headings.get(str(hadith.get("hadithNo"))) if int(hadith.get("bookNo", 0)) == 65 else None
        editions = build_edition_refs(hadith, heading, matcher, base_nodes)
        for link in cv_links:
            checked += 1
            target = str(link.get("target", ""))
            parsed = TARGET_RE.fullmatch(target)
            problem = None
            node = base_nodes.get(target)
            if not parsed:
                problem = "target does not parse as a:surah:ayah"
            elif node is None:
                problem = "target node is missing from firmament-graph.json"
            elif node.get("type") != "ayah":
                problem = f"target node is not an ayah (type={node.get('type')!r})"
            else:
                surah, ayah = int(parsed.group(1)), int(parsed.group(2))
                if not matcher.valid_ayah(surah, ayah):
                    problem = "surah:ayah is outside the valid Quran range"
                elif f"{surah}:{ayah}" not in verses:
                    problem = "surah:ayah is missing from quran-verses.json"
            key = target[2:] if target.startswith("a:") else ""
            explicit_matched = sorted(lang for lang in ("ar", "tr", "en") if key in editions[lang])
            match_basis: dict[str, list[str]] = {}
            matched = list(explicit_matched)
            if problem is None:
                if explicit_matched:
                    explicit_passed += 1
                    match_basis["explicitOrHeading"] = explicit_matched
                else:
                    sem_editions: set[str] = set()
                    # Arabic quoted / shingled text match is an Arabic-edition match.
                    if key and ing.machine_link_match_info(
                        str(hadith.get("arabicText", "")),
                        str(hadith.get("chapterHeading", "")),
                        key,
                        matcher,
                    ):
                        sem_editions.add("ar")
                        match_basis["arabicQuotation"] = ["ar"]
                    sem = semantic_edition_overlap(hadith, key, verses)
                    for lang in ("tr", "en"):
                        if sem[lang]:
                            sem_editions.add(lang)
                            match_basis.setdefault("translationVocabulary", []).append(lang)
                    matched = sorted(set(matched) | sem_editions)
                    if matched:
                        semantic_passed += 1
                        legacy_semantic.append({
                            "hadithId": hadith.get("id"),
                            "hadithNo": hadith.get("hadithNo"),
                            "bookNo": hadith.get("bookNo"),
                            "target": target,
                            "kind": link.get("kind"),
                            "matchedEditions": matched,
                            "matchBasis": match_basis,
                            "semanticOverlap": sem,
                        })
                    else:
                        problem = "no explicit or semantic match in AR/TR/EN text or chapter heading"
            for lang in matched:
                matched_edition_counts[lang] += 1
            if problem is not None:
                issues.append({
                    "hadithId": hadith.get("id"),
                    "hadithNo": hadith.get("hadithNo"),
                    "bookNo": hadith.get("bookNo"),
                    "target": target,
                    "kind": link.get("kind"),
                    "problem": problem,
                    "matchedEditions": matched,
                })
    return {
        "checked": checked,
        "passed": checked - len(issues),
        "failed": len(issues),
        "explicitOrHeadingMatches": explicit_passed,
        "semanticFallbackMatches": semantic_passed,
        "matchedEditionCounts": dict(sorted(matched_edition_counts.items())),
        "legacyOrSemanticMatches": legacy_semantic,
        "issues": issues,
    }


def audit_short_generic(
    hadiths: list[dict],
    headings: dict[str, dict],
    matcher: ing.VerseMatcher,
    base_nodes: dict[str, dict],
    verses: dict[str, dict],
) -> dict:
    short_matches: list[dict] = []
    false_positive_candidates: list[dict] = []
    uncorroborated_non_short: list[dict] = []
    for hadith in hadiths:
        links = [l for l in hadith.get("links", []) if l.get("kind") in AYAH_KINDS]
        for link in links:
            if link.get("verificationStatus") != "machine_linked":
                continue
            target = str(link.get("target", ""))
            if not target.startswith("a:"):
                continue
            key = target[2:]
            details = ing.machine_link_match_info(
                str(hadith.get("arabicText", "")),
                str(hadith.get("chapterHeading", "")),
                key,
                matcher,
            )
            min_tokens = min((d["tokenCount"] for d in details), default=0)
            corroboration = ing.translation_corroboration(hadith, key, verses)
            is_short = min_tokens < SAFE_MIN_QUOTE_TOKENS
            entry = {
                "hadithId": hadith.get("id"),
                "hadithNo": hadith.get("hadithNo"),
                "bookNo": hadith.get("bookNo"),
                "target": target,
                "kind": link.get("kind"),
                "matchedTokens": min_tokens,
                "matches": details,
                "translationCorroborated": corroboration["corroborated"],
                "translationOverlap": {
                    "en": corroboration["enOverlap"],
                    "tr": corroboration["trOverlap"],
                },
            }
            if is_short:
                short_matches.append(entry)
                if not corroboration["corroborated"]:
                    false_positive_candidates.append({
                        **entry,
                        "reason": "matched_span_shorter_than_safe_token_threshold_and_no_TR_EN_corroboration",
                    })
            elif not corroboration["corroborated"]:
                uncorroborated_non_short.append(entry)
    short_matches.sort(key=lambda e: (e["bookNo"], e["hadithNo"], e["target"]))
    false_positive_candidates.sort(key=lambda e: (e["bookNo"], e["hadithNo"], e["target"]))
    uncorroborated_non_short.sort(key=lambda e: (e["bookNo"], e["hadithNo"], e["target"]))
    return {
        "safeTokenThreshold": SAFE_MIN_QUOTE_TOKENS,
        "rule": (
            "A machine_linked Arabic match is flagged as an obvious short/generic "
            "false positive when its matched span is shorter than the safe token "
            "threshold AND neither the Turkish nor English translation shares a "
            "significant vocabulary item with the target verse."
        ),
        "falsePositiveCandidates": false_positive_candidates,
        "shortMatches": short_matches,
        "uncorroboratedNonShortMatches": uncorroborated_non_short,
    }


RESOLVED_CITATION_PROVENANCE = ("cross_surah_citation", "same_surah_context")


def link_provenance(link: dict) -> str:
    provenance = str(link.get("provenance", "")).strip()
    if provenance:
        return provenance
    notes = f"{link.get('noteEn', '')} {link.get('noteTr', '')}"
    for marker in RESOLVED_CITATION_PROVENANCE:
        if marker in notes:
            return marker
    return ""


def audit_duplicates_and_conflicts(
    hadiths: list[dict],
    headings: dict[str, dict],
    matcher: ing.VerseMatcher,
    base_nodes: dict[str, dict],
) -> dict:
    # Duplicate detection is per canonical edge identity
    # (hadithId, ayahId, kind), so legitimate reuse of the same Qur'anic
    # quotation across distinct narrations is not flagged as a duplicate.
    edge_occurrences: dict[tuple[str, str, str], list[dict]] = defaultdict(list)
    chapter_conflicts: list[dict] = []
    provenance_counts: Counter[str] = Counter()
    resolved_provenance_counts: Counter[str] = Counter()
    for hadith in hadiths:
        links = [l for l in hadith.get("links", []) if l.get("kind") in AYAH_KINDS]
        heading = headings.get(str(hadith.get("hadithNo"))) if int(hadith.get("bookNo", 0)) == 65 else None
        ctx = None
        if heading:
            ctx = ing.resolve_heading_context(
                str(heading.get("ar", "")),
                str(heading.get("en", "")),
                matcher,
                base_nodes,
            )
        for link in links:
            provenance = link_provenance(link)
            if provenance:
                provenance_counts[provenance] += 1
            if link.get("verificationStatus") != "machine_linked":
                continue
            target = str(link.get("target", ""))
            if not target.startswith("a:"):
                continue
            key = target[2:]
            details = ing.machine_link_match_info(
                str(hadith.get("arabicText", "")),
                str(hadith.get("chapterHeading", "")),
                key,
                matcher,
            )
            # Use the strongest/primary rule span for duplicate/conflict diagnostics.
            primary = None
            if details:
                quote_details = [d for d in details if d["source"] == "quote"]
                if quote_details:
                    primary = min(quote_details, key=lambda d: (d["tokenCount"], d["matchKind"], d["spanText"]))
                else:
                    primary = min(details, key=lambda d: (d["tokenCount"], d["matchKind"], d["spanText"]))
            edge_occurrences[(str(hadith.get("id", "")), target, str(link.get("kind", "")))].append({
                "hadithNo": hadith.get("hadithNo"),
                "bookNo": hadith.get("bookNo"),
                "target": target,
                "kind": link.get("kind"),
                "verificationStatus": link.get("verificationStatus"),
                "ruleSource": primary["source"] if primary else "unknown",
                "matchKind": primary["matchKind"] if primary else "unknown",
                "matchedArabicSpan": primary["spanText"] if primary else "",
                "matchedTokens": primary["tokenCount"] if primary else 0,
            })
            if ctx and ctx["targets"] and key not in ctx["targets"]:
                if provenance in RESOLVED_CITATION_PROVENANCE:
                    resolved_provenance_counts[provenance] += 1
                    continue
                chapter_conflicts.append({
                    "hadithNo": hadith.get("hadithNo"),
                    "target": target,
                    "kind": link.get("kind"),
                    "ruleSource": primary["source"] if primary else "unknown",
                    "alreadyLinkedOtherTargets": [
                        str(l.get("target"))
                        for l in links
                        if str(l.get("target")) != target
                    ],
                    "babContextMode": ctx["mode"],
                    "babContextTargets": [f"a:{k}" for k in ctx["targets"]],
                    "babHeadingEn": str(heading.get("en", "")) if heading else "",
                })
    duplicate_groups = []
    for (hadith_id, target, kind), occurrences in edge_occurrences.items():
        if len(occurrences) > 1:
            statuses = sorted({str(o.get("verificationStatus", "")) for o in occurrences})
            duplicate_groups.append({
                "hadithId": hadith_id,
                "hadithNo": occurrences[0].get("hadithNo"),
                "bookNo": occurrences[0].get("bookNo"),
                "target": target,
                "kind": kind,
                "count": len(occurrences),
                "verificationStatuses": statuses,
                "ruleSource": occurrences[0].get("ruleSource"),
                "matchKind": occurrences[0].get("matchKind"),
                "matchedArabicSpan": occurrences[0].get("matchedArabicSpan"),
                "matchedTokens": occurrences[0].get("matchedTokens"),
            })
    duplicate_groups.sort(key=lambda g: (g["bookNo"] or 0, g["hadithNo"] or 0, g["target"], g["kind"]))
    chapter_conflicts.sort(key=lambda e: (e["hadithNo"], e["target"]))
    return {
        "duplicateRuleGroups": duplicate_groups,
        "chapterContextConflicts": chapter_conflicts,
        "provenanceCounts": dict(sorted(provenance_counts.items())),
        "resolvedProvenanceCounts": dict(sorted(resolved_provenance_counts.items())),
    }


def audit_unlinked_tafsir(
    hadiths: list[dict],
    headings: dict[str, dict],
    matcher: ing.VerseMatcher,
    base_nodes: dict[str, dict],
) -> dict:
    groups: dict[tuple[str, str], dict] = {}
    unlinked_count = 0
    for hadith in hadiths:
        if int(hadith.get("bookNo", 0)) != 65 or hadith.get("_origin") != "automated":
            continue
        links = [l for l in hadith.get("links", []) if l.get("kind") in AYAH_KINDS]
        if links:
            continue
        unlinked_count += 1
        num = int(hadith["hadithNo"])
        heading = headings.get(str(num), {})
        ar = str(heading.get("ar", "")).strip()
        en = str(heading.get("en", "")).strip()
        key = (ar, en)
        group = groups.setdefault(key, {
            "chapterHeadingAr": ar,
            "chapterHeadingEn": en,
            "hadithNos": [],
        })
        group["hadithNos"].append(num)
    out_groups = []
    for group in groups.values():
        nums = sorted(group["hadithNos"])
        ctx = ing.resolve_heading_context(
            group["chapterHeadingAr"],
            group["chapterHeadingEn"],
            matcher,
            base_nodes,
        )
        out_groups.append({
            "chapterHeadingAr": group["chapterHeadingAr"],
            "chapterHeadingEn": group["chapterHeadingEn"],
            "hadithNos": nums,
            "count": len(nums),
            "resolvedContext": ctx,
            "recoverableFromHeading": bool(ctx["targets"]) and len(ctx["targets"]) <= 3,
        })
    out_groups.sort(key=lambda g: (g["hadithNos"][0] if g["hadithNos"] else 0, g["chapterHeadingEn"]))
    return {
        "unlinkedCount": unlinked_count,
        "groupCount": len(out_groups),
        "groups": out_groups,
    }


def build_report() -> dict:
    manifest, seed, hadiths, chapters = load_effective_hadiths()
    verses = load_json(VERSES_PATH)
    graph = load_json(BASE_GRAPH_PATH)
    matcher = ing.VerseMatcher(verses, graph)
    base_nodes = {n["id"]: n for n in graph["nodes"]}
    headings = chapters.get("headings", {})

    status_counts: Counter[str] = Counter()
    by_book: dict[str, Counter[str]] = defaultdict(Counter)
    by_kind: dict[str, Counter[str]] = defaultdict(Counter)
    automated_asbab = 0
    automated_edges = 0
    for hadith in hadiths:
        for link in hadith.get("links", []):
            kind = str(link.get("kind", ""))
            if kind not in AYAH_KINDS:
                continue
            status = str(link.get("verificationStatus", ""))
            status_counts[status] += 1
            by_book[str(hadith.get("bookNo"))][status] += 1
            by_kind[kind][status] += 1
            if kind == "asbab_nuzul" and status != "curated":
                automated_asbab += 1
            if status in AUTOMATED_STATUSES:
                automated_edges += 1

    report = {
        "schemaVersion": 1,
        "generatedBy": "scripts/audit_hadith_links.py",
        "scope": {
            "collection": manifest.get("collection"),
            "sourceCommit": manifest.get("source", {}).get("commit"),
            "chapterHeadingsSource": chapters.get("source", {}),
            "hadithCount": len(hadiths),
            "curatedSeedCount": len(seed.get("hadiths", [])),
            "automatedCount": sum(1 for h in hadiths if h.get("_origin") == "automated"),
            "automatedAyahEdgeCount": automated_edges,
            "automatedAsbabNuzulCount": automated_asbab,
        },
        "summary": {
            "verificationCounts": {
                "curated": status_counts.get("curated", 0),
                "cross_verified": status_counts.get("cross_verified", 0),
                "machine_linked": status_counts.get("machine_linked", 0),
            },
            "byBook": {
                book: {
                    "curated": counts.get("curated", 0),
                    "cross_verified": counts.get("cross_verified", 0),
                    "machine_linked": counts.get("machine_linked", 0),
                }
                for book, counts in sorted(by_book.items(), key=lambda kv: int(kv[0]))
            },
            "byKind": {
                kind: {
                    "curated": counts.get("curated", 0),
                    "cross_verified": counts.get("cross_verified", 0),
                    "machine_linked": counts.get("machine_linked", 0),
                }
                for kind, counts in sorted(by_kind.items())
            },
            "refinementPolicy": {
                "safeMinQuoteTokens": SAFE_MIN_QUOTE_TOKENS,
                "pruneRule": (
                    "Prune a machine_linked edge when its Arabic match span has fewer "
                    "than 4 tokens and neither TR nor EN translation corroborates it."
                ),
                "upgradeRule": (
                    "Promote machine_linked to cross_verified when a TR/EN text citation "
                    "or a TR/EN chapter (bab) heading explicitly cites the same surah:ayah."
                ),
                "recoveryRule": (
                    "Recover Book 65 (Tafsir) links with zero ayah links strictly from an "
                    "unambiguous chapter-heading verse context, always as cross_verified "
                    "with explains kind; never infer asbab_nuzul automatically."
                ),
            },
        },
        "shortGenericQuotes": audit_short_generic(
            hadiths, headings, matcher, base_nodes, verses
        ),
        "duplicateOrConflictingLinks": audit_duplicates_and_conflicts(
            hadiths, headings, matcher, base_nodes
        ),
        "unlinkedTafsir": audit_unlinked_tafsir(
            hadiths, headings, matcher, base_nodes
        ),
        "crossVerification": audit_cross_verification(
            hadiths, headings, matcher, base_nodes, verses
        ),
    }
    return report


def main() -> int:
    parser = argparse.ArgumentParser(description="Audit automated ayah-hadith links deterministically.")
    parser.add_argument("--out", default="", help="Optional path to write the JSON report instead of stdout.")
    parser.add_argument("--check", action="store_true", help="Exit non-zero when cross-verification issues exist.")
    args = parser.parse_args()

    report = build_report()
    payload = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    if args.out:
        out_path = Path(args.out)
        if not out_path.is_absolute():
            out_path = ROOT / out_path
        out_path.parent.mkdir(parents=True, exist_ok=True)
        out_path.write_text(payload, encoding="utf-8")
        summary = report["summary"]["verificationCounts"]
        print(
            f"Wrote {out_path.relative_to(ROOT) if out_path.is_relative_to(ROOT) else out_path}: "
            f"curated={summary['curated']}, cross_verified={summary['cross_verified']}, "
            f"machine_linked={summary['machine_linked']}, "
            f"short_fp_candidates={len(report['shortGenericQuotes']['falsePositiveCandidates'])}, "
            f"duplicate_groups={len(report['duplicateOrConflictingLinks']['duplicateRuleGroups'])}, "
            f"unlinked_tafsir={report['unlinkedTafsir']['unlinkedCount']}, "
            f"cross_verified_issues={report['crossVerification']['failed']}"
        )
    else:
        sys.stdout.write(payload)
    if args.check and report["crossVerification"]["failed"] > 0:
        return 1
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
