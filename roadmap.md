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

## Faz 14: Kitap Bazlı Sahih al-Bukhari İçe Aktarımı (Wave 2)
- [x] **Hedef kitaplar:** Kitâbü'z-Zekât (24, `24-zakah.json`, 112), Kitâbü'l-Hac (25, `25-hajj.json`, 247), Kitâbü's-Savm (30, `30-fasting.json`, 112), Kitâbü'l-Enbiyâ (60, `60-prophets.json`, 154) ve Kitâbü'r-Rikâk (81, `81-riqaq.json`, 181); toplam **1604 rivayet / 11 kitap** (15 `curated` + 1589 otomatik); 15 curated seed kaydı, `asbab_nuzul` etiketleri ve Wave 1 çıktıları bayt bayt korundu
- [x] **Otomatik içe aktarım & manifest:** `scripts/ingest_bukhari_books.py` Wave 2 kitaplarını aynı sabitlenmiş commit `df57907` AR/TR/EN edisyonlarından deterministik/idempotent üretir; `scripts/hadith/manifest.json` `wave: 2`, `waves` ve 10 kitap girdisiyle güncellendi; Wave 1 `scripts/hadith/books/` dosyaları değişmedi
- [x] **Ayet çıkarımı & doğrulama:** Açık atıflar `cross_verified`, normalize Arapça metin eşleşmeleri `machine_linked`; otomatik `asbab_nuzul` yok (Kitap 65 `explains`, diğer kitaplar `confirms`); dağılım: `curated=13`, `cross_verified=453`, `machine_linked=151` (Wave 2 katkısı: +71 `cross_verified`, +20 `machine_linked`)
- [x] **Kitap 60 peygamber eşleşmeleri:** Yalnızca belirsiz olmayan Arapça/Türkçe/İngilizce peygamber adı eşleşmeleriyle mevcut Kur'an `person` düğümlerine `related_concept` kenarı eklendi (90 rivayet, 139 bağlantı, 20 peygamber düğümü); Arapça tek başına eşleşmeler çeviriyle doğrulanmadıkça reddedildi
- [x] **Râvi & isnad politikası:** Toplam 1373 râvi (63 `curated` + 1310 otomatik); yalnızca Arapça isnad metninden açıkça çıkarılan isimler kullanılır; eksik/otomatik zincirler `complete: false` + açık boşlukla işaretlendi (1590 eksik/muʿallak zincir: 1 `curated` + 1589 otomatik; 54 muʿallaq rivayet); uydurma râvi yok
- [x] **Kitap parçaları & dağılım:** `public/data/hadith/books/` altına `24-zakah.json`, `25-hajj.json`, `30-fasting.json`, `60-prophets.json`, `81-riqaq.json` eklendi; kitap sayıları: 1=7, 2=51, 3=76, 8=166, 24=112, 25=247, 30=112, 60=154, 65=497, 66=1, 81=181; `firmament-graph.json` değişmedi; başlangıçta yalnızca kompakt `bukhari-meta.json` (~4,2 MB) yüklenir
- [x] **Doğrulama:** `python scripts/build_hadith_layer.py --check`, `npm.cmd run typecheck`, `npm.cmd run build` başarılı

## Faz 15: Başlangıç Meta Optimizasyonu & Kompakt Graf Yükü
- [x] **Kompakt şema v2:** `bukhari-meta.json` ortak not havuzu, tamsayı düğüm referansları, 2 ondalıklı sıkıştırılmış konumlar ve türetilebilir alanların (derece, zincir kimliği, referans, hadis numarası) çıkarılmasıyla küçültüldü; kitap adları `books-index.json` üzerinden tekilleştirildi; `firmament-graph.json` değişmedi
- [x] **Râvi verileri ayrıştırıldı:** Başlangıç düğümlerinde yalnızca kimlik, ad, tabaka, sıkıştırılmış konum ve LOD/Connect için gerekli çekirdek kenarlar kaldı; biyografi, güvenilirlik, vefat yılı, alias ve isnad eşleşme formları `bukhari-narrators.json` dosyasına taşındı
- [x] **Tembel yükleme & önbellek:** `loadHadithMeta` tekilleştirilmiş önbellekli promise kullanır; başlangıçta kitap parçaları, `bukhari-narrators.json` ve `bukhari-search.json` istenmez; arama odaklanınca `bukhari-search.json`, hadis incelemede yalnızca ilgili kitap parçası, râvi incelemede `bukhari-narrators.json` gelir
- [x] **Boyut:** `bukhari-meta.json` **4.185.951 → 941.974 bayt** (raw, ~%77,5 azalma), **448.228 → 162.553 bayt** (gzip)
- [x] **Doğrulama:** `python scripts/build_hadith_layer.py --check`, `npm.cmd run typecheck`, `npm.cmd run build` ve tarayıcı duman testi (ilk yükleme 0 kitap/râvi/arama isteği, `FirmamentCanvas` açılışı, `32/1373 · LOD`, Connect `2:43 → 2:255` / `2:238 → 2:255` destekleyici kartları, Buhârî 8 incelemesi + râvi profili) başarılı

## Faz 16: Kitap Gezgini & 3B Kitap İzolasyon Modu
- [x] **Kitap Filtresi:** Kanıt Filtreleri panelinin Hadis & İsnad bölümüne `books-index.json` kaynaklı kompakt kitap seçici eklendi (`Tüm Kitaplar` ve `01 · Vahiy (7)`, `02 · Îmân (51)`, `03 · İlim (76)`, `08 · Namaz (166)`, `24 · Zekât (112)`, `25 · Hac (247)`, `30 · Oruç (112)`, `60 · Peygamberler (154)`, `65 · Tefsir (497)`, `66 · Kur'an'ın Faziletleri (1)`, `81 · Rikâk (181)`); kitap seçilince hadis katmanı/türü gerekiyorsa otomatik açılır
- [x] **3B kitap izolasyonu:** Seçili kitabın hadisleri parlak kalır, diğer tüm yıldızlar `aAlpha` hedef interpolasyonuyla yumuşakça sönükleşir; **Bağlantılı Ayetleri İzole Et** açıkken kitabın doğrudan bağlı olduğu `ayah` / `person` / `concept` düğümleri görünür kalır ve en fazla 160 bağlantı yayı çizilir; `Tüm Kitaplar` seçimi izolasyonu ve bağlantılı ayet anahtarını sıfırlar
- [x] **Kitap Gezgini (tembel):** Hadis filtre bölümünde açılır kitap listesi; bir kitap seçildiğinde yalnızca o kitabın parçası `/data/hadith/books/` altından bir kez istenir, rivayetler `hadithNo` sırasına göre sayfalanır (12'li sayfalar) ve her satırda kitap içi numara, sıhhat noktası ve TR/EN özet bulunur
- [x] **Kameraya uçuş & Inspector:** Gezgin listesindeki bir rivayete tıklamak 3B kamerayı hadis yıldızına uçurur, Hadis Inspector'ını açar ve `Alt + ←/→` gezinme geçmişini korur
- [x] **Doğrulama:** `python scripts/build_hadith_layer.py --check`, `npm.cmd run typecheck`, `npm.cmd run build`; tarayıcıda Kitap 65 (Tefsir, 497 hadis / 317 bağlı düğüm) ve Kitap 60 (Peygamberler, 154 hadis / 62 bağlı düğüm) seçimi, bağlantılı ayet izolasyonu, gezginden Buhârî 3326–3327 açılışı, `Alt + ←/→` geçmişi, `Tüm Kitaplar` sıfırlaması ve ilk yüklemede 0 / seçimlerde yalnızca `65-tafsir.json` ve `60-prophets.json` parça istekleri doğrulandı

## Faz 17: Kitap Bazlı Sahih al-Bukhari İçe Aktarımı (Wave 3 — Teoloji, Ahlâk & Dua)
- [x] **Hedef kitaplar:** Kitâbü Fedâili'l-Kur'ân (66, `66-virtues-of-the-quran.json`, 84; mevcut `curated` 5010 kaydı korunarak), Kitâbü'l-Edeb (78, `78-good-manners.json`, 248; Arapça kaynağı boş 6075/6175 API satırları atlandı), Kitâbü'd-Deavât (80, `80-invocations.json`, 106), Kitâbü'l-Fiten (92, `92-afflictions.json`, 83), Kitâbü'l-İ'tisâm bi'l-Kitâb ve's-Sünne (96, `96-holding-fast-to-the-quran-and-sunnah.json`, 97) ve Kitâbü't-Tevhîd (97, `97-tawhid.json`, 188); toplam **2409 rivayet / 16 kitap** (15 `curated` + 2394 otomatik), Wave 3 katkısı **805 yeni otomatik rivayet**
- [x] **Manifest & içe aktarım:** `scripts/hadith/manifest.json` `wave: 3`, 3 dalga ve 16 kitap girdisiyle güncellendi; `scripts/ingest_bukhari_books.py` Wave 3 kitaplarını aynı sabitlenmiş commit `df57907` AR/TR/EN edisyonlarından deterministik/idempotent üretir; Wave 1–2 ham `scripts/hadith/books/` dosyaları ve mevcut parçaları bayt bayt korundu; `66-virtues-of-the-quran.json` seed kaydıyla birleşti
- [x] **Ayet çıkarımı & doğrulama:** Açık atıflar `cross_verified`, normalize Arapça metin eşleşmeleri `machine_linked`; otomatik `asbab_nuzul` yok (Kitap 65 `explains`, diğer kitaplar `confirms`); dağılım: `curated=13`, `cross_verified=530`, `machine_linked=176` (Wave 3 katkısı: +77 `cross_verified`, +25 `machine_linked`, toplam +102 yeni bağlantı)
- [x] **Kitap 80 & 97 kavram eşleşmeleri:** Yalnızca belirsiz olmayan çok dilli metin eşleşmeleriyle (Arapça metin veya iki çeviriyle doğrulanan) mevcut Kur'an `concept` düğümlerine `related_concept` kenarları eklendi: 138 rivayette **194 bağlantı** (Kitap 80: 53 rivayet / 71 bağlantı / 11 kavram; Kitap 97: 85 rivayet / 123 bağlantı / 15 kavram); `c:tevhid`, `c:rahmet`, `c:zikir`, `c:maghfirah`, `c:takva` dahil 16 çekirdek kavram
- [x] **Râvi & isnad politikası:** Toplam **1682 râvi** (63 `curated` + 1619 otomatik; Wave 3 katkısı 309 otomatik); yalnızca Arapça isnad metninden açıkça çıkarılan isimler kullanılır; eksik/otomatik zincirler `complete: false` + açık boşlukla işaretlendi (**2395 eksik/muʿallak zincir**: 1 `curated` + 2394 otomatik; **71 muʿallak rivayet**); uydurma râvi veya metin yok
- [x] **Kitap parçaları & ölçekleme:** `public/data/hadith/books/` altına `66-virtues-of-the-quran.json`, `78-good-manners.json`, `80-invocations.json`, `92-afflictions.json`, `96-holding-fast-to-the-quran-and-sunnah.json` ve `97-tawhid.json` eklendi; `firmament-graph.json` değişmedi; başlangıçta yalnızca kompakt `bukhari-meta.json` (**1.304.161 bayt** raw / **219.439 bayt** gzip, şema v2) yüklenir
- [x] **Kitap Gezgini & 3B izolasyon:** Yeni Wave 3 kitapları `books-index.json` üzerinden Book Explorer'da ve 3B kitap izolasyon filtresinde görünür; seçimde yalnızca ilgili kitap parçası tembel istenir
- [x] **Doğrulama:** `python scripts/build_hadith_layer.py --check`, `npm.cmd run typecheck`, `npm.cmd run build` ve tarayıcıda Book Explorer / 3B izolasyon kontrolü (66, 78, 80, 92, 96, 97) başarılı

## Faz 18: Ayah–Hadith Bağlantı Kalite Denetimi & Çapraz Doğrulama Geçişi
- [x] **Denetim scripti:** `scripts/audit_hadith_links.py` etkin birleştirilmiş katmandaki tüm otomatik `explains` / `confirms` kenarlarını deterministik olarak tarar; yapılandırılmış rapor `scripts/hadith/link-audit-report.json` dosyasına yazılır (`--check` modu çapraz doğrulama hatalarında sıfırdan farklı döner)
- [x] **Rapor kapsamı:** (1) kısa/genel Arapça iktibas yanlış pozitif adayları (`<4` kelime + TR/EN çeviri desteği yok), (2) aynı ayete aynı otomatik kuralla giden 20 tekrar grubu ve 47 bâb bağlamı çelişkisi, (3) ayet bağlantısı olmayan Kitap 65 rivayetleri bâb başlığına göre gruplu (`212 → 15`; kalan 15'in bağlamı yok), (4) `cross_verified` bütünlük kontrolü: 794/794 geçerli `a:surah:ayah` düğümü ve en az bir AR/TR/EN edisyon eşleşmesi (789 açık atıf/başlık + 5 eski seed sözlüksel çeviri örtüşmesi), 0 hata
- [x] **Bâb başlığı kaynağı:** `scripts/hadith/chapters.json` Kitap 65'in 497 rivayeti için Arapça/İngilizce bâb başlıklarını sabit revizyon (`de52e044…`) ve SHA-256 ile pinler
- [x] **Güvenli iyileştirme:** TR/EN metin veya bâb başlığındaki açık `surah:ayah` atfıyla doğrulanan **65** `machine_linked` kenar `cross_verified`'a yükseltildi (62 Kitap 65 + 3 Kitap 1); 4 kelimeden kısa ve çeviriyle desteklenmeyen **1** yanlış pozitif budandı (Buhârî 4692 → 37:12); Kitap 65'te ayet bağlantısı olmayan **197** rivayet için bâb başlığı bağlamından **199** `cross_verified` `explains` bağlantısı geri kazanıldı
- [x] **Önce → sonra:** `curated=13 → 13` (değişmedi), `cross_verified=530 → 794`, `machine_linked=176 → 110`; otomatik `asbab_nuzul=0`; toplam ayet bağlantısı 719 → 917, hadis katmanı kenarları 6600 → 6798; `curated` seed kayıtlarına ve `asbab_nuzul` etiketlerine dokunulmadı
- [x] **Doğrulama:** `python scripts/build_hadith_layer.py --check`, `python scripts/audit_hadith_links.py --out scripts/hadith/link-audit-report.json --check`, `npm.cmd run typecheck`, `npm.cmd run build`; tarayıcıda 5 yükseltilmiş/refine edilmiş bağlantı (Buhârî 4606→5:3, 4522→2:201, 4476→2:31, 4564→3:173, 4532→2:238) Hadith Inspector ve Ayah Inspector'da rozetleriyle doğrulandı; 5:3 ve 2:238'de `asbab_nuzul → explains → confirms` sırası teyit edildi

## Faz 20: Arayüz Cilası — Görsel Hiyerarşi, Lejant, Düzen Değiştirici & Yolculuklar
- [x] **Alt lejant çubuğu:** `Mekkî Sure Halkası` / `Medenî Sure Halkası` korunarak `Hadis (Sahih)` (zümrüt 8 köşeli işaret), `Hadis (Muallak)` (kehribar 8 köşeli işaret) ve `Ravî (İsnad)` (menekşe içi boş halka; zincirler kapalıyken soluk, açıkken belirgin) öğeleri eklendi
- [x] **Kuran-öncelikli açılış parlaklığı:** `FirmamentCanvas` içinde seçili/aranan/kitap-izole/smart-query vurgulu olmayan hadis işaretlerinin varsayılan boyutu ve opaklığı yumuşatıldı; seçili, odaklı, kitap izolasyonlu ve sorgu vurgulu hadisler parlak kalır
- [x] **Üst bar düzen seçici:** `Halkalar / Sarmal / Küre` (`Rings / Spiral / Sphere`) kompakt segment düğmesi filtre/bağlantı araçlarının yanına taşındı; omni-arama yer tutucuları TR `2:255, Buhari 8, rahmet, namazı açıklayan hadisler...` ve EN `2:255, Bukhari 8, mercy, hadiths explaining prayer...` olarak güncellendi
- [x] **Genişletilmiş rehber yolculuklar (alt bar):** `Sebeb-i Nüzul: Mâide 5:3` doğrudan ayete uçup `Asbab al-Nuzul` kartını açar; `Salât → Mağfiret` Connect yolunu satır içi `3:135`, `4:110`, `39:53` kanıt ayetleri ve destekleyici hadis kartıyla açar; gerekli katmanlar kapalıysa yolculuk öncesi otomatik etkinleştirilir
- [x] **Doğrulama:** `npm.cmd run typecheck`, `npm.cmd run build` ve tarayıcıda üç düzen (`Halkalar`, `Sarmal`, `Küre`), TR/EN yer tutucu, tüm lejant öğeleri, Mâide 5:3 asbab kartı ve Salât → Mağfiret kanıt/hadis kartları konsol hatası olmadan doğrulandı

## Faz 21: Faz 18 Denetim Bayraklarının Çözümü (Tekrarlar & Bâb Bağlamı Çelişkileri)
- [x] **Kanonic otomatik kenar tekilleştirme:** `scripts/ingest_bukhari_books.py` içinde otomatik bağlantılar `(hadithId, ayahId, kind)` kimliğine göre tekilleştirilir; çakışan durumlarda en yüksek `verificationStatus` (`curated` > `cross_verified` > `machine_linked`) korunur. `scripts/audit_hadith_links.py` tekrar denetimini yalnızca bu kanonik kimliğe göre yapar; aynı ayet iktibasını paylaşan farklı rivayetler yanlışlıkla tekrar sayılmaz (20 → 0 bayrak)
- [x] **Bâb bağlamı çelişkileri:** Kitap 65 bâb başlığı bağlamıyla çelişen 47 `machine_linked` bayrak incelendi; kısa/zayıf Arapça eşleşmeden kaynaklanan **2** çelişkili kenar budandı (Buhârî 4955 → 96:3, 4956 → 96:4). Geçerli çapraz sure iktibasları **21** kenarda `cross_surah_citation`, aynı sure içindeki geçerli bağlam iktibasları **24** kenarda `same_surah_context` kaynak notuyla işaretlendi; denetim bu kaynaklı kenarları kasıtlı atıf olarak ayırt eder (47 → 0 çelişki)
- [x] **Önce → sonra:** Tekrar grupları **20 → 0**; bâb bağlamı çelişkileri **47 → 0**; `curated=13 → 13` (değişmedi), `cross_verified=794 → 794`, `machine_linked=110 → 108`; otomatik `asbab_nuzul=0`; toplam ayet bağlantısı 917 → 915, hadis katmanı kenarları 6798 → 6796; `curated` seed kayıtlarına ve `asbab_nuzul` etiketlerine dokunulmadı
- [x] **Doğrulama:** `python scripts/audit_hadith_links.py --out scripts/hadith/link-audit-report.json --check`, `python scripts/build_hadith_layer.py --check`, `npm.cmd run typecheck`, `npm.cmd run build` başarılı; rapor 0 tekrar, 0 bağlam çelişkisi ve 794/794 geçerli `cross_verified` bağlantı gösterir

## Faz 22: Kitap Bazlı Sahih al-Bukhari İçe Aktarımı (Wave 4 — Ahlâk, Aile, Sadaka & Tarih)
- [x] **Hedef kitaplar:** Kitâbü'l-Vudû (4, `04-ablutions.json`, 113), Kitâbü'l-Cihâd ve's-Siyer (56, `56-jihad.json`, 294), Kitâbü'l-Meğâzî (64, `64-maghazi.json`, 487), Kitâbü'n-Nikâh (67, `67-marriage.json`, 183), Kitâbü't-Tıb (76, `76-medicine.json`, 91; API'de Arapça kaynağı boş 5712/5775 satırları atlandı) ve Kitâbü'l-Ahkâm (93, `93-judgments.json`, 84); toplam **3661 rivayet / 22 kitap** (15 `curated` + 3646 otomatik), Wave 4 katkısı **1252 yeni otomatik rivayet**
- [x] **Manifest & içe aktarım:** `scripts/hadith/manifest.json` `wave: 4`, 4 dalga ve 22 kitap girdisiyle güncellendi; `scripts/ingest_bukhari_books.py` Wave 4 kitaplarını aynı sabitlenmiş commit `df57907` AR/TR/EN edisyonlarından deterministik/idempotent üretir; Wave 1–3 ham `scripts/hadith/books/` dosyaları ve mevcut parçaları bayt bayt korundu; mevcut `curated` seed kayıtları, `asbab_nuzul` etiketleri ve zincirleri değişmedi
- [x] **Kitap dağılımı:** 01=7, 02=51, 03=76, 04=113, 08=166, 24=112, 25=247, 30=112, 56=294, 60=154, 64=487, 65=497, 66=84, 67=183, 76=91, 78=248, 80=106, 81=181, 92=83, 93=84, 96=97, 97=188
- [x] **Ayet çıkarımı & doğrulama:** Açık atıflar `cross_verified`, normalize Arapça metin eşleşmeleri `machine_linked`; otomatik `asbab_nuzul` yok (Kitap 65 `explains`, diğer kitaplar `confirms`); dağılım: `curated=13`, `cross_verified=885`, `machine_linked=123` (Wave 4 katkısı: +91 `cross_verified`, +15 `machine_linked`, toplam +106 yeni bağlantı); denetim 0 kısa yanlış pozitif, 0 tekrar/çelişki, 885/885 çapraz doğrulama
- [x] **Râvi & isnad politikası:** Toplam **2077 râvi** (63 `curated` + 2014 otomatik; Wave 4 katkısı 395 otomatik); yalnızca Arapça isnad metninden açıkça çıkarılan isimler kullanılır; eksik/otomatik zincirler `complete: false` + açık boşlukla işaretlendi (**3647 eksik/muʿallak zincir**: 1 `curated` + 3646 otomatik; **127 muʿallak rivayet**); uydurma râvi veya metin yok
- [x] **Kitap parçaları & ölçekleme:** `public/data/hadith/books/` altına `04-ablutions.json`, `56-jihad.json`, `64-maghazi.json`, `67-marriage.json`, `76-medicine.json` ve `93-judgments.json` eklendi; `firmament-graph.json` değişmedi; başlangıçta yalnızca kompakt `bukhari-meta.json` (**1.899.103 bayt** raw / **303.989 bayt** gzip, şema v2) yüklenir
- [x] **Doğrulama:** `python scripts/build_hadith_layer.py --check`, `python scripts/audit_hadith_links.py --out scripts/hadith/link-audit-report.json --check`, `npm.cmd run typecheck`, `npm.cmd run build` başarılı
