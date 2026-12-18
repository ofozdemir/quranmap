# Kuran Gök Kubbesi — Quran Firmament 3D

The Anselm Project'in *Firmament* mimarisinden esinlenen, Kuran-ı Kerim'in **114 suresini**, **6.236 ayetini**, **Arapça morfolojik köklerini**, **peygamberlerini**, **kavimlerini**, **kıssalarını**, **mekânlarını** ve **tematik kavramlarını** etkileşimli bir 3D yıldız haritası üzerinde keşfetmenizi sağlayan web uygulaması.

## Özellikler

- **Tam Kuran Kapsamı (6.516+ Yıldız Düğümü):**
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

## Yerel Geliştirme

```bash
npm install
npm run dev
```

Tarayıcıda `http://localhost:3000` adresini açın.

> Not: `public/data/firmament-graph.json` ve `public/data/quran-verses.json` dosyaları önceden üretilmiş olarak repoda yer alır; yeniden üretmek isterseniz `python scripts/build_quran_graph.py` çalıştırabilirsiniz.

## Vercel ile Tek Tıkla Deploy

Proje Vercel için sıfır ayar (zero-config) olarak hazırdır:

1. Bu klasörü GitHub'a pushlayın (veya Vercel CLI ile `vercel --prod` çalıştırın).
2. Vercel panelinde **Framework Preset: Next.js** otomatik tanınır.
3. Harici veritabanı veya gizli `.env` anahtarı gerekmez; **Deploy** butonuna basmanız yeterlidir.
