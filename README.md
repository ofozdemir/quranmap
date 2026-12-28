# Kuran Gök Kubbesi — Quran Firmament 3D

The Anselm Project'in *Firmament* mimarisinden esinlenen, Kuran-ı Kerim'in **114 suresini**, **6.236 ayetini**, **Arapça morfolojik köklerini**, **peygamberlerini**, **kavimlerini**, **kıssalarını**, **mekânlarını** ve **tematik kavramlarını** etkileşimli bir 3D yıldız haritası üzerinde keşfetmenizi sağlayan web uygulaması.

## Özellikler

- **Tam Kuran Kapsamı (6.519 Kuran düğümü + 3661 hadis + 2077 râvi):**
  - 6.236 ayet (Arapça Uthmani metin, Türkçe Diyanet meali, İngilizce Sahih International meali)
  - 114 Sure (Mekkî / Medenî ayrımı ve Nüzul sırası)
  - Quranic Arabic Corpus morfolojisinden çıkarılan Arapça kökler ve tam geçiş listesi
  - Peygamberler & Şahsiyetler, Kavimler, Kıssalar, Mekânlar ve Tematik Kavramlar ontolojisi
- **3D WebGL Gök Kubbe Motoru (Three.js + Özel GLSL Shader):**
  - 3 değiştirilebilir uzay düzeni: **Gök Kubbe Halkaları** (Mekkî & Medenî halkalar + merkezde çekirdek), **Nüzul Sarmalı** (1–114 nüzul sırası), **Takımyıldızı Küre**
- **Şeffaf Kanıt / Provenance Katmanları:**
  - `narrative`: Kıssa, Nübüvvet Silsilesi & Tarih
  - `thematic`: Tematik Kavram & Çapraz Referanslar
  - `linguistic`: Arapça Kök Ortaklığı
  - `structural`: Sure & Nüzul Yapısı
- **Bağ Kur (Connect / Yol Bul) & Örnek Yolculuklar:**
  - İki düğüm (ör. `Hz. Âdem` → `Hz. Muhammed`, `2:255` → `112:1`) arasında en kısa bağlantıyı bulup 3D uzayda ışıklı yaylarla izleme
- **Omni-Search & TR/EN Çift Dil:**
  - `2:255`, `Ayetel Kürsi`, `Zünnûn`, `رحم`, Türkçe/İngilizce/Arapça tam metin araması
- **Faz 9 — Sahih al-Bukhari, İsnad & Kuran–Hadis Kanıt Katmanı:**
  - 15 elle seçilmiş / doğrulanmış (`curated`) Sahih al-Bukhari rivayeti (Kitâbü'l-Îmân, Kitâbü's-Salât, Kitâbü't-Tefsîr ve Âyetü'l-Kürsî rivayeti); biri açık boşluklu **muʿallak** (Buhârî 4786). Faz 13, Faz 14, Faz 17 ve Faz 22 dalgalarıyla bu 15 kayıt korunarak toplam **3661** rivayete ölçeklendi
  - `hadith` kanıt katmanı ve `asbab_nuzul`, `explains`, `confirms`, `transmitted_to`, `related_concept` kenar türleri
  - 3D'de sekiz köşeli zümrüt/kehribar hadis işaretleri, varsayılan gizli râvi halkaları, **İsnad Zincirlerini Göster** anahtarı ve türe özel yay stilleri (`asbab_nuzul` sıcak altın/gül parıltılı)
  - **Tümü / Sahih / Muallak** filtresi; `Bukhari 8`, `Buhari 8`, râvi adı ve AR/TR/EN hadis metni araması
  - Akıllı sorgular: *"Namazı açıklayan hadisler"*, *"Hadiths explaining prayer"*, *"Buhârî'nin 2:255 ile bağlantısı"*, *"Bukhari links to 2:255"*
  - Hadis Inspector: kaynak künyesi, sıhhat rozeti, Arapça metin + TR/EN tercüme, **Asbab al-Nuzul (Sebeb-i Nüzul)** / **Açıklar (Tefsir)** / **Teyit Eder** ayet grupları, ilgili kavramlar ve peygamberden İmam Buhârî'ye isnad zaman çizelgesi
  - Ayet Inspector'ında **Hadis & İsnad Bağlantıları** başında özel **Asbab al-Nuzul** kartı; Connect'te `asbab_nuzul` ayet adımının üstünde bağlam kartı, `explains` / `confirms` altında uygulama kartları olarak sıralanır
- **Faz 10 — Ontoloji Boşlukları & Esbâb-ı Nüzûl:**
  - `c:maghfirah`, `c:zikir`, `c:zafer` kavramları ve ayet referanslı kurtuluş/ibadet köprüleri (Tövbe → Cennet, Tövbe → Mağfiret → Cennet, Namaz → Zikir/Takvâ, Sabır → Zafer/Cennet)
  - `asbab_nuzul` kenar türü; 13 doğrulanmış nüzul sebebi bağlantısı ve 3 yeni Kitâbü't-Tefsîr rivayeti (Buhârî 4613, 4616, 4884)
- **Faz 12 — Râvi Profilleri, Tabaka Filtresi & 3B İsnad LOD:**
  - Zengin râvi Inspector'ı: tabaka ve güvenilirlik derecesi rozetleri (`Sahabi`, `Tabi'i`, `Atba' al-Tabi'in`; `Thiqah`, `Saduq` …), vefat yılı, biyografi ve **Bu Râvinin Rivayet Ettiği Hadisler** listesinden ilgili rivayete doğrudan atlama
  - **İsnad Zincirlerini Göster** açıkken isteğe bağlı râvi tabakası filtresi; 3B'de yalnızca seçili hadis zinciri / seçili râvi zincirleri / aktif Connect yolu / seçili tabaka (en fazla 32 râvi, 48 isnad yayı) çizilir; tam etkileşimli zincir 2B Inspector zaman çizelgesinde kalır
- **Faz 13 — Kitap Bazlı Sahih al-Bukhari İçe Aktarımı (Wave 1):**
  - **798 rivayet / 6 kitap:** Kitâbü'l-Vahy (1: 7), Kitâbü'l-Îmân (2: 51), Kitâbü'l-İlim (3: 76), Kitâbü's-Salât (8: 166), Kitâbü't-Tefsîr (65: 497) ve mevcut Kitâbü Fedâili'l-Kur'ân (66: 1); 15 `curated` seed kaydı, zincirleri, bağlantıları ve 3B konumları değiştirilmeden korundu
  - **Otomatik hattı:** `scripts/ingest_bukhari_books.py` sabitlenmiş Fawaz Ahmed Hadith API commit `df57907` edisyonlarını (AR/TR/EN) okuyup `scripts/hadith/books/` altına deterministik/idempotent ham kitap kayıtları üretir; `scripts/build_hadith_layer.py` bunları seed ile birleştirir
  - **Quran bağlantıları:** açık metin atıfları (`(8.24)`, `Bakara 255`, `Surah al-Baqarah 255` …) `cross_verified`; normalize Arapça metin/ayet eşleşmeleri `machine_linked`; otomatik `asbab_nuzul` üretilmez (Kitap 65 `explains`, diğer kitaplar `confirms`). Doğrulama dağılımı: `curated=13`, `cross_verified=382`, `machine_linked=131` ayet bağlantısı
  - **Râviler & zincirler:** toplam 958 râvi (63 `curated` + 895 otomatik); yalnızca Arapça isnad metninden açıkça çıkarılan isimler kullanılır, eksik/otomatik zincirler `complete: false` + açık boşlukla işaretlenir (784 eksik/muʿallak zincir; 24 muʿallaq rivayet); hiçbir râvi uydurulmaz
  - **Ölçekleme:** `firmament-graph.json` değişmedi; başlangıçta yalnızca kompakt `bukhari-meta.json` (~2,3 MB) yüklenir, kitap parçaları ilk incelemede istenir; `narratorLod.ts` 32 râvi / 48 yay sınırları 958 râviyle de korunur (UI LOD göstergesi `32/958`)
- **Faz 14 — Kitap Bazlı Sahih al-Bukhari İçe Aktarımı (Wave 2):**
  - **1604 rivayet / 11 kitap:** Wave 1'e ek olarak Kitâbü'z-Zekât (24: 112), Kitâbü'l-Hac (25: 247), Kitâbü's-Savm (30: 112), Kitâbü'l-Enbiyâ (60: 154) ve Kitâbü'r-Rikâk (81: 181) eklendi; 15 `curated` seed kaydı, `asbab_nuzul` etiketleri ve Wave 1 çıktıları bayt bayt korundu
  - **Kitap dağılımı:** Kitâbü'l-Vahy (1: 7), Kitâbü'l-Îmân (2: 51), Kitâbü'l-İlim (3: 76), Kitâbü's-Salât (8: 166), Kitâbü'z-Zekât (24: 112), Kitâbü'l-Hac (25: 247), Kitâbü's-Savm (30: 112), Kitâbü'l-Enbiyâ (60: 154), Kitâbü't-Tefsîr (65: 497), Kitâbü Fedâili'l-Kur'ân (66: 1), Kitâbü'r-Rikâk (81: 181)
  - **Quran bağlantıları:** Açık atıflar `cross_verified`, normalize Arapça iktibaslar `machine_linked`; otomatik `asbab_nuzul` yok. Doğrulama dağılımı: `curated=13`, `cross_verified=453`, `machine_linked=151` ayet bağlantısı (Wave 2 katkısı: +71 `cross_verified`, +20 `machine_linked`)
  - **Kitap 60 peygamber bağlantıları:** Yalnızca belirsiz olmayan Arapça/Türkçe/İngilizce peygamber adı eşleşmeleriyle mevcut Kur'an `person` düğümlerine `related_concept` kenarı eklendi; Arapça tek başına eşleşmeler çeviriyle doğrulanmadıkça reddedildi (90 rivayette 139 bağlantı, 20 peygamber düğümü)
  - **Râviler & zincirler:** Toplam 1373 râvi (63 `curated` + 1310 otomatik); yalnızca Arapça isnad metninde açıkça çıkarılan isimler kullanılır, eksik/otomatik zincirler `complete: false` + açık boşlukla işaretlenir (1590 eksik/muʿallak zincir: 1 `curated` + 1589 otomatik; 54 muʿallaq rivayet); hiçbir râvi uydurulmaz
  - **Parçalar & ölçekleme:** `24-zakah.json`, `25-hajj.json`, `30-fasting.json`, `60-prophets.json`, `81-riqaq.json` yeni parçaları eklendi; `firmament-graph.json` değişmedi; başlangıçta yalnızca kompakt `bukhari-meta.json` (~0,94 MB / şema v2) yüklenir, kitap parçaları ilk incelemede istenir
- **Faz 15 — Başlangıç Meta Optimizasyonu & Kompakt Graf Yükü:**
  - `bukhari-meta.json` şema v2: ortak not havuzu, tamsayı düğüm referansları, 2 ondalıklı sıkıştırılmış konumlar, türetilmiş derece/zincir kimlikleri ve `books-index.json` üzerinden çözülen kitap adları; tekrarlı özet/alias/kitap adları başlangıç yükünden çıkarıldı
  - Râvi biyografisi, güvenilirlik, vefat yılı, alias ve isnad eşleşme formları `bukhari-narrators.json` dosyasına taşındı; başlangıçta bu dosya, kitap parçaları ve arama dizini istenmez
  - Boyut: **4.185.951 → 941.974 bayt** (raw, ~%77,5 azalma) / **448.228 → 162.553 bayt** (gzip), `firmament-graph.json` değişmedi
- **Faz 16 — Kitap Gezgini & 3B Kitap İzolasyon Modu:**
  - **Kitap Filtresi:** Kanıt Filtreleri panelindeki Hadis & İsnad bölümünde `books-index.json` kaynaklı kompakt seçici (`Tüm Kitaplar`, `01 · Vahiy (7)` … `65 · Tefsir (497)`, `81 · Rikâk (181)`); kitap seçimi hadis katmanını otomatik açar
  - **3B izolasyon:** Seçili kitabın yalnızca kendi hadisleri parlak kalır, diğer yıldızlar yumuşak alfa geçişiyle sönükleşir; **Bağlantılı Ayetleri İzole Et** açıkken kitabın doğrudan bağlı olduğu `ayah` / `person` / `concept` düğümleri ve sınırlı sayıda bağlantı yayı görünür kalır; `Tüm Kitaplar` seçimi izolasyonu temiz biçimde sıfırlar
  - **Kitap Gezgini:** Hadis filtre bölümü içinde açılır kitap listesi; bir kitap seçilince yalnızca o kitabın parçası (`/data/hadith/books/…`) tembel istenir ve rivayetler `hadithNo` sırasına göre sayfalı listelenir; bir satıra tıklamak kamerayı hadis yıldızına uçurur, Hadis Inspector'ını açar ve `Alt + ←/→` geçmişini korur
  - **Doğrulama:** `python scripts/build_hadith_layer.py --check`, `npm.cmd run typecheck`, `npm.cmd run build`; tarayıcıda Kitap 65 (Tefsir, 497 hadis / 317 bağlı düğüm) ve Kitap 60 (Peygamberler, 154 hadis / 62 bağlı düğüm) seçimi, bağlantılı ayet izolasyonu, gezginden Buhârî 3326–3327 açılışı, `Alt + ←/→` geçmişi, `Tüm Kitaplar` sıfırlaması ve yalnızca `65-tafsir.json` / `60-prophets.json` parçalarının istendiği doğrulandı
- **Faz 17 — Kitap Bazlı Sahih al-Bukhari İçe Aktarımı (Wave 3 — Teoloji, Ahlâk & Dua):**
  - **2409 rivayet / 16 kitap:** Wave 3 ile Kitâbü Fedâili'l-Kur'ân (66: 84; mevcut `curated` 5010 kaydı korunarak 83 otomatikle birleştirildi), Kitâbü'l-Edeb (78: 248; API'de Arapça metni boş olan 6075 ve 6175 atlandı), Kitâbü'd-Deavât (80: 106), Kitâbü'l-Fiten (92: 83), Kitâbü'l-İ'tisâm bi'l-Kitâb ve's-Sünne (96: 97) ve Kitâbü't-Tevhîd (97: 188) eklendi; toplam **15 `curated` + 2394 otomatik** rivayet, 15 seed kaydı ve `asbab_nuzul` etiketleri değişmeden korundu
  - **Kitap dağılımı:** 01=7, 02=51, 03=76, 08=166, 24=112, 25=247, 30=112, 60=154, 65=497, 66=84, 78=248, 80=106, 81=181, 92=83, 96=97, 97=188; Wave 3 katkısı **805 yeni otomatik rivayet**
  - **Quran bağlantıları:** Açık atıflar `cross_verified`, normalize Arapça iktibaslar `machine_linked`; otomatik `asbab_nuzul` yok. Doğrulama dağılımı: `curated=13`, `cross_verified=530`, `machine_linked=176` (Wave 3 katkısı: +77 `cross_verified`, +25 `machine_linked`, toplam +102 yeni ayet bağlantısı)
  - **Kitap 80 & 97 kavram bağlantıları:** Yalnızca belirsiz olmayan çok dilli metin eşleşmeleriyle (Arapça metin veya iki çeviriyle doğrulanan) mevcut Kur'an `concept` düğümlerine `related_concept` kenarları eklendi: 138 rivayette **194 bağlantı** (Kitap 80: 53 rivayet, 71 bağlantı, 11 kavram; Kitap 97: 85 rivayet, 123 bağlantı, 15 kavram); `c:tevhid`, `c:rahmet`, `c:zikir`, `c:maghfirah`, `c:takva` ve diğer çekirdek kavramlar dahil
  - **Râviler & zincirler:** Toplam **1682 râvi** (63 `curated` + 1619 otomatik; Wave 3 katkısı 309 otomatik râvi); yalnızca Arapça isnad metninden açıkça çıkarılan isimler kullanılır, eksik/otomatik zincirler `complete: false` + açık boşlukla işaretlenir (**2395 eksik/muʿallak zincir**: 1 `curated` + 2394 otomatik; **71 muʿallak rivayet**); hiçbir râvi veya metin uydurulmaz
  - **Parçalar & ölçekleme:** `public/data/hadith/books/` altına `66-virtues-of-the-quran.json`, `78-good-manners.json`, `80-invocations.json`, `92-afflictions.json`, `96-holding-fast-to-the-quran-and-sunnah.json` ve `97-tawhid.json` eklendi; `firmament-graph.json` değişmedi; başlangıçta yalnızca kompakt `bukhari-meta.json` (**1.304.161 bayt** raw / **219.439 bayt** gzip, şema v2) yüklenir
  - **Doğrulama:** `python scripts/build_hadith_layer.py --check`, `npm.cmd run typecheck`, `npm.cmd run build`; tarayıcıda Book Explorer ve 3B kitap izolasyonunda yeni Wave 3 kitaplarının (66, 78, 80, 92, 96, 97) göründüğü, seçilebildiği ve yalnızca ilgili kitap parçasının istendiği doğrulandı
- **Faz 18 — Ayah–Hadith Bağlantı Kalite Denetimi & Çapraz Doğrulama Geçişi:**
  - **Deterministik denetim scripti:** `scripts/audit_hadith_links.py`; etkin birleştirilmiş katmandaki (`curated` seed öncelikli) tüm otomatik `explains` / `confirms` kenarlarını inceler ve yapılandırılmış JSON raporu üretir (`scripts/hadith/link-audit-report.json`). Rapor dört başlığı kapsar: (1) kısa / genel Arapça iktibas yanlış pozitif adayları, (2) aynı ayete aynı otomatik kuralla giden tekrarlı/çelişkili bağlantılar (20 tekrar grubu + 47 bâb bağlamı çelişkisi incelemeye açık), (3) ayet bağlantısı olmayan Kitap 65 (Tefsir) rivayetleri bâb başlığına göre gruplu, (4) `cross_verified` bütünlük kontrolü (geçerli `a:surah:ayah` düğümü + en az bir AR/TR/EN edisyon eşleşmesi)
  - **Bâb başlığı verisi:** `scripts/hadith/chapters.json` içinde Kitap 65'in 497 rivayetine ait Arapça/İngilizce bâb (chapter) başlıkları sabit revizyon ve SHA-256 ile pinlendi (`ghazaliDev/Sahih_Al-Bukhari`, revizyon `de52e044…`); başlıklar yalnızca bağlam kalibrasyonu ve geri kazanım için kullanılır
  - **Güvenli iyileştirme kuralları:** (a) `machine_linked` bağlantılar TR/EN metin veya bâb başlığındaki açık `surah:ayah` atfıyla doğrulandığında `cross_verified`'a yükseltilir (65 etkin bağlantı; 62 Kitap 65 + 3 Kitap 1); (b) 4 kelimeden kısa ve TR/EN çeviri örtüşmesi olmayan Arapça iktibas eşleşmeleri budanır (**1 yanlış pozitif**: Buhârî 4692 → 37:12, 3 kelimelik genel alıntı); (c) ayet bağlantısı olmayan Kitap 65 rivayetleri için yalnızca belirsiz olmayan bâb başlığı ayet bağlamından, daima `cross_verified` ve `explains` türünde geri kazanım yapılır (**199 bağlantı / 197 rivayet**; 2 rivayette iki ayetlik açık aralık)
  - **Önce → sonra doğrulama dağılımı:** `curated=13 → 13` (değişmedi), `cross_verified=530 → 794` (+264 = +65 yükseltme + 199 geri kazanım), `machine_linked=176 → 110` (−66 = −65 yükseltme − 1 budama); otomatik `asbab_nuzul=0`; toplam ayet bağlantısı 719 → 917, hadis katmanı kenarları 6600 → 6798; ayet bağlantısı olmayan Kitap 65 rivayeti 212 → 15 (kalan 15'in bâb başlığı ayet bağlamı yok)
  - **Çapraz doğrulama sonucu:** 794/794 `cross_verified` bağlantı geçerli düğüme çözümlendi ve en az bir edisyonla eşleşti (789 açık metin/başlık atfı + 5 eski seed bağlantısı çeviri sözlüksel örtüşmesiyle); 0 hatalı düğüm/atıf. `curated` seed kayıtlarına ve `asbab_nuzul` etiketlerine dokunulmadı
  - **Doğrulama:** `python scripts/build_hadith_layer.py --check`, `python scripts/audit_hadith_links.py --out scripts/hadith/link-audit-report.json --check`, `npm.cmd run typecheck`, `npm.cmd run build`; tarayıcıda 5 yükseltilmiş/geri kazanılmış bağlantı (Buhârî 4606→5:3, 4522→2:201, 4476→2:31, 4564→3:173, 4532→2:238) Hadith Inspector ve Ayah Inspector'da rozetleriyle doğrulandı; 5:3 ve 2:238'de `asbab_nuzul → explains → confirms` sırası teyit edildi
- **Faz 21 — Faz 18 Denetim Bayraklarının Çözümü (Tekrarlar & Bâb Bağlamı Çelişkileri):**
  - **Kanonic otomatik kenar tekilleştirme:** Otomatik bağlantılar `(hadithId, ayahId, kind)` kimliğine göre tekilleştirilir; aynı kenar birden fazla üretilirse en yüksek `verificationStatus` (`curated` > `cross_verified` > `machine_linked`) korunur. Denetim raporu artık aynı ayet iktibasını paylaşan farklı rivayetleri değil, yalnızca gerçek kanonik tekrar kenarlarını bayraklar.
  - **Bâb bağlamı çelişkileri (47 → 0):** Kitap 65'te bâb başlığı bağlamıyla uyuşmayan otomatik bağlantılar gözden geçirildi; kısa/zayıf Arapça eşleşmeden kaynaklanan 2 çelişkili `machine_linked` kenar budandı (Buhârî 4955 → 96:3 ve 4956 → 96:4). Geçerli çapraz sure iktibasları **21** kenarda `cross_surah_citation`, aynı sure içindeki geçerli bağlam iktibasları **24** kenarda `same_surah_context` kaynak notuyla korundu; denetim bu açık kaynak işaretli kenarları kasıtlı atıf olarak ayırt eder.
  - **Önce → sonra:** Tekrar grupları **20 → 0**; bâb bağlamı çelişkileri **47 → 0** (21 `cross_surah_citation`, 24 `same_surah_context`, 2 budama); `curated=13 → 13` (değişmedi), `cross_verified=794 → 794`, `machine_linked=110 → 108`; otomatik `asbab_nuzul=0`; toplam ayet bağlantısı 917 → 915, hadis katmanı kenarları 6798 → 6796. `curated` seed kayıtlarına ve `asbab_nuzul` etiketlerine dokunulmadı.
  - **Doğrulama:** `python scripts/audit_hadith_links.py --out scripts/hadith/link-audit-report.json --check` (0 çelişki, 0 tekrar, 794/794 çapraz doğrulama), `python scripts/build_hadith_layer.py --check`, `npm.cmd run typecheck`, `npm.cmd run build` başarılı
- **Faz 22 — Kitap Bazlı Sahih al-Bukhari İçe Aktarımı (Wave 4 — Ahlâk, Aile, Sadaka & Tarih):**
  - **3661 rivayet / 22 kitap:** Wave 4 ile Kitâbü'l-Vudû (4: 113, `04-ablutions.json`), Kitâbü'l-Cihâd ve's-Siyer (56: 294, `56-jihad.json`), Kitâbü'l-Meğâzî (64: 487, `64-maghazi.json`), Kitâbü'n-Nikâh (67: 183, `67-marriage.json`), Kitâbü't-Tıb (76: 91; API'de Arapça metni boş olan 5712 ve 5775 atlandı, `76-medicine.json`) ve Kitâbü'l-Ahkâm (93: 84, `93-judgments.json`) eklendi; toplam **15 `curated` + 3646 otomatik** rivayet, Wave 4 katkısı **1252 yeni otomatik rivayet**; 15 seed kaydı, `asbab_nuzul` etiketleri ve Wave 1–3 çıktıları bayt bayt korundu
  - **Kitap dağılımı:** 01=7, 02=51, 03=76, 04=113, 08=166, 24=112, 25=247, 30=112, 56=294, 60=154, 64=487, 65=497, 66=84, 67=183, 76=91, 78=248, 80=106, 81=181, 92=83, 93=84, 96=97, 97=188
  - **Quran bağlantıları:** Açık atıflar `cross_verified`, normalize Arapça iktibaslar `machine_linked`; otomatik `asbab_nuzul` yok. Doğrulama dağılımı: `curated=13`, `cross_verified=885`, `machine_linked=123` (Wave 4 katkısı: +91 `cross_verified`, +15 `machine_linked`, toplam +106 yeni ayet bağlantısı); denetim 0 kısa yanlış pozitif, 0 tekrar/çelişki, 885/885 çapraz doğrulama
  - **Râviler & zincirler:** Toplam **2077 râvi** (63 `curated` + 2014 otomatik; Wave 4 katkısı 395 otomatik râvi); yalnızca Arapça isnad metninden açıkça çıkarılan isimler kullanılır, eksik/otomatik zincirler `complete: false` + açık boşlukla işaretlenir (**3647 eksik/muʿallak zincir**: 1 `curated` + 3646 otomatik; **127 muʿallak rivayet**); uydurma râvi veya metin yok
  - **Parçalar & ölçekleme:** `public/data/hadith/books/` altına `04-ablutions.json`, `56-jihad.json`, `64-maghazi.json`, `67-marriage.json`, `76-medicine.json`, `93-judgments.json` eklendi; `firmament-graph.json` değişmedi; başlangıçta yalnızca kompakt `bukhari-meta.json` (**1.899.103 bayt** raw / **303.989 bayt** gzip, şema v2) yüklenir; `manifest.json` `wave: 4`
  - **Doğrulama:** `python scripts/build_hadith_layer.py --check`, `python scripts/audit_hadith_links.py --out scripts/hadith/link-audit-report.json --check`, `npm.cmd run typecheck`, `npm.cmd run build` başarılı

### Hadis Verisi ve Kaynak

- Kaynak: [Fawaz Ahmed Hadith API](https://github.com/fawazahmed0/hadith-api), **The Unlicense**; manifest `scripts/hadith/manifest.json` içinde commit `df57907be35291c91ad6a6691180e22ca9920784`, edisyonlar ve 1–7563 numaralandırma şeması sabitlenmiştir.
- Arapça metin kaynaktan aynen alınır. İngilizce metin Dr. Muhammad Muhsin Khan çevirisidir (Buhârî 32'deki 6:83 baskı hatası 6:82 olarak düzeltilmiştir). Türkçe metinlerde Fethu'l-Bari şerhi ve dipnotlar çıkarılmış, bariz OCR hataları düzeltilmiştir; Buhârî 4786'nın bozuk Türkçe metni Arapça ve İngilizceden yeniden çevrilmiştir.
- Râvi güvenilirlik etiketleri Taqri'bü't-Tehzîb, Tehzîbü'l-Kemâl ve Siyer gibi temel ricâl kaynaklarındaki değerlendirmelerin kısa özetleridir; ayrıntılı bir isnad tahlilinin yerini tutmaz.
- `public/data/firmament-graph.json` Faz 10 ontoloji kenarlarıyla güncellenmiştir (Faz 13–17 ve Faz 22'de değiştirilmedi). Çalışma zamanında temel graf ile kompakt `public/data/hadith/bukhari-meta.json` (şema v2) birleştirilir; `src/lib/hadith.ts` içindeki çözücü türetilmiş derece, zincir kimlikleri, referanslar ve `books-index.json` kitap adlarını geri kurar. Hadis metinleri kitap bazlı parçalara (`public/data/hadith/books/01-revelation.json`, `02-belief.json`, `03-knowledge.json`, `04-ablutions.json`, `08-prayer.json`, `24-zakah.json`, `25-hajj.json`, `30-fasting.json`, `56-jihad.json`, `60-prophets.json`, `64-maghazi.json`, `65-tafsir.json`, `66-virtues-of-the-quran.json`, `67-marriage.json`, `76-medicine.json`, `78-good-manners.json`, `80-invocations.json`, `81-riqaq.json`, `92-afflictions.json`, `93-judgments.json`, `96-holding-fast-to-the-quran-and-sunnah.json`, `97-tawhid.json`) ayrılmıştır; `books-index.json` kitap numarasını parça yoluna ve hadis sayısına eşler. Bir hadis incelendiğinde yalnızca ilgili kitabın parçası bir kez getirilir ve bellekte önbelleğe alınır; râvi biyografileri/güvenilirlik bilgileri `bukhari-narrators.json` dosyasından, arama dizini ise `bukhari-search.json` dosyasından tembel yüklenir.
- `asbab_nuzul`, `explains` ve `confirms` kenarlarının her biri `verificationStatus` (`curated` | `cross_verified` | `machine_linked`) taşır; Inspector'da klasik tahkik (Fethu'l-Bârî / Tecrid-i Sarih) ile otomatik bağlantıları ayırt eden ince bir rozet gösterilir. Wave 1, Wave 2, Wave 3 ve Wave 4 otomatik bağlantıları yalnızca `cross_verified` (açık atıf) veya `machine_linked` (metin eşleşmesi) olur; Faz 18'de bu bağlantılar `scripts/audit_hadith_links.py` ile denetlenir, TR/EN metin veya bâb başlığındaki açık atıfla doğrulananlar `cross_verified`'a yükseltilir, kısa ve çeviriyle desteklenmeyen Arapça eşleşmeler budanır, Kitap 65'in eksik bâb bağlamı bağlantıları `cross_verified` olarak geri kazanılır. `asbab_nuzul` etiketi otomatik olarak üretilmez. Kitap 60 için peygamber adı eşleşmeleri `related_concept` kenarıyla mevcut Kur'an `person` düğümlerine bağlanır. Kitap 80 ve Kitap 97 için yalnızca belirsiz olmayan çok dilli metin eşleşmeleriyle (Arapça metin veya iki çeviriyle doğrulanan) mevcut Kur'an `concept` düğümlerine `related_concept` kenarı eklenir.
- **Yeniden üretim sırası:**
  ```bash
  # 1) Sabitlenmiş API edisyonlarından ham kitap kayıtlarını üret (gerekirse indirir)
  python scripts/ingest_bukhari_books.py
  # Çevrimdışı önbellekle / yeniden indirmek için:
  python scripts/ingest_bukhari_books.py --offline
  python scripts/ingest_bukhari_books.py --force-download

  # 2) Curated seed + içe aktarılan kitap verilerini birleştirip parçaları üret
  npm run build-hadith        # python scripts/build_hadith_layer.py
  npm run validate:hadith     # python scripts/build_hadith_layer.py --check
  # 3) Otomatik ayet-hadis bağlantılarını denetle (Phase 18)
  python scripts/audit_hadith_links.py --out scripts/hadith/link-audit-report.json --check
  ```
  Ham API önbelleği `scripts/raw/hadith/` altında tutulur (gitignore); normalize edilmiş ham kitap kayıtları `scripts/hadith/books/` altında sürüm kontrolündedir. İçe aktarım yalnızca tamsayı API hadis numaralarını alır; `bookNo`, `hadithNo` ve `inBookNo` aynen korunur. Arapça kaynak metni boş olan API satırları (ör. Kitap 78'de 6075 ve 6175, Kitap 76'da 5712 ve 5775) uydurma metin üretmemek için atlanır. Aynı komutları tekrar çalıştırmak aynı bayt çıktısını üretir; Wave 1–3 ham kitap kayıtları ve parçaları Wave 4 tarafından değiştirilmez.

## Yerel Geliştirme

```bash
npm install
npm run dev
```

Tarayıcıda `http://localhost:3000` adresini açın.

> Not: `public/data/firmament-graph.json`, `public/data/quran-verses.json` ve `public/data/hadith/*.json` dosyaları önceden üretilmiş olarak repoda yer alır. Kuran grafı için `python scripts/build_quran_graph.py`, hadis katmanı için `python scripts/build_hadith_layer.py` çalıştırabilirsiniz. `build_quran_graph.py`, hadis katmanına dokunmaz. Wave 1, Wave 2, Wave 3 ve Wave 4 içe aktarımı için önce `python scripts/ingest_bukhari_books.py`, ardından `python scripts/build_hadith_layer.py` çalıştırın. Faz 18 bağlantı denetimi `scripts/hadith/chapters.json` (Kitap 65 bâb başlıkları) ve `scripts/audit_hadith_links.py` ile deterministik olarak yeniden üretilebilir; rapor `scripts/hadith/link-audit-report.json` dosyasına yazılır.

## Vercel ile Tek Tıkla Deploy

Proje Vercel için sıfır ayar (zero-config) olarak hazırdır:

1. Bu klasörü GitHub'a pushlayın (veya Vercel CLI ile `vercel --prod` çalıştırın).
2. Vercel panelinde **Framework Preset: Next.js** otomatik tanınır.
3. Harici veritabanı veya gizli `.env` anahtarı gerekmez; **Deploy** butonuna basmanız yeterlidir.
