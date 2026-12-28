# User Guide / Kullanım Kılavuzu

A plain-language guide to exploring the **Quran Firmament** in Turkish and English.  
**Live app:** [quranmap.farukozdemir.com](https://quranmap.farukozdemir.com)

---

## 1. The 3D Firmament / 3B Gök Kubbe

**EN:** The scene is a navigable 3D "firmament". The Qur'an lives on the inner rings, while Sahih al-Bukhari narrations orbit on a dedicated outer ring. Click any marker to open its Inspector with text, translations, roots, linked verses, hadiths, isnad and verification badges. The `?` button opens the in-app **Guide & Methodology** modal at any time.

**TR:** Sahne gezilebilir bir 3B "gök kubbe"dir. Kur'an iç halkalarda, Sahih-i Buhârî rivayetleri ise ayrı bir dış yörünge halkasında durur. Metin, meal, kökler, bağlı ayetler, hadisler, isnad ve doğrulama rozetleri için herhangi bir işarete tıklayın. `?` düğmesi uygulama içi **Rehber & Metodoloji** penceresini açar.

### Marker legend / İşaret rehberi

| Marker | Appearance | Meaning / Anlamı |
| --- | --- | --- |
| **Ayah (Meccan)** | 8-pointed gold star | Kur'an ayeti — Mekkî sure |
| **Ayah (Medinan)** | 8-pointed sky-blue star | Kur'an ayeti — Medenî sure |
| **Hadith (Sahih)** | Subtle emerald dot on the outer ring | Sahih hadis (Sahih-i Buhârî) |
| **Hadith (Muallaq)** | Subtle amber dot on the outer ring | Muʿallaq hadis — açık kopukluk içeren sened |
| **Narrator** | Violet hollow ring (beyond the hadith band) | Râvi — isnad zinciri (only visible when isnad chains are enabled) |
| **Other entities** | Soft coloured luminous dots | Peygamber/şahıs, kavim, mekân, kıssa, kavram ve Arapça kökler |

The footer bar summarizes the same legend live. Narrator rings appear only after **Show Isnad Chains** is enabled; in 3D only a bounded LOD subset is drawn (selected hadith chain, active Connect path, or selected generation, max 32 narrators / 48 isnad arcs). The full chain is always available in the Inspector.

Alt bilgi çubuğu aynı lejantı canlı özetler. Râvi halkaları yalnızca **İsnad Zincirlerini Göster** açıldığında görünür; 3B'de sınırlı bir LOD alt kümesi çizilir (seçili hadis zinciri, aktif Connect yolu veya seçili tabaka; en fazla 32 râvi / 48 isnad yayı). Tam zincir her zaman Inspector'da bulunur.

---

## 2. Controls / Kontroller

| Action | Control |
| --- | --- |
| Orbit / Döndür | **Left-drag** (Sol tık + sürükle) |
| Zoom / Yakınlaştır | **Scroll** (Tekerlek) |
| Pan / Kaydır | **Right-drag** (Sağ tık + sürükle) |
| Inspect / İncele | **Click** a star (Tıkla) |
| History back / forward | **Alt + ← / →** (Geçmişte geri / ileri) |
| Close modal / journey | **Esc** |

Touch devices support drag-to-orbit, pinch-to-zoom and tap-to-inspect.

---

## 3. Three layouts / Üç 3D yerleşim

Switch instantly from the top-bar segmented control:

1. **Rings / Halkalar — Firmament Rings (Gök Kubbe Halkaları):** concentric Meccan (gold) and Medinan (blue) surah rings with the Qur'anic core at the centre and the hadith band on the outside.
2. **Spiral / Sarmal — Revelation Spiral (Nüzul Sarmalı):** a chronological spiral following revelation order (nuzul) from 1 to 114.
3. **Sphere / Küre — Constellation Sphere (Takımyıldızı Küre):** a spherical network highlighting concept, root and story relationships.

---

## 4. Guided Journeys / Rehber Yolculuklar

Guided journeys fly the camera through verified stations and open their supporting cards.

- **Sîret Yolu (610–632) / Prophetic Journey:** seven chronological milestones from the First Revelation (Hira, 610) to the Completion of the Religion (Farewell Pilgrimage, Arafat, 632), bridging the Meccan gold ring and the Medinan blue ring. Anchors: 96:1 → 26:214/15:94 → 17:1 → 9:40 → 2:144 → 8:9/3:123 → 5:3. Each station surfaces its supporting Sahih al-Bukhari narrations.
- **Nübüvvet Silsilesi / Prophetic Lineage:** from Adam to Muhammad through the prophetic chain (Connect journey).
- **Rahmet Kökü (ر-ح-م) / The Root of Mercy:** the mercy-root and Basmala network.
- **Mûsâ'dan Îsâ'ya / Moses to Jesus:** Moses to Jesus and the path of spiritual wisdom.
- **Yûsuf'un Sabrından Tevekkül ve Zikir'e / From Joseph's Patience to Trust & Remembrance.**
- **Âyetü'l-Kürsî (2:255) → İhlâs (112:1) / Ayat al-Kursi to Al-Ikhlas.**
- **Quick pills in the bottom bar:** `Sebeb-i Nüzul: Mâide 5:3` flies to 5:3 and opens its Asbab al-Nuzul card; `Salât → Mağfiret` traces the Connect path with inline evidence verses (3:135, 4:110, 39:53) and supporting hadiths.

Journey controls: **← / →** for steps, **Esc** to close. Required evidence layers are enabled automatically before a journey starts.

---

## 5. Search syntax / Arama sözdizimi

The omni-search bar understands references, names, roots and natural-language smart queries:

| Query type | Examples | Result |
| --- | --- | --- |
| Surah:Ayah | `2:255`, `5:3`, `2:238` | Flies to the ayah and opens its Inspector |
| Hadith number | `Buhari 8`, `Bukhari 45`, `Buhari 4810` | Opens that Sahih al-Bukhari narration |
| Hadith browse | `buhari`, `hadis`, `Bukhari` | Highlights the hadith layer / representative narrations |
| Concept | `rahmet`, `tövbe`, `mercy` | Finds thematic concept nodes |
| Arabic root | `رحم` | Finds the Arabic root and its occurrences |
| Smart query | `Namazı açıklayan hadisler`, `Hadiths explaining prayer`, `Buhari'nin 2:255 ile bağlantısı`, `Bukhari links to 2:255` | Parses intent and highlights matching nodes in 3D |
| Full text | Turkish / English / Arabic phrases | Searches verse translations and hadith texts |

Search is available in both **TR** and **EN** interface modes, and the search placeholder/examples adapt to the language.

---

## 6. Book Explorer & Book isolation

- **Book Filter:** choose a single Bukhari book to highlight only its hadiths in 3D; unrelated stars dim smoothly.
- **Isolate Linked Verses:** keep the ayah/person/concept nodes directly linked to the selected book bright in 3D.
- **Book Explorer:** browse a book's narrations in `hadithNo` order, paginated; only that book's text chunk is fetched, once, on demand. Clicking a narration flies the camera to its star and opens the Inspector.

---

## 7. Connect & path modes / Bağ Kur ve yol modları

**Connect** finds a path between two nodes. Every path is built on the **Quranic backbone** (ayahs, concepts, roots, figures, places, stories); hadiths are never steps of the main path — they appear as supplementary bayan/application cards attached to the verse steps.

- **Concise / Özet Omurga:** draws a short concept backbone; direct concept-to-concept steps expand clickable inline **Evidence Ayahs / Dayanak Ayetler** parsed from edge labels and shared ayah connections.
- **Verse-Rich / Ayetli Yol:** routes the path through actual ayah nodes and automatically surfaces their linked Sahih al-Bukhari narrations.

Cards are always ordered by evidence hierarchy: **Asbab al-Nuzul (curated only) → Explains/Tefsir (Book 65) → Confirms/Corroboration → supplementary hadiths**. Asbab al-Nuzul and hadith cards are context, not steps of the main path.

Examples:
- `Salât (Namaz, Duâ, Zikir) → Mağfiret`: `c:salat_dua` → `c:maghfirah`
- `Bakara 2:238 → Bakara 2:255`: `a:2:238` → `a:2:255`

---

## 8. Compact mode, layout and language tips

- Use the **search bar**, **Layers & Filters** and **Connect** drawers from the top toolbar.
- Toggle **TR / EN** at any time; graph names, guides, verification badges and links update together.
- The `?` Guide modal has five tabs: Overview & 3D UI, Methodology, Verification, Search & Connect, and Sources & Credits — the last one contains report-issue, wiki and contact links.
- Keyboard: `Alt + ←/→` history, `←/→` journey steps, `Esc` closes any overlay.
