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
