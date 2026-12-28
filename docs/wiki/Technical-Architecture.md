# Technical Architecture

Developer documentation for the Quran Firmament web app and deterministic data pipeline.

---

## 1. Stack overview

- **Framework:** Next.js `15` (App Router, React `19`), TypeScript `5.8`.
- **3D engine:** Three.js `0.176` with custom GLSL point shaders, arc/line geometry and bloom-free additive glow.
- **Styling:** Tailwind CSS v4.
- **Icons:** lucide-react.
- **Data:** Prebuilt static JSON served from `public/data/`; no database, no runtime API, no secrets required. Zero-config deploy on Vercel.
- **UI language:** Turkish (TR, default) and English (EN) via `src/lib/i18n.ts`, `src/lib/guideContent.ts` and locale-aware nodes (`nameTr` / `nameEn`).

Key client structure:

| File | Responsibility |
| --- | --- |
| `src/app/page.tsx` | Renders `QuranFirmamentApp` |
| `src/components/QuranFirmamentApp.tsx` | State, data loading, filters, search, Connect, journeys, guide, footer links |
| `src/components/FirmamentCanvas.tsx` | Three.js scene, permanent Rings layout, shaders, camera, labels, arcs |
| `src/components/GuideModal.tsx` + `src/lib/guideContent.ts` | `?` Guide & Methodology modal, bilingual content and issue/wiki/contact link section |
| `src/components/InspectorPanel.tsx`, `HadithInspector.tsx`, `NarratorInspector.tsx` | 2D evidence inspectors |
| `src/components/BookExplorer.tsx`, `FilterPanel.tsx`, `ConnectPanel.tsx`, `JourneyPlayer.tsx`, `SearchBar.tsx` | Feature panels |
| `src/lib/graphUtils.ts` | Search, shortest path, evidence-ayah expansion |
| `src/lib/hadith.ts` | Schema v2 merge/resolution, lazy loaders |
| `src/lib/journeys.ts` | Chronological Sîret journey definition and resolver |
| `src/lib/links.ts` | Shared external URLs (GitHub issues chooser, wiki, contact) |

---

## 2. 3D marker shaders & outer-ring architecture

`FirmamentCanvas.tsx` renders all nodes as a single `THREE.Points` buffer with per-vertex attributes (`aColor`, `aSize`, `aShape`, `aPulse`, `aAlpha`, `aHighlight`). The vertex shader scales point size by perspective distance, highlight boost, pulse and `uPixelRatio`; the fragment shader draws three marker families:

- **Shape 1 — Ayah:** an eight-pointed geometric rosette (two interlocked squares) computed as `0.56 + 0.4 * abs(cos(4.0 * angle))`, with core and rim highlights. Colours: Meccan `#f0c15a` (gold), Medinan `#5bc0f8` (sky blue).
- **Shape 2 — Narrator:** a hollow violet ring (`#c4b5fd`) with outer/inner smoothstep ring mask.
- **Shape 0 — Hadith & other nodes:** a minimal soft glowing dot. Hadiths use emerald `#34d399` (sahih) or amber `#fbbf24` (muʿallaq) and are rendered subtly by default; selected/highlighted/isolated hadiths brighten.

**Outer-ring separator:** Phase 24 moved all hadith nodes to a dedicated outer orbital band derived from the Quranic outer radius (guide rings at `×1.18`, `×1.245`, `×1.31`), with the faint narrator halo at `×1.405`. Quranic rings remain inner (`140` Meccan, `96` Medinan, `78` root shell, `44` prophet shell in the Rings layout). Edge styles are kind-specific (solid glowing arcs for `asbab_nuzul`/`explains`/`confirms`, dashed for `transmitted_to`, cooler blue for `related_concept`).

A single deterministic Rings (Gök Kubbe Halkaları) layout places every node into these concentric rings, with hadiths on the dedicated outer orbital band and narrators on the faint halo beyond it. Each node stores one `[x, y, z]` position.

**Isnad LOD:** `src/lib/narratorLod.ts` caps 3D narrator visibility to max 32 narrator nodes / 48 isnad arcs (selected hadith chain, selected narrator chains, active Connect path, or a chosen generation). Full chains remain in the 2D Inspector.

---

## 3. Data payload & loading strategy

### Base Quran graph

`public/data/firmament-graph.json` — 6,519 nodes / 10,620 edges (114 surahs, 6,236 ayahs, roots, concepts, persons, nations, places, stories, journeys). `public/data/quran-verses.json` holds Uthmani text + TR/EN translations.

### Compact schema v2 hadith meta

- `public/data/hadith/bukhari-meta.json` — **schema v2**, ~1.9 MB raw / **~304 KB gzipped** (Phase 22 Wave 4). It contains only what is needed to render and wire the hadith layer at startup:
  - shared note pool,
  - integer node references (`CompactNodeRef`),
  - positions rounded to 2 decimals,
  - derived degrees and chain ids reconstructed at runtime,
  - book names resolved via `books-index.json`.
- Repeated abstracts, aliases and book names were removed from the startup payload (Phase 15: 4.19 MB → 0.94 MB raw; down to ~1.9 MB raw / 304 KB gzip after adding Wave 4 books).

`src/lib/hadith.ts` fetches `bukhari-meta.json` and `books-index.json` at startup and merges them into the in-memory `FirmamentGraphData` (`mergeHadithMeta`).

### Lazy-loaded files

These are **not** requested at startup; they are fetched on first use and cached:

| File | Loaded when |
| --- | --- |
| `public/data/hadith/books-index.json` (~3.8 KB) | Startup (book names/counts mapping) |
| `public/data/hadith/books/*.json` (22 files) | First inspection/exploration of a book (`loadHadithBookTexts`) — text chunks land under `public/data/hadith/books/` (`01-revelation.json` … `97-tawhid.json`) |
| `public/data/hadith/bukhari-narrators.json` (~1.1 MB) | First narrator inspection (separated bios, reliability, death year, aliases, isnad matching forms) |
| `public/data/hadith/bukhari-search.json` (~9.8 MB) | First hadith full-text search (AR/TR/EN search index) |

Each book chunk is keyed by `bookNo` in `books-index.json` and requested only once per selected book, then cached in component state and the loader module.

---

## 4. Deterministic Python data pipeline

All data scripts live under `scripts/` and are idempotent/deterministic (re-running produces identical bytes).

### Pinned source

Fawaz Ahmed Hadith API, The Unlicense:
- Commit: **`df57907be35291c91ad6a6691180e22ca9920784`** (manifest `scripts/hadith/manifest.json`).
- Editions: `ara-bukhari`, `tur-bukhari`, `eng-bukhari` (1–7563 numbering scheme; only integer hadith numbers admitted).
- Raw API cache lives at `scripts/raw/hadith/` (gitignored); normalized raw book records under `scripts/hadith/books/` are versioned.

### Scripts

1. **`scripts/ingest_bukhari_books.py`** — downloads/reads pinned editions (or `--offline` cache) and deterministically produces normalized raw book records in `scripts/hadith/books/` for the configured waves (22 books). Skips API rows with empty Arabic text (e.g. 6075/6175 in Book 78, 5712/5775 in Book 76) rather than inventing text. Deduplicates automatic edges by `(hadithId, ayahId, kind)`, keeping the highest verification status.
2. **`scripts/build_hadith_layer.py`** — merges the curated seed (`scripts/hadith/bukhari-seed.json`) with ingested book records, generates:
   - `public/data/hadith/bukhari-meta.json` (schema v2),
   - `public/data/hadith/books/*.json` per-book text chunks,
   - `public/data/hadith/books-index.json`,
   - `public/data/hadith/bukhari-narrators.json`,
   - `public/data/hadith/bukhari-search.json`.
   `--check` validates determinism/consistency.
3. **`scripts/audit_hadith_links.py`** — Phase 18/21 determinism audit over effective automatic `explains`/`confirms` edges; writes `scripts/hadith/link-audit-report.json`; `--check` fails on integrity errors. Uses pinned Book 65 bab headings (`scripts/hadith/chapters.json`).
4. **`scripts/build_quran_graph.py`** — builds the Quranic graph (`public/data/firmament-graph.json`) and verse translations from raw Quran/morphology data + ontology modules (`quran_ontology.py`, `quran_surah_meta.py`). Does not touch the hadith layer.

Reproduction order:

```bash
python scripts/ingest_bukhari_books.py
python scripts/build_hadith_layer.py
python scripts/audit_hadith_links.py --out scripts/hadith/link-audit-report.json --check
npm.cmd run typecheck
npm.cmd run build
```

---

## 5. Quran-first Dijkstra pathfinding

`findShortestPath` in `src/lib/graphUtils.ts` uses Dijkstra over the active filtered graph with kind-aware costs. It enforces the epistemology directly in code:

- The **Quranic backbone** (ayah, concept, root, person, place, nation, story, surah) is preferred; direct non-ayah edges are penalised where an ayah-routed path exists.
- **Hadiths are excluded from the main path as steps.** `hadith ↔ concept` (`related_concept`) edges are never traversed as conceptual shortcuts; hadith nodes do not act as waypoints.
- **Supports two modes:** `concise` (short concept backbone with inline evidence ayahs expanded from edge labels/shared ayahs) and `verse-rich` (routes through ayah nodes and attaches their linked `explains`/`confirms` hadiths as supplementary cards).
- After the path is found, `attachSupplementaryHadiths` and `attachEvidenceAyahs` add supporting context without changing the path's step count.
- Journey rendering (`resolveSiretJourney`) resolves each milestone's strongest candidate ayah node present in the merged graph and attaches its top supporting hadiths (bounded per milestone).

---

## 6. In-app links & documentation

External links are centralized in `src/lib/links.ts`:

- Issue chooser: `https://github.com/ofozdemir/quranmap/issues/new/choose`
- Wiki: `https://github.com/ofozdemir/quranmap/wiki`
- Contact form: `https://farukozdemir.com/#iletisim`

They appear in the **Guide & Methodology modal → Sources & Credits** tab and the subtle bottom footer bar, with `target="_blank" rel="noopener noreferrer"` and localized labels in both TR and EN. The contact form is offered as a secondary option for non-GitHub users.

Issue templates live under `.github/ISSUE_TEMPLATE/`:

- `data-link-correction.yml` — ayah–hadith link errors, missing translations, asbab al-nuzul suggestions.
- `bug-report.yml` — 3D rendering, search, audio/UI, mobile bugs.
- `feature-request.yml` — new journeys, books, visualization ideas.
- `config.yml` — contact links to Wiki and contact form.

Wiki source mirror: `docs/wiki/` in the main repository.
