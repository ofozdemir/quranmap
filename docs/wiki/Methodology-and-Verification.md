# Methodology & Verification / Yöntem ve Doğrulama

How the Quran Firmament builds links, labels their trust level, and audits the hadith layer.

---

## 1. Two-layer knowledge model

The graph is built in two transparent layers:

1. **Qur'anic backbone:** 114 surahs, 6,236 ayahs, Arabic roots, thematic concepts, prophets/figures, nations, places and stories. All pathfinding and exploration starts here.
2. **Hadith & isnad layer:** 3,661 Sahih al-Bukhari narrations across 22 books, plus 2,077 narrators. Hadiths attach to the Qur'anic backbone as supporting `explains` / `confirms` / `related_concept` links and `asbab_nuzul` context (curated only).

---

## 2. How each link family is constructed

### Ayah ↔ Ayah (`Müteşâbihât` / cross-references)

All 6,236 ayahs are compared over shared Arabic three-letter roots and semantic similarity scores. Pairs with a high overlap score are connected in the `Müteşâbihât` / cross-reference layer. The layer is pure Qur'an-to-Qur'an and is driven by the morphology (`scripts/quran_morphology` pipeline inside `build_quran_graph.py`) and ontology scripts.

### Ayah ↔ Root / Concept / Person / Place / Story / Nation

A structural ontology map links each ayah to Arabic roots, thematic concepts, prophets and figures, places, nations and stories. These edges form the core of Quranic exploration and Connect pathfinding. Root edges derive from Quranic Arabic Corpus morphology; concept/entity edges come from a curated ontology in `scripts/quran_ontology.py` and `scripts/build_quran_graph.py`.

### Ayah ↔ Hadith

Constructed deterministically from the pinned [Fawaz Ahmed Hadith API](https://github.com/fawazahmed0/hadith-api) editions (commit `df57907be35291c91ad6a6691180e22ca9920784`, Arabic/Turkish/English):

- **Explicit citations:** `surah:ayah` references parsed from Arabic/Turkish/English text (e.g. `(8.24)`, `Bakara 255`, `Surah al-Baqarah 255`) become `cross_verified`.
- **Book 65 (Tafsir) chapter headings:** unambiguous bab headings from `scripts/hadith/chapters.json` (pinned revision + SHA-256) supply verse context. Book 65 narrations link as `explains`; other books link as `confirms`.
- **Normalized Arabic quotation matches:** automated matches must pass strict length (≥ 4 words) and multilingual corroboration thresholds; they are `machine_linked` unless upgraded during audit.
- **Concepts/persons:** Book 60 (Prophets) links to existing `person` nodes and Books 80/97 link to existing `concept` nodes via `related_concept`, only when names/phrases are unambiguous across languages (Arabic + translation corroboration).
- **No speculative filling:** narrators are extracted only from names explicitly present in the Arabic isnad text; missing links are marked `complete: false` / `muʿallaq` with an explicit gap. No narrator or text is invented.

---

## 3. Verification badges

Every `asbab_nuzul`, `explains`, `confirms` edge carries a `verificationStatus` badge in the Inspector:

| Badge | Meaning |
| --- | --- |
| **`curated`** | Hand-verified curated seed link backed by classical commentary/tahqiq references (e.g. Fath al-Bari, Tecrid-i Sarih). **All** Asbab al-Nuzul entries are curated. Currently 13 curated ayah links and 63 curated narrator seeds are preserved untouched across waves. |
| **`cross_verified`** | Produced by the automated pipeline but corroborated by explicit `surah:ayah` citations or unambiguous Book 65 chapter headings, and validated against a real Quranic node and at least one AR/TR/EN edition. Currently the dominant verified class in the hadith layer. |
| **`machine_linked`** | Automated normalized Arabic quotation match that passed strict length/corroboration thresholds. Short or weak false positives are audited and pruned. |

Badges exist for transparency: a hand-checked link and an automated match are never visually conflated.

---

## 4. Asbab al-Nuzul non-inference policy

**Asbab al-nuzul is never generated automatically.** It is a classical discipline requiring narration criticism and scholarly context; a text match alone is not sufficient. Therefore:

- `asbab_nuzul` edges exist **only** in the curated seed (`scripts/hadith/bukhari-seed.json`), backed by classical references.
- Automated ingestion only ever emits `explains`, `confirms`, or `related_concept`.
- Audit reports verify `asbab_nuzul` counts remain unchanged and that automatic `asbab_nuzul = 0`.
- In the interface, Asbab al-Nuzul cards are ranked first (`asbab_nuzul → explains → confirms`) and are labeled as context, **not** a step of the main Connect path.

---

## 5. Book 65 (Tafsir) bab recovery

Sahih al-Bukhari's Book 65 (Prophetic Commentary on the Qur'an, 497 narrations) often names the verse only in its chapter (bab) heading, not in the narration body. To avoid losing genuine links without inventing new ones:

- `scripts/hadith/chapters.json` pins Arabic and English bab headings for all 497 Book 65 narrations from a fixed repository revision with SHA-256 verification.
- Only **unambiguous** bab-heading verse contexts are recovered, always as `cross_verified` and always as `explains`.
- The Phase 18 pass recovered **199 links across 197 narrations** (two narrations carry an explicit two-verse range), reducing Book 65 narrations with no verse link from 212 to 15 (the remaining 15 have no verse context in their bab).
- `machine_linked` links validated by an explicit `surah:ayah` citation in Turkish/English text or bab heading were upgraded to `cross_verified` (65 effective links: 62 from Book 65 + 3 from Book 1).
- One weak false positive (Bukhari 4692 → 37:12, a generic 3-word quotation without translation support) was pruned.

---

## 6. Phase 18 / Phase 21 audit pipeline

`scripts/audit_hadith_links.py` deterministically audits all automated `explains` / `confirms` edges in the effective merged layer (curated seed takes priority) and writes `scripts/hadith/link-audit-report.json`. `--check` exits non-zero on cross-verification/audit failures.

Report sections:

1. **Short / generic Arabic quotation false-positive candidates** — quotations under 4 words without TR/EN translation support.
2. **Duplicate or bab-context-conflicting auto links** — checked against the canonical edge identity `(hadithId, ayahId, kind)`.
3. **Book 65 narrations without a verse link**, grouped by bab heading.
4. **`cross_verified` integrity check** — every link resolves to a valid `a:surah:ayah` node and matches at least one AR/TR/EN edition.

### Phase 18 outcome

- `machine_linked` links validated by explicit TR/EN or bab-heading citations upgraded to `cross_verified`; weak false positives pruned.
- Book 65 bab-heading recovery added 199 `cross_verified` `explains` links.
- `curated = 13` unchanged; automatic `asbab_nuzul = 0`.
- Verification distribution moved to `curated = 13`, `cross_verified = 794`, `machine_linked = 110` (915 total ayah links; 6,796 hadith-layer edges).

### Phase 21 outcome (resolving audit flags)

- **Canonical automatic edge deduplication:** automated links are deduplicated by `(hadithId, ayahId, kind)`; when the same edge is generated more than once, the highest `verificationStatus` (`curated > cross_verified > machine_linked`) is kept. The audit now flags genuine canonical duplicates rather than distinct narrations sharing a quotation. Duplicate groups: **20 → 0**.
- **Bab-context conflicts:** 47 flagged `machine_linked` links in Book 65 were reviewed. Two weak short-match links were pruned (Bukhari 4955 → 96:3 and 4956 → 96:4). Legitimate cross-surah citations (21 edges) were annotated with source note `cross_surah_citation`, and valid same-surah context citations (24 edges) with `same_surah_context`; the audit recognises these sourced citations as intentional. Context conflicts: **47 → 0**.
- **Before → after:** duplicates **20 → 0**, context conflicts **47 → 0**; `curated = 13` unchanged, `cross_verified = 794` unchanged, `machine_linked = 110 → 108`; automatic `asbab_nuzul = 0`; total ayah links 917 → 915; hadith-layer edges 6,798 → 6,796. Curated seed records and `asbab_nuzul` labels were untouched.
- **Verification command:**
  ```bash
  python scripts/audit_hadith_links.py --out scripts/hadith/link-audit-report.json --check
  python scripts/build_hadith_layer.py --check
  ```
  Expected: **0 duplicates, 0 context conflicts, 794/794 cross-verified integrity**.

### Wave 4 (current corpus)

After the Phase 22 Wave 4 ingestion (3661 narrations / 22 books), the audit reports **0 short false positives, 0 duplicates, 0 context conflicts, and 885/885 `cross_verified` integrity** (distribution: `curated = 13`, `cross_verified = 885`, `machine_linked = 123`; 2,077 narrators; 127 muʿallaq narrations). Curated seed records, `asbab_nuzul` labels and earlier wave outputs remain byte-for-byte unchanged.

---

## 7. Evidence ordering everywhere

Inspector cards and Connect cards always present hadith evidence in the same hierarchy:

1. **Asbab al-Nuzul** — occasion/context (curated only)
2. **Explains (Tafsir)** — `explains` edge (Book 65)
3. **Confirms (Corroboration)** — `confirms` edge (other books)

Asbab and supplementary hadiths are always non-path context; the main path stays on the Quranic backbone.

---

## 8. How to report a correction

If you find a link error, missing translation, or have an asbab al-nuzul suggestion with a scholarly source, please use the structured [Data / Link Correction template](https://github.com/ofozdemir/quranmap/issues/new/choose). Include `surah:ayah`, `Bukhari X`, current vs. expected, and a source/reference.
