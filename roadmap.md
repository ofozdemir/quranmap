# Quran Firmament (Kuran Gök Kubbesi) — Geliştirme Yol Haritası

> The Anselm Project *Firmament* mimarisinden ilham alan, Kuran-ı Kerim'in 114 suresini, 6.236 ayetini, Arapça kök kelimelerini, peygamberlerini, kavimlerini, kıssalarını, mekânlarını ve tematik kavramlarını 3D etkileşimli yıldız haritası olarak sunan Next.js + Three.js web uygulaması.

---

## Faz 1: Altyapı, Roadmap & Kurulum
- [x] Proje kapsamı ve teknik mimari kararlarının netleştirilmesi
- [x] `roadmap.md` dosyasının oluşturulması
- [x] Node.js (LTS) kurulumu ve ortam doğrulaması
- [x] Next.js (App Router) + TypeScript + Tailwind CSS + Three.js / R3F proje iskeletinin kurulması
- [x] Vercel uyumlu konfigürasyon (`next.config`, fontlar, metadata, statik veri paketleme)

## Faz 2: Tam Kuran Verisi & Dilbilimsel Kök Çıkarımı
- [x] 114 Sure meta verilerinin (Arapça/TR/EN adlar, nüzul sırası, Mekkî/Medenî, cüz, ayet sayısı) hazırlanması
- [x] 6.236 Ayetin doğrulanmış Arapça (Uthmani/İmlaî), Türkçe meal ve İngilizce meal verilerinin indirilip birleştirilmesi
- [x] Ayet bazlı Arapça kök / lemma verilerinin (Quranic Arabic Corpus / açık morfoloji verisi) entegre edilmesi
- [x] Veri bütünlüğü doğrulama scripti (toplam 114 sure, 6.236 ayet, boş alan yok)

## Faz 3: Bilgi Grafı (Knowledge Graph) & 3D Kozmik Koordinat Motoru
- [x] Düğüm tipleri şemasının oluşturulması (`ayah`, `surah`, `prophet_person`, `nation`, `place`, `story`, `concept`, `root`)
- [x] Provenance / Kanıt katmanlarının tanımlanması:
  - `structural`: Sure, Cüz, Mekkî/Medenî yapısal bağlar
  - `linguistic`: Arapça kök ortaklığı (ör. ر-ح-م, ع-ل-م, ص-ب-ر, ح-م-د)
  - `narrative`: Peygamberler, şahıslar, kavimler, silsile, kıssalar ve mekânlar
  - `thematic`: Tematik kavramlar & klasik çapraz referanslar (Tevhid, Rahmet, Adalet, Kıyamet vb.)
- [x] Zenginleştirilmiş ontoloji ve ayet-kavram-şahıs-kıssa-mekân eşleştirme verisinin üretilmesi
- [x] Takma ad (Alias) arama indeksinin oluşturulması (Arapça/TR/EN adlar, `2:255`, `Ayetel Kürsi`, `Zünnûn` -> `Hz. Yunus` vb.)
- [x] 3D uzay düzeni koordinatlarının hesaplanması:
  - **Firmament Halkaları:** Dışta Mekkî & Medenî sure halkaları, içte Peygamber/Kavram/Kök/Kıssa çekirdeği
  - **Nüzul Sarmalı (Spiral):** 114 surenin nüzul sırasına göre galaktik sarmal dizilimi
  - **Takımyıldızı Küre (Constellation Sphere):** Tematik yakınlık kümelemesi

## Faz 4: 3D WebGL Gök Kubbe Motoru (60 FPS)
- [x] 6.236+ ayet ve yüzlerce ontoloji düğümü için `InstancedMesh` / özel GLSL shader yıldız render motoru
- [x] Katman bazlı renk paleti, parlaklık (bağlantı derecesine göre yıldız büyüklüğü) ve seçili/vurgulu parıltı efektleri
- [x] Arka plan derin uzay yıldız alanı, Mekkî/Medenî halka kılavuzları ve hover etiketleri
- [x] Seçili düğümün bağlı kenarlarının (edges) 3D uzayda kavisli/ışıklı yaylar (arcs) olarak çizilmesi
- [x] Akıcı kamera kontrolü (Orbit, Pan, Zoom, tıkla-uç animasyonu)

## Faz 5: Arayüz, Araçlar & Etkileşim
- [x] **Üst Arama Çubuğu (Omni-Search):** Sure:Ayet (`2:255`), Türkçe/İngilizce kelime, Arapça metin/kök ve takma ad araması
- [x] **Kanıt & Katman Filtre Paneli (Provenance Filters):** Düğüm tipleri, bağlantı katmanları, Mekkî/Medenî ve Sure filtreleri
- [x] **Sağ İnceleme Paneli (Inspector):** Ayetin Arapça metni, TR/EN mealleri, kök kelimeleri, bağlantılı tüm ayet/kavram/şahıslar (katmana göre gruplu)
- [x] **Connect (Bağ Kur / Yol Bul) Aracı:** İki düğüm (ör. `Hz. Âdem` → `Hz. Muhammed`, `Sabır` → `Tevekkül`, `Bakara 2:255` → `İhlas 112:1`) arasında BFS ile en anlamlı yolu bulup 3D uzayda adım adım canlandırma
- [x] **Hızlı Turlar / Örnek Yollar (Guided Journeys):** Tek tıkla örnek keşifler (Nübüvvet Silsilesi, Rahmet Kökü Ağı, Yusuf Kıssası, Ayetel Kürsi Bağlantıları)

## Faz 6: Çoklu Dil (TR / EN) & Görsel Cila
- [x] Tam Türkçe / İngilizce anlık dil geçişi + Arapça hat/tipografi (`Amiri` / `Noto Naskh Arabic`)
- [x] 3D görünüm modları arası akıcı animasyonlu geçiş (Firmament Halkaları ↔ Nüzul Sarmalı ↔ Küre)
- [x] Responsive tasarım, klavye kısayolları (`/` arama, `Esc` temizle) ve açılış rehberi / istatistik özeti

## Faz 7: Doğrulama & Vercel Dağıtım Hazırlığı
- [x] TypeScript tip kontrolü (`tsc --noEmit`) ve `next build` prodüksiyon derleme testi
- [x] Canlı sunucu & grafik/ayet veri bütünlüğü doğrulaması (6.236 ayet, Connect yolları, JSON uçları)
- [x] `README.md` (Vercel deploy adımları dahil) ve `roadmap.md` final işaretlemesi

## Faz 8: Akıllı Keşif, Müteşâbihât Çapraz Referans & Kök DNA (Yeni)
- [x] Sağ tuş pan takılmasının ve yanlış yıldız seçiminin giderilmesi (`FirmamentCanvas`)
- [x] Sağ inceleme panelinde (Inspector) gezinme geçmişi ve Geri / İleri butonları (`Alt + ←/→`)
- [x] **Özellik 1 — Müteşâbihât & Ayet Benzerliği (`crossref` katmanı):** 6.236 ayet arası TF-IDF Arapça kök benzerliğiyle 5.000+ çapraz referans bağlantısı
- [x] **Özellik 6 — Sure Kök DNA Parmak İzi & 1.651 Kök İndeksi:** Her sure için SVG radyal DNA grafiği, tüm ayet köklerine tıklanabilir erişim ve Mekkî/Medenî dağılım barı
- [x] **Özellik 7 — Doğal Dil Akıllı Keşif (Smart Query):** *"Sabır ve şükür"*, *"Secde ayetleri"*, *"30. cüz"*, *"Âdem'den Muhammed'e bağ kur"* gibi sorgularla 3D çoklu yıldız parlatma ve yol çizimi

## Faz 9: Sahih al-Bukhari, İsnad Zincirleri & Kuran–Hadis Kanıt Katmanı
- [x] **Şema genişletmesi:** `hadith` ve `narrator` düğüm tipleri, `hadith` kanıt katmanı, `GraphEdge.kind` (`explains`, `confirms`, `transmitted_to`, `related_concept`), `hadithRef` / `narratorRef`, metin/biyografi/zincir tipleri
- [x] **Kaynak sabitleme:** `scripts/hadith/manifest.json` içinde Fawaz Ahmed Hadith API (`fawazahmed0/hadith-api`) Unlicense lisansı, commit `df57907`, Arapça + Muhsin Khan İngilizce + Türkçe edisyonlar ve 1–7563 numaralandırma şeması belgelendi
- [x] **12 seçili rivayet:** Kitâbü'l-Îmân (2), Kitâbü's-Salât (8), Kitâbü't-Tefsîr (65) ve Âyetü'l-Kürsî bağlantısı için Kitâbü Fedâili'l-Kur'ân (66); biri açık `complete: false` boşluklu muʿallak (Buhârî 4786)
- [x] **Veri hattı:** `scripts/hadith/bukhari-seed.json` + `scripts/build_hadith_layer.py`; 54 râvi, 12 zincir, 114 hadis katmanı kenarı; kırık ID, döngü, sırasız isnad, boş metin ve boşluk ihlalleri doğrulanır
- [x] **Tembel yükleme:** `firmament-graph.json` değiştirilmedi; `bukhari-meta.json` ilk `FirmamentCanvas` mount'undan önce birleştirilir, metin/biyografi (`bukhari-texts.json`) incelemede, arama dizini (`bukhari-search.json`) arama odağında yüklenir
- [x] **3D motor:** GLSL `aShape` ile sekiz köşeli hadis işareti ve halka biçimli râvi düğümü; sahih zümrüt / muʿallak kehribar renkleri; üç düzende de hadis ve râvi konumları; `explains` açık, `confirms` kesikli, `transmitted_to` noktalı yay stilleri
- [x] **Râvi görünürlüğü:** Varsayılan gizli; hadis/râvi seçilince veya **İsnad Zincirlerini Göster** açılınca görünür. Aynı anahtar Connect'te ağırlıklı Dijkstra'nın `transmitted_to` geçişini yönetir (râvi uç noktada otomatik geçersiz kılma)
- [x] **Filtreler & arama:** Hadis katmanı, hadis/râvi türleri, `Tümü / Sahih / Muallak` sıhhat filtresi; `Bukhari 8`, `Buhari 8`, râvi adları ve AR/TR/EN hadis metni araması; *"Namazı açıklayan hadisler"* ve *"Buhârî'nin 2:255 ile bağlantısı"* sorguları
- [x] **Inspector:** Kaynak künyesi + sıhhat rozeti, Arapça metin ve dil anahtarına bağlı TR/EN tercüme, **Açıklar (Tefsir)** / **Teyit Eder** ayet grupları, ilgili ontoloji düğümleri, peygamberden İmam Buhârî'ye dikey isnad zaman çizelgesi ve muʿallak boşluk kartı; `Alt + ←/→` geçmişi korunur
- [x] **Kuran tarafı keşif:** Ayet/kavram Inspector'ında **Hadis & İsnad Bağlantıları** grubu; Connect yollarında `Açıklar`, `Teyit Eder`, `İlgili Kavram`, `Rivayet Silsilesi` rozetleri
- [x] **Doğrulama:** `python scripts/build_hadith_layer.py --check`, `npx tsc --noEmit`, `npm run build` ve tarayıcıda arama, akıllı sorgu, muʿallak zaman çizelgesi, râvi görünümü, dil geçişi, geçmiş ve Connect yolları test edildi

## Faz 10: Ontoloji Boşlukları & Esbâb-ı Nüzûl
- [x] **Ontoloji köprüleri:** Ayet referanslı yeni kavramlar (`c:maghfirah`, `c:zikir`, `c:zafer`) ve kurtuluş/ibadet bağları — Tövbe → Cennet, Tövbe → Mağfiret → Cennet, Namaz → Zikir/Takvâ/Cennet, Sabır → Zafer/Cennet; her kenarda açık ayet referansı
- [x] **`asbab_nuzul` kenar türü:** `GraphEdge.kind` genişletildi; 13 doğrulanmış nüzul sebebi bağlantısı ve 3 yeni Kitâbü't-Tefsîr rivayeti (Buhârî 4613, 4616, 4884) eklendi
- [x] **Kritik sıralama:** Ayete bağlı hadisler her zaman `asbab_nuzul` → `explains` → `confirms` sırasında; Connect'te `asbab_nuzul` ayet adımının üstünde bağlam kartı, `explains`/`confirms` altında
- [x] **Ayah Inspector & 3D:** Hadis & İsnad bölümünün başında özel **Asbab al-Nuzul (Sebeb-i Nüzul)** kartı; `FirmamentCanvas` içinde `asbab_nuzul` yayları sıcak altın/gül parıltılı
- [x] **Doğrulama:** `python scripts/build_hadith_layer.py --check`, `npx tsc --noEmit`, `npm run build`

## Faz 11: Ölçeklenebilir Kitap-Bazlı Hadis Hattı & Kalite Manifestosu
- [x] **Kitap bazlı metin parçaları:** `scripts/build_hadith_layer.py` her kitap için `public/data/hadith/books/` altında ayrı JSON parçası üretir (`01-revelation.json`, `02-belief.json`, `08-prayer.json`, `65-tafsir.json`, `66-virtues-of-the-quran.json` …); `firmament-graph.json` değiştirilmez ve `bukhari-meta.json` yalnızca kompakt graf meta verisini taşır
- [x] **Kitap dizini & tembel yükleme:** Hafif `books-index.json` (`bookNo -> chunkPath + hadithCount`) eklendi; frontend yalnızca incelenen hadisin kitap parçasını istek üzerine getirir ve her kitabı bellekte bir kez önbelleğe alır. Râvi biyografileri ayrı `bukhari-narrators.json` dosyasından tembel yüklenir
- [x] **Doğrulama manifestosu:** `manifest.json` ve seed'de her `asbab_nuzul` / `explains` / `confirms` bağlantısı `verificationStatus` (`curated` | `cross_verified` | `machine_linked`) ile etiketlendi; build script her kenara bu alanı yazar ve eksik/geçersiz değerleri doğrular
- [x] **Inspector göstergesi:** Hadis ve ayet Inspector'larında klasik tahkik (Fethu'l-Bârî / Tecrid-i Sarih), çapraz doğrulanmış ve otomatik bağlantıları ayırt eden ince doğrulama rozeti eklendi
- [x] **Ölçekleme hazırlığı:** Seed üst sınırı 7.563 rivayete kadar gevşetildi; çakışma kontrolü uzamsal hash ile doğrusallaştırıldı; `--check` tüm parça, dizin ve stale dosya tutarlılığını denetler

## Faz 12: Râvi Profilleri, Râviler Arası Hadis Keşfi & 3B İsnad LOD
- [x] **Zengin râvi Inspector'ı:** Tabaka rozeti (`Sahabi`, `Tabi'i`, `Atba' al-Tabi'in`), biliniyorsa vefat yılı (Hicrî) ve kısa güvenilirlik derecesi (`Thiqah`, `Saduq`, `Sahabi` …) rozeti; tam ricâl notu ve biyografi korunur
- [x] **Râvinin rivayet ettiği hadisler:** Inspector'da tıklanabilir hadis listesi; her satır ilgili Buhârî rivayetine atlar, kitap/hadis numarası ile senedin muttasıl veya muʿallak durumunu gösterir
- [x] **Tabaka filtresi:** **İsnad Zincirlerini Göster** açıkken Provenance Filters panelinde isteğe bağlı râvi tabakası filtresi (`Tümü`, `Sahâbe`, `Tâbiîn`, `Etbâu't-tâbiîn`, `Sonraki Râviler`); 3B râvi görünürlüğünü ve Connect'teki `transmitted_to` geçişini sınırlar, 2B Inspector zaman çizelgesi tüm zinciri korur
- [x] **3B isnad LOD / sınırlama:** Aynı anda çizilen râvi düğümü en fazla 32, isnad yayı en fazla 48; kapsam önceliği seçili hadis zinciri → seçili râvi zincirleri → aktif Connect yolu → seçili tabaka → kompakt önizleme; panelde canlı LOD modu ve `gösterilen/uygun` sayacı
- [x] **Doğrulama:** `python scripts/build_hadith_layer.py --check`, `npx tsc --noEmit`, `npm run build` ve tarayıcıda tabaka filtresi, râvi Inspector'ı, hadis listesinden atlama ve LOD sayacı test edildi

## Faz 13: Kitap Bazlı Sahih al-Bukhari İçe Aktarımı (Wave 1)
- [x] **Hedef kitaplar:** Kitâbü'l-Vahy (1, `01-revelation.json`, 7), Kitâbü'l-Îmân (2, `02-belief.json`, 51), Kitâbü'l-İlim (3, `03-knowledge.json`, 76), Kitâbü's-Salât (8, `08-prayer.json`, 166) ve öncelikli Kitâbü't-Tefsîr (65, `65-tafsir.json`, 497); toplam **798 rivayet** (15 `curated` + 783 otomatik), mevcut Kitâbü Fedâili'l-Kur'ân (66) korundu
- [x] **Otomatik içe aktarım scripti:** `scripts/ingest_bukhari_books.py`; sabitlenmiş commit `df57907` AR/TR/EN edisyonlarını okur, yalnızca tamsayı `bookNo` / `hadithNo` / `inBookNo` kayıtlarını alır, Türkçe şerh/dipnotları temizler, `scripts/hadith/books/` altına deterministik ve idempotent ham kitap kayıtları yazar
- [x] **Ayet çıkarımı & doğrulama:** Açık metin atıfları (`(2:255)`, `Bakara 255`, `Surah al-Baqarah 255` …) `cross_verified`; Arapça ayet iktibaslarının normalize metin/6-kelime eşleşmeleri `machine_linked`; otomatik `asbab_nuzul` yok (Kitap 65 `explains`, diğer kitaplar `confirms`); dağılım: `curated=13`, `cross_verified=382`, `machine_linked=131`
- [x] **Râvi & isnad politikası:** Arapça isnad kalıplarından açıkça çıkarılan râvi adları (895 yeni otomatik + 63 curated = 958); eksik/otomatik zincirler `complete: false` + açık boşlukla işaretlendi (784 eksik/muʿallak zincir; 24 muʿallaq rivayet); uydurma râvi yok
- [x] **Birleştirme & ölçekleme:** `scripts/build_hadith_layer.py` seed + içe aktarılan kitapları birleştirir; 15 curated kaydın bağlantıları, zincirleri ve 3B konumları birebir korunur; `firmament-graph.json` değiştirilmez; başlangıçta yalnızca kompakt `bukhari-meta.json` (~2,3 MB) yüklenir, kitap parçaları yalnızca incelemede istenir
- [x] **3B performans & LOD:** 958 râviye rağmen `narratorLod.ts` 32 râvi / 48 yay sınırı çalışır (UI `32/958 · LOD`); başlangıçta sıfır kitap parçası isteği, Tefsir hadisinde yalnızca `65-tafsir.json` isteği ve Connect'te Kur'an-öncelikli omurga + yeni hadislerin ayet altı destekleyici kartları doğrulandı
- [x] **Doğrulama:** `python scripts/build_hadith_layer.py --check`, `npm.cmd run typecheck`, `npm.cmd run build` ve tarayıcı testleri (initial load 0 book chunk, `VerificationBadge` `Çapraz Doğrulandı` / `Otomatik Bağlantı`, Connect `2:58 → 2:255` yolu) başarılı
