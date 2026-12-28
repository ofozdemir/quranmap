# Quran Firmament — Kuran Gök Kubbesi

**Live demo:** [quranmap.farukozdemir.com](https://quranmap.farukozdemir.com)  
**Repository:** [github.com/ofozdemir/quranmap](https://github.com/ofozdemir/quranmap)  
**Issues & feedback:** [Open an issue](https://github.com/ofozdemir/quranmap/issues/new/choose)

Quran Firmament is an interactive 3D atlas of the Qur'an: **114 surahs**, **6,236 ayahs**, Arabic root morphology, prophets, nations, stories, places, thematic concepts, and **Sahih al-Bukhari** narrations with their isnad chains. It is built for exploration and study — not as a fatwa or definitive tafsir authority.

---

## Quran-first epistemology

The atlas is deliberately organized around the Qur'an as the primary structure:

1. **Ayahs are the backbone.** The 6,236 verses sit on the inner firmament rings as eight-pointed stars — gold for Meccan, sky-blue for Medinan.
2. **Qur'anic relationships come next.** Ayah ↔ ayah (`Müteşâbihât`), ayah ↔ root/concept, and ayah ↔ person/place/story links form the Quranic ontology.
3. **Hadiths are supplementary bayan.** Sahih al-Bukhari narrations orbit on a dedicated outer ring as subtle emerald/amber dots. They explain (`explains`) or confirm (`confirms`) verses, and appear as supporting cards — they are never steps of the main path.
4. **Asbab al-nuzul is never machine-inferred.** Occasion-of-revelation links exist only as hand-curated entries backed by classical references.
5. **Every link is transparent.** Inspector cards show a verification badge: `curated`, `cross_verified`, or `machine_linked`.

---

## Current corpus at a glance

| Entity | Count |
| --- | ---: |
| Total stars / nodes | **12,257** |
| Total edges / links | **19,747** |
| Sahih al-Bukhari narrations | **3,661** |
| Bukhari books ingested | **22** |
| Narrators (isnad) | **2,077** |
| Qur'anic ayahs | 6,236 |
| Surahs | 114 |

The 12,257 stars combine the 6,519-node Qur'anic graph (6,236 ayahs + 114 surahs + prophets, nations, places, stories, concepts, roots) with 3,661 hadith nodes and 2,077 narrator nodes. Hadith text is loaded lazily per book; the initial payload stays compact.

---

## Quick navigation

- [User Guide](https://github.com/ofozdemir/quranmap/wiki/User-Guide) — 3D interface, marker legend, controls, Rings layout, journeys, search syntax and Connect modes (TR/EN).
- [Methodology & Verification](https://github.com/ofozdemir/quranmap/wiki/Methodology-and-Verification) — how links are constructed, what each badge means, asbab al-nuzul policy, Book 65 bab recovery and the Phase 18/21 audit pipeline.
- [Technical Architecture](https://github.com/ofozdemir/quranmap/wiki/Technical-Architecture) — Next.js/Three.js stack, GLSL shaders, schema v2 payload, lazy book chunks, narrator separation, deterministic Python pipeline and Quran-first pathfinding.
- [Feedback & issue templates](https://github.com/ofozdemir/quranmap/issues/new/choose) — report a data/link correction, a bug, or a feature idea.
- [Alternative contact form](https://farukozdemir.com/#iletisim) — for visitors who prefer not to use GitHub.

---

## Credits & sources

- **Qur'an text & translations:** Uthmani Arabic text, Turkish translation (Diyanet), English translation (Sahih International), Quranic Arabic Corpus morphology.
- **Hadith editions:** [Fawaz Ahmed Hadith API](https://github.com/fawazahmed0/hadith-api) (The Unlicense), pinned at commit [`df57907be35291c91ad6a6691180e22ca9920784`](https://github.com/fawazahmed0/hadith-api/tree/df57907be35291c91ad6a6691180e22ca9920784).
- **Project author:** Faruk Özdemir — [farukozdemir.com](https://farukozdemir.com).
