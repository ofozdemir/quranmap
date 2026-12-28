import type { Locale } from "@/types/firmament";

export type GuideTabId =
  | "overview"
  | "methodology"
  | "verification"
  | "search"
  | "sources";

export interface GuideTabDef {
  id: GuideTabId;
  label: string;
}

export interface GuideSearchGroup {
  id: string;
  title: string;
  hint: string;
  examples: string[];
}

export interface GuideConnectExample {
  id: string;
  title: string;
  description: string;
  from: string;
  to: string;
  runLabel: string;
}

export interface GuideStatKey {
  key: "stars" | "edges" | "hadiths" | "books" | "narrators";
  label: string;
  hint: string;
}

export interface GuideContent {
  ui: {
    tooltip: string;
    newBadge: string;
    title: string;
    subtitle: string;
    closeLabel: string;
    tabsLabel: string;
    tabs: Record<GuideTabId, string>;
    shortTabs: Record<GuideTabId, string>;
  };
  overview: {
    heading: string;
    introParagraphs: string[];
    legendTitle: string;
    legendNote: string;
    legend: {
      key: "meccan" | "medinan" | "sahih" | "muallaq" | "narrator";
      label: string;
      description: string;
    }[];
    controlsTitle: string;
    controls: { keys: string; label: string }[];
    layoutsTitle: string;
    layoutsNote: string;
    layouts: {
      key: "rings" | "spiral" | "sphere";
      label: string;
      description: string;
    }[];
  };
  methodology: {
    heading: string;
    intro: string;
    items: {
      id: string;
      title: string;
      body: string;
      bullets?: string[];
    }[];
  };
  verification: {
    heading: string;
    intro: string;
    badges: {
      id: "curated" | "cross_verified" | "machine_linked";
      label: string;
      description: string;
    }[];
    orderTitle: string;
    orderIntro: string;
    orderSteps: { label: string; description: string }[];
    orderNote: string;
  };
  search: {
    heading: string;
    intro: string;
    groups: GuideSearchGroup[];
    connectTitle: string;
    connectIntro: string;
    connectExamples: GuideConnectExample[];
    modesTitle: string;
    modes: { label: string; description: string }[];
    evidenceTitle: string;
    evidence: string;
    clickHint: string;
    copyLabel: string;
    copiedLabel: string;
  };
  sources: {
    heading: string;
    intro: string;
    items: { id: string; title: string; body: string; meta?: string }[];
    statsTitle: string;
    stats: GuideStatKey[];
    statsNote: string;
    academicTitle: string;
    academic: string;
    feedbackTitle: string;
    feedbackBody: string;
    issueLabel: string;
    issueHint: string;
    wikiLabel: string;
    wikiHint: string;
    contactLabel: string;
    contactHint: string;
    externalNote: string;
  };
}

export const GUIDE_CONTENT: Record<Locale, GuideContent> = {
  tr: {
    ui: {
      tooltip: "Rehber & Metodoloji",
      newBadge: "Nasıl kullanılır?",
      title: "Rehber & Metodoloji",
      subtitle:
        "Kaynaklar, yöntem, doğrulama rozetleri, arama sözdizimi ve 3D arayüz kullanımı",
      closeLabel: "Rehberi kapat",
      tabsLabel: "Rehber bölümleri",
      tabs: {
        overview: "Genel Bakış & 3D Arayüz",
        methodology: "Yöntem & Analiz",
        verification: "Doğrulama Rozetleri",
        search: "Arama Sözdizimi & Bağ Kur",
        sources: "Kaynaklar & Kapsam",
      },
      shortTabs: {
        overview: "Genel",
        methodology: "Yöntem",
        verification: "Rozetler",
        search: "Arama",
        sources: "Kaynaklar",
      },
    },
    overview: {
      heading: "Kur'an-merkezli epistemoloji",
      introParagraphs: [
        "Bu atlas bilgi hiyerarşisini Kur'an'ın kendisi üzerine kurar. 114 surenin 6.236 ayeti, gök kubbenin iç halkalarında ışıldayan sekiz köşeli yıldızlardır: Mekkî ayetler altın, Medenî ayetler gök mavisi renktedir.",
        "Sahih-i Buhârî rivayetleri ise dış yörüngedeki Hadis Halkası'nda yumuşakça dönen küçük zümrüt noktalardır. Hadisler ana omurga değil; ayetlerin anlamını destekleyen tefsir/beyan ve yaşanmış bağlam katmanıdır.",
      ],
      legendTitle: "3D Sahne İşaret Rehberi",
      legendNote:
        "Lejant canlı 3D sahnedeki işaretlerle birebir aynıdır; alt bilgi çubuğunda da özetlenir.",
      legend: [
        {
          key: "meccan",
          label: "Sekiz köşeli altın yıldız",
          description: "Kur'an ayeti — Mekkî sure",
        },
        {
          key: "medinan",
          label: "Sekiz köşeli gök mavisi yıldız",
          description: "Kur'an ayeti — Medenî sure",
        },
        {
          key: "sahih",
          label: "Küçük zümrüt nokta",
          description: "Sahih hadis (Sahih-i Buhârî)",
        },
        {
          key: "muallaq",
          label: "Küçük kehribar nokta",
          description: "Muʿallaq hadis (senedinde açık kopukluk)",
        },
        {
          key: "narrator",
          label: "Mor içi boş halka",
          description: "Râvi (İsnad zinciri)",
        },
      ],
      controlsTitle: "Kullanım Kısayolları",
      controls: [
        { keys: "Sol tık + sürükle", label: "Döndür (Rotate)" },
        { keys: "Tekerlek", label: "Yakınlaştır (Zoom)" },
        { keys: "Sağ tık + sürükle", label: "Kaydır (Pan)" },
        { keys: "Tıkla", label: "İncele (Inspect)" },
        { keys: "Alt + ← / →", label: "Geçmişte geri / ileri" },
      ],
      layoutsTitle: "Üç 3D Yerleşim",
      layoutsNote:
        "Üst çubuktaki Halkalar / Sarmal / Küre düğmeleriyle anında geçiş yapabilirsiniz.",
      layouts: [
        {
          key: "rings",
          label: "Halkalar",
          description:
            "Gök Kubbe Halkaları: iç içe Mekkî/Medenî sure halkaları ve dış hadis yörüngesi.",
        },
        {
          key: "spiral",
          label: "Sarmal",
          description:
            "Nüzul Sarmalı: vahiy sırasına göre açılan kronolojik zaman sarmalı.",
        },
        {
          key: "sphere",
          label: "Küre",
          description:
            "Takımyıldızı Küre: kavram, kök ve kıssa ilişkilerini çevreleyen küresel ağ.",
        },
      ],
    },
    methodology: {
      heading: "Bağlantılar nasıl kurulur?",
      intro:
        "Bağlantılar iki katmanda kurulur: önce Kur'an'ın kendi iç yapısı (ayetler, kökler, kavramlar, şahıslar, kıssalar), ardından bu ayetlere bağlanan Sahih-i Buhârî rivayetleri. Aşağıda her ilişki türünün nasıl üretildiği sade dille açıklanmıştır.",
      items: [
        {
          id: "ayah-ayah",
          title: "Ayet ↔ Ayet (Müteşâbihât & Benzerlik)",
          body: "6.236 ayetin tamamı, ortak Arapça üç harfli kökler ve anlamsal benzerlik puanları üzerinden karşılaştırılır. Yüksek örtüşme skoru alan ayet çiftleri Müteşâbihât / benzerlik katmanında birbirine bağlanır.",
          bullets: [
            "Ortak Arapça kök paylaşımı",
            "Anlamsal benzerlik puanı",
            "6.236 ayet üzerinde tam tarama",
          ],
        },
        {
          id: "ayah-ontology",
          title: "Ayet ↔ Kök / Kavram / Şahsiyet / Kıssa",
          body: "Yapısal ontoloji haritası; ayetleri Arapça köklere, tematik kavramlara, peygamberlere/şahıslara, mekânlara, kavimlere ve kıssalara bağlar. Bu bağlar Kur'an içi keşfin omurgasını oluşturur.",
        },
        {
          id: "ayah-hadith",
          title: "Ayet ↔ Hadis",
          body: "Sabit bir commit'e (`df57907`) pinlenmiş Fawaz Ahmed Hadith API edisyonlarından deterministik bir hatla üretilir. Açık `surah:ayah` atıfları ile Kitap 65 (Tefsir) bâb başlıkları doğrulanır; normalize Arapça iktibas eşleşmeleri sıkı uzunluk ve destek şartlarını geçmelidir.",
          bullets: [
            "Asbab al-Nuzul asla otomatik çıkarılmaz; yalnızca elle küratörlü kayıtlarda bulunur.",
            "Kitap 65 (Tefsir) rivayetleri ayetle `explains` (açıklar) ilişkisiyle bağlanır.",
            "Diğer kitaplardaki rivayetler ayetle `confirms` (teyit eder) ilişkisiyle bağlanır.",
          ],
        },
        {
          id: "isnad",
          title: "İsnad & Ravî Zinciri",
          body: "Râvi isimleri yalnızca Arapça isnad metninde açıkça geçen isimlerden çıkarılır; hiçbir râvi tahminle eklenmez veya uydurulmaz. Zincirde eksik halka varsa durum açıkça `incomplete/muʿallaq` olarak işaretlenir ve hazfedilen hoca(lar) şeffaf bir boşluk olarak gösterilir.",
        },
      ],
    },
    verification: {
      heading: "Kaynak Rozetleri",
      intro:
        "Inspector'da gördüğünüz her kanıt bağlantısı, nasıl doğrulandığını gösteren bir kaynak rozeti taşır. Rozetler şeffaflık içindir: elle doğrulanmış bağlantı ile otomatik eşleşmeyi ayırt etmenizi sağlar.",
      badges: [
        {
          id: "curated",
          label: "Küratörlü",
          description:
            "Elle doğrulanmış çekirdek bağlantılar; tüm Sebeb-i Nüzul (Asbab al-Nuzul) kayıtları bu kategoridedir. Fethu'l-Bârî / Tecrid-i Sarih gibi klasik şerh ve tahkik kaynaklarına dayanır.",
        },
        {
          id: "cross_verified",
          label: "Çapraz Doğrulandı",
          description:
            "Otomatik hattın ürettiği ancak açık `surah:ayah` atıfları veya Kitap 65'teki (Tefsir) belirsiz olmayan bâb (chapter) başlıklarıyla desteklenen bağlantılar. Geçerli Kur'an düğümleri ve AR/TR/EN edisyonları üzerinden doğrulanır.",
        },
        {
          id: "machine_linked",
          label: "Otomatik Bağlantı",
          description:
            "Normalize Arapça metin/iktibas eşleşmesiyle kurulan ve sıkı uzunluk ile çok dilli destek şartlarını geçen bağlantılar. Kısa veya zayıf yanlış pozitifler denetlenir ve budanır.",
        },
      ],
      orderTitle: "Hadis Kartlarının Gösterim Sırası",
      orderIntro:
        "Bir ayete bağlı hadisler Inspector ve Connect kartlarında her zaman aynı kanıt hiyerarşisiyle sıralanır:",
      orderSteps: [
        {
          label: "Sebeb-i Nüzul",
          description: "Ayetin iniş sebebi / bağlamı (yalnızca küratörlü kayıtlar)",
        },
        {
          label: "Açıklayan Hadis",
          description: "`explains` — ayeti tefsir eden rivayet (Kitap 65)",
        },
        {
          label: "Teyit Eden Hadis",
          description: "`confirms` — ayeti destekleyen / tatbik eden rivayet",
        },
      ],
      orderNote:
        "Bu sıra tüm arayüzde tutarlıdır; Sebeb-i Nüzul ve destekleyici hadisler ana Connect yolunun adımı sayılmaz.",
    },
    search: {
      heading: "Arama Sözdizimi & Bağ Kur",
      intro:
        "Omni-arama çubuğuna sure:ayet, hadis numarası, kavram/kök adı veya doğal dille akıllı sorgu yazabilirsiniz. Aşağıdaki örnek çiplere tıklayın: rehber kapanır ve sorgu anında uygulamada çalışır.",
      groups: [
        {
          id: "ayah",
          title: "Sure:Ayet",
          hint: "Belirli bir ayete uçar ve Inspector'da açar.",
          examples: ["2:255", "5:3", "2:238"],
        },
        {
          id: "hadith",
          title: "Hadis Arama",
          hint: "Buhârî numarasıyla doğrudan rivayete gider; `buhari` / `hadis` temsili rivayetleri getirir.",
          examples: ["Buhari 8", "Bukhari 45", "Buhari 4810", "buhari", "hadis"],
        },
        {
          id: "concept",
          title: "Kavramlar & Kökler",
          hint: "Tematik kavram düğümlerine veya Arapça köklere ulaşır.",
          examples: ["rahmet", "tövbe", "رحم"],
        },
        {
          id: "smart",
          title: "Akıllı Sorgular",
          hint: "Doğal dilde niyet anlar: konuya bağlı hadisleri 3D uzayda vurgular.",
          examples: ["Namazı açıklayan hadisler"],
        },
      ],
      connectTitle: "Bağ Kur (Connect) Örnekleri",
      connectIntro:
        "Bağ Kur, iki düğüm arasındaki yolu daima Kur'an omurgası üzerinden çizer; hadisler yolun adımı değil, ayetlerin destekleyici beyanıdır. Bir örneğe tıklayın: rehber kapanır ve yol 3D uzayda çizilir.",
      connectExamples: [
        {
          id: "salat-maghfirah",
          title: "Salât (Namaz), Duâ ve Zikir → Mağfiret (Bağışlanma)",
          description:
            "Kavramdan kavrama yol: Özet Omurga (Concise) kısa kavram omurgasını ve satır içi Dayanak Ayetler'i gösterir; Ayetli Yol (Verse-Rich) doğrudan ayet düğümlerinden geçer ve bağlı hadisleri kendiliğinden ekler.",
          from: "c:salat_dua",
          to: "c:maghfirah",
          runLabel: "Yolu çiz",
        },
        {
          id: "bakara-238-255",
          title: "Bakara 2:238 → Bakara 2:255",
          description:
            "Kur'an-merkezli yol: ayetten ayete bağlantı kurar, yol üzerindeki ayetlere bağlı Sahih-i Buhârî rivayetlerini destekleyici kartlar olarak ekler.",
          from: "a:2:238",
          to: "a:2:255",
          runLabel: "Yolu çiz",
        },
      ],
      modesTitle: "Yol Modları",
      modes: [
        {
          label: "Özet Omurga / Concise",
          description:
            "Kısa kavram omurgası çizer; doğrudan kavram-kavram adımlarında Dayanak Ayetler satır içi açılır.",
        },
        {
          label: "Ayetli Yol / Verse-Rich",
          description:
            "Yol ayet düğümlerinden geçecek şekilde yönlendirilir; bağlı hadisler kendiliğinden eklenir.",
        },
      ],
      evidenceTitle: "Dayanak Ayetler (satır içi)",
      evidence:
        "Kenar etiketindeki `surah:ayah` referansları ve iki kavramın ortak bağlı olduğu ayetler, tıklanabilir ayet kartları olarak yolun içinde gösterilir.",
      clickHint:
        "Çalıştırmak için çipe tıklayın • Metni kopyalamak için kopyala simgesine basın",
      copyLabel: "Kopyala",
      copiedLabel: "Kopyalandı",
    },
    sources: {
      heading: "Kaynaklar & Kapsam",
      intro:
        "Bu çalışma açık kaynaklı edisyon ve veri kümelerini şeffaf biçimde bir araya getirir:",
      items: [
        {
          id: "quran",
          title: "Kur'an Metni & Mealler",
          body: "Arapça Kur'an metni, Türkçe meal (Diyanet) ve İngilizce meal (Sahih International) ile Arapça kök morfolojisi verileri kullanılır.",
        },
        {
          id: "hadith",
          title: "Sahih al-Bukhari",
          body: "Fawaz Ahmed Hadith API (Unlicense) üzerinden Arapça, Türkçe ve İngilizce edisyonlar; sabit commit ve 1–7563 numaralandırma şemasıyla pinlenmiştir.",
          meta: "Commit: df57907be35291c91ad6a6691180e22ca9920784 (df57907)",
        },
      ],
      statsTitle: "Canlı Kapsam",
      stats: [
        {
          key: "stars",
          label: "Toplam yıldız",
          hint: "Kur'an, hadis ve râvi düğümlerinin toplamı",
        },
        { key: "edges", label: "Bağlantı", hint: "Graftaki toplam kenar" },
        {
          key: "hadiths",
          label: "Sahih-i Buhârî rivayeti",
          hint: "Yüklü grafa alınmış hadisler",
        },
        { key: "books", label: "Kitap", hint: "İngest edilen Buhârî kitapları" },
        {
          key: "narrators",
          label: "Râvi (İsnad)",
          hint: "Benzersiz râvi düğümleri",
        },
      ],
      statsNote:
        "Sayımlar yüklü graf verisinden canlı hesaplanır ve alt bilgi çubuğundaki değerlerle aynıdır.",
      academicTitle: "Akademik Not",
      academic:
        "Bu proje dijital bir keşif aracıdır; fetva veya kesin tefsir otoritesi değildir. Bağlantılar keşif ve araştırmaya yardımcı olmak için sunulur. Dini hüküm ve ayrıntılı anlam için lütfen birincil klasik kaynaklara ve yetkin âlimlere başvurun.",
      feedbackTitle: "Geri Bildirim & Dokümantasyon",
      feedbackBody:
        "Bağlantı hatası, eksik tercüme, sebeb-i nüzul önerisi veya teknik bir sorun mu buldunuz? GitHub üzerinden yapılandırılmış bir kayıt açın ya da teknik wiki'yi inceleyin.",
      issueLabel: "Hata Bildir / Geri Bildirim",
      issueHint: "GitHub Issues üzerinden şablonla yeni kayıt açın",
      wikiLabel: "Wiki / Teknik Dokümantasyon",
      wikiHint: "Kullanım kılavuzu, metodoloji ve mimari notları",
      contactLabel: "İletişim (Faruk Özdemir)",
      contactHint: "GitHub kullanmayanlar için alternatif iletişim formu",
      externalNote: "Tüm bağlantılar yeni sekmede açılır.",
    },
  },
  en: {
    ui: {
      tooltip: "Guide & Methodology",
      newBadge: "New here?",
      title: "Guide & Methodology",
      subtitle:
        "Sources, methodology, verification badges, search syntax and 3D interface guide",
      closeLabel: "Close guide",
      tabsLabel: "Guide sections",
      tabs: {
        overview: "Overview & 3D UI",
        methodology: "Methodology",
        verification: "Verification",
        search: "Search & Connect",
        sources: "Sources & Credits",
      },
      shortTabs: {
        overview: "Overview",
        methodology: "Method",
        verification: "Badges",
        search: "Search",
        sources: "Sources",
      },
    },
    overview: {
      heading: "Quran-first epistemology",
      introParagraphs: [
        "This atlas builds its knowledge hierarchy on the Quran itself. The 6,236 ayahs of the 114 surahs are eight-pointed stars shining in the inner rings of the firmament: Meccan ayahs in gold, Medinan ayahs in sky blue.",
        "Sahih al-Bukhari narrations are small emerald dots orbiting gently on the outer Hadith Ring. Hadiths are not the main backbone; they are a supporting layer of commentary (bayan/tafsir) and lived context for the verses.",
      ],
      legendTitle: "3D Scene Marker Legend",
      legendNote:
        "This legend matches the live 3D scene markers one-to-one and is summarized in the footer bar.",
      legend: [
        {
          key: "meccan",
          label: "Eight-pointed gold star",
          description: "Quranic ayah — Meccan surah",
        },
        {
          key: "medinan",
          label: "Eight-pointed sky-blue star",
          description: "Quranic ayah — Medinan surah",
        },
        {
          key: "sahih",
          label: "Small emerald dot",
          description: "Sahih hadith (Sahih al-Bukhari)",
        },
        {
          key: "muallaq",
          label: "Small amber dot",
          description: "Muʿallaq hadith (explicitly incomplete chain)",
        },
        {
          key: "narrator",
          label: "Violet hollow ring",
          description: "Narrator (Isnad chain)",
        },
      ],
      controlsTitle: "Controls Cheat-Sheet",
      controls: [
        { keys: "Left-drag", label: "Rotate" },
        { keys: "Scroll", label: "Zoom" },
        { keys: "Right-drag", label: "Pan" },
        { keys: "Click", label: "Inspect" },
        { keys: "Alt + ← / →", label: "History Back / Forward" },
      ],
      layoutsTitle: "Three 3D Layouts",
      layoutsNote:
        "Switch instantly with the Rings / Spiral / Sphere buttons in the top bar.",
      layouts: [
        {
          key: "rings",
          label: "Rings",
          description:
            "Firmament Rings: nested Meccan/Medinan surah rings and the outer hadith orbit.",
        },
        {
          key: "spiral",
          label: "Spiral",
          description:
            "Revelation Spiral: a chronological timeline winding through revelation order.",
        },
        {
          key: "sphere",
          label: "Sphere",
          description:
            "Constellation Sphere: a global web of concept, root and story relations.",
        },
      ],
    },
    methodology: {
      heading: "How relationships are built",
      intro:
        "Links are built in two layers: first the Quran's own internal structure (verses, roots, concepts, figures, stories), then the Sahih al-Bukhari narrations tied to those verses. Below is a plain-language explanation of how each relationship type is produced.",
      items: [
        {
          id: "ayah-ayah",
          title: "Ayah ↔ Ayah (Mutashabihat & Similarity)",
          body: "All 6,236 ayahs are compared through shared Arabic triliteral roots and semantic similarity scores. Verse pairs with high overlap are linked in the Mutashabihat / similarity layer.",
          bullets: [
            "Shared Arabic root usage",
            "Semantic similarity score",
            "Full scan across 6,236 ayahs",
          ],
        },
        {
          id: "ayah-ontology",
          title: "Ayah ↔ Root / Concept / Figure / Story",
          body: "The structural ontology maps verses to Arabic roots, thematic concepts, prophets/figures, places, nations, and stories. These links form the backbone of Quran-internal exploration.",
        },
        {
          id: "ayah-hadith",
          title: "Ayah ↔ Hadith",
          body: "Built by a deterministic pipeline pinned to a fixed commit (`df57907`) of Fawaz Ahmed's Hadith API editions. Explicit `surah:ayah` citations and Book 65 (Tafsir) chapter headings are verified; normalized Arabic quotation matches must pass strict length and corroboration thresholds.",
          bullets: [
            "Asbab al-Nuzul is never auto-inferred; it appears only in hand-curated entries.",
            "Book 65 (Tafsir) narrations link to verses as `explains`.",
            "Narrations from other books link to verses as `confirms`.",
          ],
        },
        {
          id: "isnad",
          title: "Isnad & Narrator Chain",
          body: "Narrator names are extracted strictly from explicit names in the Arabic isnad text; no narrator is guessed or invented. Whenever a link is missing, the chain is explicitly marked `incomplete/muʿallaq` and omitted teachers are shown as a transparent gap.",
        },
      ],
    },
    verification: {
      heading: "Provenance Badges",
      intro:
        "Every evidence link you see in the Inspector carries a provenance badge showing how it was verified. The badges exist for transparency: they let you distinguish hand-verified links from automated matches.",
      badges: [
        {
          id: "curated",
          label: "Curated",
          description:
            "Hand-verified seed links; all Asbab al-Nuzul entries belong to this category. They rely on classical commentary and tahqiq sources such as Fath al-Bari and Tecrid-i Sarih.",
        },
        {
          id: "cross_verified",
          label: "Cross-Verified",
          description:
            "Automated links backed by explicit `surah:ayah` citations or unambiguous Book 65 (Tafsir) chapter (`bab`) headings, verified against valid Quranic nodes and AR/TR/EN editions.",
        },
        {
          id: "machine_linked",
          label: "Machine-Linked",
          description:
            "Normalized Arabic quotation matches passing strict length and corroboration thresholds. Short or weak false positives are audited and pruned.",
        },
      ],
      orderTitle: "Display Order of Hadith Cards",
      orderIntro:
        "Hadiths attached to an ayah are always ordered by the same evidence hierarchy in Inspector and Connect cards:",
      orderSteps: [
        {
          label: "Asbab al-Nuzul",
          description: "Occasion / context of revelation (curated entries only)",
        },
        {
          label: "Explaining Hadith",
          description: "`explains` — narration commenting on the verse (Book 65)",
        },
        {
          label: "Confirming Hadith",
          description: "`confirms` — narration supporting / applying the verse",
        },
      ],
      orderNote:
        "This order is consistent across the interface; Asbab al-Nuzul and supplementary hadiths are never counted as steps of the main Connect path.",
    },
    search: {
      heading: "Search Syntax & Connect",
      intro:
        "In the omni-search bar you can type a surah:ayah reference, a hadith number, a concept/root name, or a natural-language smart query. Click any example chip below: the guide closes and the query runs directly in the app.",
      groups: [
        {
          id: "ayah",
          title: "Surah:Ayah",
          hint: "Flies to a specific verse and opens it in the Inspector.",
          examples: ["2:255", "5:3", "2:238"],
        },
        {
          id: "hadith",
          title: "Hadith Lookup",
          hint: "Jumps straight to a Bukhari number; `buhari` / `hadis` returns representative narrations.",
          examples: ["Buhari 8", "Bukhari 45", "Buhari 4810", "buhari", "hadis"],
        },
        {
          id: "concept",
          title: "Concepts & Roots",
          hint: "Reaches thematic concept nodes or Arabic roots.",
          examples: ["rahmet", "tövbe", "رحم"],
        },
        {
          id: "smart",
          title: "Smart Queries",
          hint: "Understands natural-language intent and highlights topic-linked hadiths in 3D.",
          examples: ["Hadiths explaining prayer"],
        },
      ],
      connectTitle: "Connect Examples",
      connectIntro:
        "Connect always traces paths along the Quranic backbone; hadiths are not steps of the path but supporting bayan for their verses. Click an example: the guide closes and the path is traced in 3D.",
      connectExamples: [
        {
          id: "salat-maghfirah",
          title: "Prayer, Supplication & Remembrance → Forgiveness (Maghfirah)",
          description:
            "Concept-to-concept path: Concise Backbone shows the short concept chain plus inline Evidence Ayahs; Verse-Rich Path routes directly through ayah nodes and automatically surfaces their linked hadiths.",
          from: "c:salat_dua",
          to: "c:maghfirah",
          runLabel: "Trace path",
        },
        {
          id: "bakara-238-255",
          title: "Al-Baqarah 2:238 → Al-Baqarah 2:255",
          description:
            "Quran-first path: connects verse to verse and attaches linked Sahih al-Bukhari narrations as supplementary cards along the way.",
          from: "a:2:238",
          to: "a:2:255",
          runLabel: "Trace path",
        },
      ],
      modesTitle: "Path Modes",
      modes: [
        {
          label: "Concise Backbone",
          description:
            "Draws a short concept backbone; Evidence Ayahs are expanded inline on direct concept-to-concept steps.",
        },
        {
          label: "Verse-Rich Path",
          description:
            "Routes the path through ayah nodes and surfaces their linked hadiths automatically.",
        },
      ],
      evidenceTitle: "Evidence Ayahs (inline)",
      evidence:
        "`surah:ayah` references parsed from the edge label and shared verses connected to both concepts are shown as clickable verse cards inside the path.",
      clickHint:
        "Click a chip to run • Press the copy icon to copy its text",
      copyLabel: "Copy",
      copiedLabel: "Copied",
    },
    sources: {
      heading: "Sources & Credits",
      intro:
        "This work brings together open-source editions and datasets transparently:",
      items: [
        {
          id: "quran",
          title: "Quranic Text & Translations",
          body: "Arabic Quran text, Turkish translation (Diyanet), English translation (Sahih International), and Arabic root morphology data are used.",
        },
        {
          id: "hadith",
          title: "Sahih al-Bukhari",
          body: "Arabic, Turkish and English editions via Fawaz Ahmed Hadith API (Unlicense), pinned to a fixed commit and the 1–7563 numbering scheme.",
          meta: "Commit: df57907be35291c91ad6a6691180e22ca9920784 (df57907)",
        },
      ],
      statsTitle: "Live Coverage",
      stats: [
        {
          key: "stars",
          label: "Total stars",
          hint: "Quran, hadith and narrator nodes combined",
        },
        { key: "edges", label: "Links", hint: "Total edges in the graph" },
        {
          key: "hadiths",
          label: "Sahih al-Bukhari narrations",
          hint: "Hadiths in the loaded graph",
        },
        { key: "books", label: "Books", hint: "Ingested Bukhari books" },
        {
          key: "narrators",
          label: "Narrators (Isnad)",
          hint: "Unique narrator nodes",
        },
      ],
      statsNote:
        "Counts are computed live from the loaded graph data and match the values in the footer bar.",
      academicTitle: "Academic Note",
      academic:
        "This project is a digital exploration tool, not a fatwa or definitive tafsir authority. Links are provided to aid exploration and study. For religious rulings and detailed meaning, always consult primary classical sources and qualified scholars.",
      feedbackTitle: "Feedback & Documentation",
      feedbackBody:
        "Found a link error, a missing translation, an asbab al-nuzul suggestion, or a technical issue? Open a structured GitHub issue or browse the technical wiki.",
      issueLabel: "Report Issue / Feedback",
      issueHint: "Open a new structured GitHub issue",
      wikiLabel: "Wiki / Technical Docs",
      wikiHint: "User guide, methodology and architecture notes",
      contactLabel: "Contact (Faruk Özdemir)",
      contactHint: "Alternative contact form for non-GitHub users",
      externalNote: "All links open in a new tab.",
    },
  },
};
