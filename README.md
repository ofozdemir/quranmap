# Kuran Gök Kubbesi — Quran Firmament 3D

The Anselm Project'in *Firmament* mimarisinden esinlenen, Kuran-ı Kerim'in **114 suresini**, **6.236 ayetini**, **Arapça morfolojik köklerini**, **peygamberlerini**, **kavimlerini**, **kıssalarını**, **mekânlarını** ve **tematik kavramlarını** etkileşimli bir 3D yıldız haritası üzerinde keşfetmenizi sağlayan web uygulaması.

## Özellikler

- **Tam Kuran Kapsamı (6.519 Kuran düğümü + 15 hadis + 63 râvi):**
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
  - 15 seçili Sahih al-Bukhari rivayeti (Kitâbü'l-Îmân, Kitâbü's-Salât, Kitâbü't-Tefsîr ve Âyetü'l-Kürsî rivayeti); biri açık boşluklu **muʿallak** (Buhârî 4786)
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

### Hadis Verisi ve Kaynak

- Kaynak: [Fawaz Ahmed Hadith API](https://github.com/fawazahmed0/hadith-api), **The Unlicense**; manifest `scripts/hadith/manifest.json` içinde commit `df57907be35291c91ad6a6691180e22ca9920784`, edisyonlar ve 1–7563 numaralandırma şeması sabitlenmiştir.
- Arapça metin kaynaktan aynen alınır. İngilizce metin Dr. Muhammad Muhsin Khan çevirisidir (Buhârî 32'deki 6:83 baskı hatası 6:82 olarak düzeltilmiştir). Türkçe metinlerde Fethu'l-Bari şerhi ve dipnotlar çıkarılmış, bariz OCR hataları düzeltilmiştir; Buhârî 4786'nın bozuk Türkçe metni Arapça ve İngilizceden yeniden çevrilmiştir.
- Râvi güvenilirlik etiketleri Taqri'bü't-Tehzîb, Tehzîbü'l-Kemâl ve Siyer gibi temel ricâl kaynaklarındaki değerlendirmelerin kısa özetleridir; ayrıntılı bir isnad tahlilinin yerini tutmaz.
- `public/data/firmament-graph.json` Faz 10 ontoloji kenarlarıyla güncellenmiştir. Çalışma zamanında temel graf ile kompakt `public/data/hadith/bukhari-meta.json` birleştirilir. Hadis metinleri kitap bazlı parçalara (`public/data/hadith/books/01-revelation.json`, `02-belief.json`, `08-prayer.json`, `65-tafsir.json` …) ayrılmıştır; `books-index.json` kitap numarasını parça yoluna ve hadis sayısına eşler. Bir hadis incelendiğinde yalnızca ilgili kitabın parçası bir kez getirilir ve bellekte önbelleğe alınır; râvi biyografileri `bukhari-narrators.json` dosyasından, arama dizini ise `bukhari-search.json` dosyasından tembel yüklenir.
- `asbab_nuzul`, `explains` ve `confirms` kenarlarının her biri `verificationStatus` (`curated` | `cross_verified` | `machine_linked`) taşır; Inspector'da klasik tahkik (Fethu'l-Bârî / Tecrid-i Sarih) ile otomatik bağlantıları ayırt eden ince bir rozet gösterilir.
- Veri katmanını yeniden üretmek/doğrulamak için: `npm run build-hadith` ve `npm run validate:hadith`.

## Yerel Geliştirme

```bash
npm install
npm run dev
```

Tarayıcıda `http://localhost:3000` adresini açın.

> Not: `public/data/firmament-graph.json`, `public/data/quran-verses.json` ve `public/data/hadith/*.json` dosyaları önceden üretilmiş olarak repoda yer alır. Kuran grafı için `python scripts/build_quran_graph.py`, hadis katmanı için `python scripts/build_hadith_layer.py` çalıştırabilirsiniz. `build_quran_graph.py`, hadis katmanına dokunmaz.

## Vercel ile Tek Tıkla Deploy

Proje Vercel için sıfır ayar (zero-config) olarak hazırdır:

1. Bu klasörü GitHub'a pushlayın (veya Vercel CLI ile `vercel --prod` çalıştırın).
2. Vercel panelinde **Framework Preset: Next.js** otomatik tanınır.
3. Harici veritabanı veya gizli `.env` anahtarı gerekmez; **Deploy** butonuna basmanız yeterlidir.
