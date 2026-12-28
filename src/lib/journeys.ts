import type {
  GraphEdge,
  GraphNode,
  Locale,
  SupplementaryHadith,
} from "@/types/firmament";
import { EDGE_KIND_PRIORITY } from "./hadith";

export type JourneyEra = "meccan" | "medinan";

export interface SiretMilestoneDef {
  id: string;
  /** Calendar year for historical journeys (e.g. Sîret); omitted on thematic paths. */
  year?: number;
  /** Short step label used instead of a year on thematic paths. */
  tagTr?: string;
  tagEn?: string;
  era: JourneyEra;
  placeTr: string;
  placeEn: string;
  titleTr: string;
  titleEn: string;
  descTr: string;
  descEn: string;
  /**
   * Candidate `a:surah:ayah` anchors. The resolver picks the strongest node
   * actually present in the merged graph (most directly linked hadiths, then
   * most Quranic connections), preserving candidate order on ties.
   */
  ayahCandidates: string[];
  /** Maximum supplementary hadiths shown for this milestone (default 6). */
  maxHadiths?: number;
}

export interface SiretJourneyDef {
  id: string;
  /** URL-friendly identifier used by `?journey=` deep links. */
  slug: string;
  /** Additional accepted deep-link aliases. */
  aliases?: string[];
  shortLabelTr: string;
  shortLabelEn: string;
  titleTr: string;
  titleEn: string;
  descTr: string;
  descEn: string;
  /** Endpoint captions shown in the Journey Player footer. */
  startLabelTr: string;
  startLabelEn: string;
  endLabelTr: string;
  endLabelEn: string;
  milestones: SiretMilestoneDef[];
}

/**
 * Phase 25 — flagship chronological Guided Journey ("Sîret & Nübüvvet Yolu").
 * Seven verified milestone anchors trace the 23-year prophetic mission from
 * the First Revelation (610, Mecca) to the Completion of the Religion (632,
 * Farewell Pilgrimage), bridging the Meccan gold ring and the Medinan blue
 * ring of the 3D Firmament.
 */
export const SIRET_JOURNEY: SiretJourneyDef = {
  id: "j:siret_yolu",
  slug: "siret",
  aliases: ["siret_yolu"],
  shortLabelTr: "Sîret Yolu (610–632)",
  shortLabelEn: "Prophetic Journey (610–632)",
  titleTr: "Sîret Yolu: İlk Vahiyden Kemâle (23 Yıl)",
  titleEn: "Prophetic Journey: From First Revelation to Completion",
  descTr:
    "İlk vahiyden Vedâ Haccı'na uzanan 23 yıllık nübüvvet hattı: Mekkî altın halkadan Medenî mavi halkaya yedi doğrulanmış Kur'an durağı ve onlara bağlı Sahih-i Buhârî rivayetleri.",
  descEn:
    "The 23-year prophetic mission from the First Revelation to the Farewell Pilgrimage: seven verified Quranic stations and their supporting Sahih al-Bukhari narrations, bridging the Meccan gold ring to the Medinan blue ring.",
  startLabelTr: "Mekke 610",
  startLabelEn: "Mecca 610",
  endLabelTr: "Medine 632",
  endLabelEn: "Madinah 632",
  milestones: [
    {
      id: "first_revelation",
      year: 610,
      era: "meccan",
      placeTr: "Mekke · Hira",
      placeEn: "Mecca · Hira",
      titleTr: "İlk Vahiy",
      titleEn: "First Revelation",
      descTr:
        "Hira Mağarası'nda inen ilk ayetlerle vahiy başladı: «Yaratan Rabbinin adıyla oku!»",
      descEn:
        "The revelation begins in the Cave of Hira: “Recite in the name of your Lord who created.”",
      ayahCandidates: ["a:96:1"],
    },
    {
      id: "open_proclamation",
      year: 613,
      era: "meccan",
      placeTr: "Mekke",
      placeEn: "Mecca",
      titleTr: "Açıktan Tebliğ",
      titleEn: "Open Proclamation",
      descTr:
        "Üç yıllık gizli davetin ardından tebliğ açığa çıktı; en yakın akrabalar uyarıldı.",
      descEn:
        "After three years of quiet invitation, the call became public and the closest kin were warned.",
      ayahCandidates: ["a:26:214", "a:15:94"],
    },
    {
      id: "isra_mirac",
      year: 620,
      era: "meccan",
      placeTr: "Mekke · Kudüs",
      placeEn: "Mecca · Jerusalem",
      titleTr: "İsrâ ve Mi'râc",
      titleEn: "Night Journey & Ascension",
      descTr:
        "Hz. Peygamber bir gece Mescid-i Harâm'dan Mescid-i Aksâ'ya yürütüldü ve göklere yükseltildi.",
      descEn:
        "The Prophet was taken by night from al-Masjid al-Haram to al-Masjid al-Aqsa and ascended.",
      ayahCandidates: ["a:17:1"],
    },
    {
      id: "hijra",
      year: 622,
      era: "medinan",
      placeTr: "Sevr → Medine",
      placeEn: "Thawr → Madinah",
      titleTr: "Hicret",
      titleEn: "Migration to Madinah",
      descTr:
        "Sevr Mağarası'ndaki üç günün ardından Mekke'den Medine'ye hicret; Mekkî dönemden Medenî döneme dönüm noktası.",
      descEn:
        "After three days in the Cave of Thawr, the migration from Mecca to Madinah marks the Meccan-to-Medinan turning point.",
      ayahCandidates: ["a:9:40"],
    },
    {
      id: "qiblah",
      year: 623,
      era: "medinan",
      placeTr: "Medine",
      placeEn: "Madinah",
      titleTr: "Kıble Değişikliği",
      titleEn: "Change of Qiblah",
      descTr:
        "Kıble Mescid-i Aksâ'dan Mescid-i Harâm'a, Kâbe'ye çevrildi.",
      descEn:
        "The qiblah was turned from al-Masjid al-Aqsa to the Sacred Mosque, the Ka'bah.",
      ayahCandidates: ["a:2:144"],
    },
    {
      id: "badr",
      year: 624,
      era: "medinan",
      placeTr: "Medine · Bedir",
      placeEn: "Madinah · Badr",
      titleTr: "Bedir ve Furkân",
      titleEn: "Battle of Badr",
      descTr:
        "Bedir'de mü'minler az sayıda iken meleklerle desteklendi; hak ile bâtıl birbirinden ayrıldı.",
      descEn:
        "At Badr the believers, though few, were reinforced with angels; truth was distinguished from falsehood.",
      ayahCandidates: ["a:8:9", "a:3:123"],
    },
    {
      id: "completion",
      year: 632,
      era: "medinan",
      placeTr: "Vedâ Haccı · Arafat",
      placeEn: "Farewell Pilgrimage · Arafat",
      titleTr: "Dinin Kemâli",
      titleEn: "Completion of the Religion",
      descTr:
        "Vedâ Haccı'nda Arafat'ta inen ayetle din kemâle erdirildi ve nimet tamamlandı.",
      descEn:
        "At Arafat during the Farewell Pilgrimage, the verse declared the religion perfected and the favor completed.",
      ayahCandidates: ["a:5:3"],
    },
  ],
};

/**
 * Phase 30 — thematic Guided Journey through iconic Quranic supplications,
 * from Adam's repentance to the believers' prayer for a steadfast heart.
 * Every anchor is a verified `a:surah:ayah` node in firmament-graph.json.
 */
export const PROPHETIC_SUPPLICATIONS_JOURNEY: SiretJourneyDef = {
  id: "j:peygamber_dualari",
  slug: "peygamber_dualari",
  aliases: ["dualar", "prophetic_supplications"],
  shortLabelTr: "Peygamber Duaları",
  shortLabelEn: "Prophetic Supplications",
  titleTr: "Peygamber Duaları: Kalpten Yükselen Niyaz",
  titleEn: "Prophetic Supplications: Prayers of the Heart",
  descTr:
    "Hz. Âdem'den Hz. Mûsâ'ya ve mü'minlerin diline uzanan altı Kur'anî dua: tevbe, namaz, tevhid, sabır, kolaylık ve hidâyet.",
  descEn:
    "Six Quranic supplications from Adam, Abraham, Jonah, Job and Moses to the believers: repentance, prayer, tawhid, patience, ease and guidance.",
  startLabelTr: "Tevbe 7:23",
  startLabelEn: "Repentance 7:23",
  endLabelTr: "Hidâyet 3:8",
  endLabelEn: "Guidance 3:8",
  milestones: [
    {
      id: "adam_repentance",
      tagTr: "Tevbe",
      tagEn: "Repentance",
      era: "meccan",
      placeTr: "A'râf 7:23",
      placeEn: "Al-A'raf 7:23",
      titleTr: "Hz. Âdem: Rabbenâ Zalemnâ",
      titleEn: "Adam: Our Lord, We Have Wronged Ourselves",
      descTr:
        "İlk insanın tevbe duası: «Rabbimiz! Biz kendimize zulmettik; bizi bağışlamazsan ve bize merhamet etmezsen mutlaka hüsrana uğrayanlardan oluruz.»",
      descEn:
        "The prayer of repentance after the first fall: “Our Lord, we have wronged ourselves; if You do not forgive us and have mercy on us, we will surely be among the losers.”",
      ayahCandidates: ["a:7:23"],
    },
    {
      id: "ibrahim_prayer",
      tagTr: "Namaz",
      tagEn: "Prayer",
      era: "meccan",
      placeTr: "İbrâhîm 14:40",
      placeEn: "Ibrahim 14:40",
      titleTr: "Hz. İbrâhim: Namazı Dosdoğru Kılan Nesil",
      titleEn: "Abraham: A Generation That Establishes Prayer",
      descTr:
        "Hz. İbrâhim'in kendisi ve nesli için yakarışı: «Rabbim! Beni ve soyumdan gelecekleri namazı dosdoğru kılanlardan eyle; Rabbimiz, duamı kabul buyur.»",
      descEn:
        "Abraham's plea for himself and his offspring: “My Lord, make me and my descendants those who establish prayer; our Lord, accept my supplication.”",
      ayahCandidates: ["a:14:40"],
    },
    {
      id: "yunus_tawhid",
      tagTr: "Tevhid",
      tagEn: "Tawhid",
      era: "meccan",
      placeTr: "Enbiyâ 21:87",
      placeEn: "Al-Anbiya 21:87",
      titleTr: "Hz. Yûnus: Lâ İlâhe İllâ Ente",
      titleEn: "Jonah: There Is No God but You",
      descTr:
        "Karanlıklar içindeki Zünnûn duası: «Senden başka ilâh yoktur. Sen her türlü eksiklikten uzaksın. Şüphesiz ben zalimlerden oldum.»",
      descEn:
        "The prayer of Dhu al-Nun from the darkness: “There is no deity except You; exalted are You. Indeed, I have been of the wrongdoers.”",
      ayahCandidates: ["a:21:87"],
    },
    {
      id: "ayyub_patience",
      tagTr: "Sabır",
      tagEn: "Patience",
      era: "meccan",
      placeTr: "Enbiyâ 21:83",
      placeEn: "Al-Anbiya 21:83",
      titleTr: "Hz. Eyyûb: Sabır ve Şifa Duası",
      titleEn: "Job: Patience and Healing",
      descTr:
        "Hastalık ve sıkıntı karşısında sabrın zirvesi: «Rabbim! Şüphesiz bana bu dert dokundu; Sen merhametlilerin en merhametlisisin.»",
      descEn:
        "The summit of patience amid affliction: “My Lord, indeed adversity has touched me, and You are the Most Merciful of the merciful.”",
      ayahCandidates: ["a:21:83"],
    },
    {
      id: "musa_expansion",
      tagTr: "Kolaylık",
      tagEn: "Ease",
      era: "meccan",
      placeTr: "Tâhâ 20:25",
      placeEn: "Taha 20:25",
      titleTr: "Hz. Mûsâ: Rabbişrah Lî Sadrî",
      titleEn: "Moses: Expand My Chest for Me",
      descTr:
        "Ağır bir vazifeye hazırlanırken yükselen niyaz: «Rabbim! Göğsümü genişlet, işimi kolaylaştır ve dilimdeki düğümü çöz.»",
      descEn:
        "The plea before a heavy mission: “My Lord, expand for me my chest, ease for me my task, and untie the knot from my tongue.”",
      ayahCandidates: ["a:20:25"],
    },
    {
      id: "believers_guidance",
      tagTr: "Hidâyet",
      tagEn: "Guidance",
      era: "medinan",
      placeTr: "Âl-i İmrân 3:8",
      placeEn: "Ali 'Imran 3:8",
      titleTr: "Mü'minlerin Duası: Kalpleri Sabit Kıl",
      titleEn: "The Believers' Prayer: Keep Our Hearts Steadfast",
      descTr:
        "Hidâyetin lütuf olduğunu bilen kalplerin duası: «Rabbimiz! Bizi hidâyete erdirdikten sonra kalplerimizi eğriltme; bize katından rahmet bağışla.»",
      descEn:
        "The prayer of hearts that know guidance is a gift: “Our Lord, let not our hearts deviate after You have guided us, and grant us mercy from Yourself.”",
      ayahCandidates: ["a:3:8"],
    },
  ],
};

/**
 * Phase 30 — ethical backbone linking Meccan and Medinan revelation:
 * justice, guarding the tongue, humility, forgiveness and kindness to parents.
 */
export const MORAL_VIRTUES_JOURNEY: SiretJourneyDef = {
  id: "j:ahlak_erdemler",
  slug: "ahlak_erdemler",
  aliases: ["ahlak", "moral_virtues"],
  shortLabelTr: "Ahlâk & Erdemler",
  shortLabelEn: "Moral Virtues",
  titleTr: "Ahlâk ve Erdemler: Mekkî ve Medenî Omurga",
  titleEn: "Moral Virtues: The Meccan–Medinan Ethical Backbone",
  descTr:
    "Mekkî ve Medenî vahiyleri birbirine bağlayan beş ahlâkî mihenk: adalet ve ihsan, dilin muhafazası, tevazu, affetme ve anne-babaya iyilik.",
  descEn:
    "Five ethical touchstones bridging Meccan and Medinan revelation: justice and ihsan, guarding the tongue, humility, forgiveness and kindness to parents.",
  startLabelTr: "Adalet 16:90",
  startLabelEn: "Justice 16:90",
  endLabelTr: "Anne-Baba 17:23",
  endLabelEn: "Parents 17:23",
  milestones: [
    {
      id: "justice_ihsan",
      tagTr: "Adalet & İhsan",
      tagEn: "Justice & Ihsan",
      era: "meccan",
      placeTr: "Nahl 16:90",
      placeEn: "An-Nahl 16:90",
      titleTr: "Adalet, İhsan ve Akrabaya İyilik",
      titleEn: "Justice, Ihsan and Kindness to Kin",
      descTr:
        "Kur'an'ın ahlâkî özeti: «Allah adaleti, iyilik yapmayı ve akrabaya yardım etmeyi emreder; hayâsızlığı, kötülüğü ve zulmü yasaklar.»",
      descEn:
        "The Quran's ethical summary: “Indeed, Allah commands justice, good conduct and giving to relatives, and forbids immorality, wrongdoing and oppression.”",
      ayahCandidates: ["a:16:90"],
    },
    {
      id: "guard_tongue",
      tagTr: "Zan & Gıybet",
      tagEn: "Suspicion & Backbiting",
      era: "medinan",
      placeTr: "Hucurât 49:12",
      placeEn: "Al-Hujurat 49:12",
      titleTr: "Zandan, Tecessüsten ve Gıybetten Kaçınma",
      titleEn: "Avoiding Suspicion, Spying and Backbiting",
      descTr:
        "Toplumsal ahlâkın sınırları: «Zannın çoğundan sakının; gizlilikleri araştırmayın ve birbirinizin gıybetini yapmayın.»",
      descEn:
        "The boundaries of communal ethics: “Avoid much suspicion; do not spy on one another, and do not backbite one another.”",
      ayahCandidates: ["a:49:12"],
    },
    {
      id: "humility_dignity",
      tagTr: "Tevazu",
      tagEn: "Humility",
      era: "meccan",
      placeTr: "Furkân 25:63",
      placeEn: "Al-Furqan 25:63",
      titleTr: "Rahmân'ın Kulları: Tevazu ve Vakar",
      titleEn: "Servants of the Most Merciful: Humility and Dignity",
      descTr:
        "Mü'minin yeryüzündeki duruşu: «Rahmân'ın kulları yeryüzünde alçakgönüllükle yürürler; kendilerine cahilce söz söylendiğinde esenlik dileyip geçerler.»",
      descEn:
        "The believer's walk on earth: “The servants of the Most Merciful walk upon the earth humbly, and when the ignorant address them, they say, ‘Peace.’”",
      ayahCandidates: ["a:25:63"],
    },
    {
      id: "anger_forgiveness",
      tagTr: "Af",
      tagEn: "Forgiveness",
      era: "medinan",
      placeTr: "Âl-i İmrân 3:134",
      placeEn: "Ali 'Imran 3:134",
      titleTr: "Öfkeyi Yutmak ve İnsanları Affetmek",
      titleEn: "Swallowing Anger and Forgiving People",
      descTr:
        "Takvânın kalp terbiyesi: «Onlar bollukta da darlıkta da Allah yolunda harcar, öfkelerini yutar ve insanları affederler. Allah iyilik edenleri sever.»",
      descEn:
        "The inward discipline of taqwa: “They spend in ease and hardship, restrain anger and pardon people; Allah loves the doers of good.”",
      ayahCandidates: ["a:3:134"],
    },
    {
      id: "kindness_parents",
      tagTr: "Anne-Baba",
      tagEn: "Parents",
      era: "meccan",
      placeTr: "İsrâ 17:23",
      placeEn: "Al-Isra 17:23",
      titleTr: "Anne-Babaya İyilik ve «Öf» Dememek",
      titleEn: "Kindness to Parents Without Even a Word of Displeasure",
      descTr:
        "Ailede erdemin ölçüsü: «Rabbin, yalnız kendisine kulluk etmenizi ve ana-babanıza iyi davranmanızı emretti. Onlardan biri veya ikisi yaşlanırsa onlara ‘öf’ bile deme.»",
      descEn:
        "The measure of virtue in the family: “Your Lord has decreed that you worship none but Him and be kind to parents; do not say to them even ‘ugh.’”",
      ayahCandidates: ["a:17:23"],
    },
  ],
};

/**
 * Phase 30 — earliest Meccan revelation sequence (nuzul order 1–5) showing
 * how the Quranic discourse unfolds from the first command to read onward.
 */
export const FIRST_REVELATIONS_JOURNEY: SiretJourneyDef = {
  id: "j:nuzul_ilk_sureler",
  slug: "nuzul_ilk_sureler",
  aliases: ["nuzul", "ilk_sureler", "first_revelations"],
  shortLabelTr: "Nüzul Sırası: İlk Sureler",
  shortLabelEn: "Chronological First Revelations",
  titleTr: "Nüzul Sırası: İlk Sureler (Nüzul 1–5)",
  titleEn: "Chronological First Revelations (Nuzul 1–5)",
  descTr:
    "Vahyin açılış seyri: Alak, Kalem, Müzzemmil, Müddessir ve Fâtiha'dan ilk ayetlerle Kur'anî hitabın nasıl şekillendiğini izleyin.",
  descEn:
    "The opening arc of revelation: follow how the Quranic address takes shape through the first verses of Al-'Alaq, Al-Qalam, Al-Muzzammil, Al-Muddaththir and Al-Fatihah.",
  startLabelTr: "Alak 96:1",
  startLabelEn: "Al-'Alaq 96:1",
  endLabelTr: "Fâtiha 1:1",
  endLabelEn: "Al-Fatihah 1:1",
  milestones: [
    {
      id: "alaq_read",
      tagTr: "Alak",
      tagEn: "Al-'Alaq",
      era: "meccan",
      placeTr: "Alak 96:1",
      placeEn: "Al-'Alaq 96:1",
      titleTr: "Alak 96:1: «Yaratan Rabbinin Adıyla Oku!»",
      titleEn: "Al-'Alaq 96:1: “Recite in the Name of Your Lord Who Created”",
      descTr:
        "Nüzul sırası 1: İlk vahiy, okuma ve ilim emriyle başlar; insanı yaratan Rabbin adıyla oku denir.",
      descEn:
        "Nuzul order 1: The first revelation opens with the command to read, in the name of the Lord who created humankind.",
      ayahCandidates: ["a:96:1"],
    },
    {
      id: "qalam_pen",
      tagTr: "Kalem",
      tagEn: "Al-Qalam",
      era: "meccan",
      placeTr: "Kalem 68:1",
      placeEn: "Al-Qalam 68:1",
      titleTr: "Kalem 68:1: «Kaleme ve Yazdıklarına Andolsun»",
      titleEn: "Al-Qalam 68:1: “By the Pen and What They Inscribe”",
      descTr:
        "Nüzul sırası 2: Vahiy, kalemle yazılanlar üzerine yeminle ilmin ve ahlâkî sorumluluğun değerini pekiştirir.",
      descEn:
        "Nuzul order 2: Revelation swears by the pen and what is written, reinforcing the worth of knowledge and moral responsibility.",
      ayahCandidates: ["a:68:1"],
    },
    {
      id: "muzzammil_night",
      tagTr: "Müzzemmil",
      tagEn: "Al-Muzzammil",
      era: "meccan",
      placeTr: "Müzzemmil 73:1",
      placeEn: "Al-Muzzammil 73:1",
      titleTr: "Müzzemmil 73:1: «Ey Örtüsüne Bürünen!»",
      titleEn: "Al-Muzzammil 73:1: “O You Wrapped in Garments”",
      descTr:
        "Nüzul sırası 3: Gece kalkışı, ağır sözün taşınmasına hazırlık olarak kılınan manevî terbiye çağrısıdır.",
      descEn:
        "Nuzul order 3: The call to rise at night prepares the recipient to carry the weighty word through spiritual discipline.",
      ayahCandidates: ["a:73:1"],
    },
    {
      id: "muddaththir_warn",
      tagTr: "Müddessir",
      tagEn: "Al-Muddaththir",
      era: "meccan",
      placeTr: "Müddessir 74:1",
      placeEn: "Al-Muddaththir 74:1",
      titleTr: "Müddessir 74:1: «Ey Örtüsüne Bürünen!»",
      titleEn: "Al-Muddaththir 74:1: “O You Enveloped in a Cloak”",
      descTr:
        "Nüzul sırası 4: Hitap, kalkıp uyarma ve Rabbinin büyüklüğünü yüceltme emriyle tebliğ aşamasına geçer.",
      descEn:
        "Nuzul order 4: The address moves toward public warning, calling the recipient to arise, warn and magnify his Lord.",
      ayahCandidates: ["a:74:1"],
    },
    {
      id: "fatihah_praise",
      tagTr: "Fâtiha",
      tagEn: "Al-Fatihah",
      era: "meccan",
      placeTr: "Fâtiha 1:1",
      placeEn: "Al-Fatihah 1:1",
      titleTr: "Fâtiha 1:1: «Hamd, Âlemlerin Rabbi Allah'a Mahsustur»",
      titleEn: "Al-Fatihah 1:1: “Praise Be to Allah, Lord of the Worlds”",
      descTr:
        "Nüzul sırası 5: İlk surelerin hitabı, hamd ve rububiyet ikrarıyla Allah ile kul arasındaki dua ve ibadet ilişkisine bağlanır.",
      descEn:
        "Nuzul order 5: The opening sequence turns to praise and lordship, anchoring the relationship of worship and supplication between God and servant.",
      ayahCandidates: ["a:1:1"],
    },
  ],
};

export const CURATED_JOURNEYS: SiretJourneyDef[] = [
  SIRET_JOURNEY,
  PROPHETIC_SUPPLICATIONS_JOURNEY,
  MORAL_VIRTUES_JOURNEY,
  FIRST_REVELATIONS_JOURNEY,
];

/** New Phase 30 thematic paths surfaced next to the flagship Sîret journey. */
export const THEMATIC_JOURNEYS: SiretJourneyDef[] = [
  PROPHETIC_SUPPLICATIONS_JOURNEY,
  MORAL_VIRTUES_JOURNEY,
  FIRST_REVELATIONS_JOURNEY,
];

/**
 * Resolve a curated journey from a deep-link id, slug or alias (case-insensitive).
 */
export function findCuratedJourney(param: string): SiretJourneyDef | null {
  const key = param.trim().toLowerCase();
  if (!key) return null;
  for (const journey of CURATED_JOURNEYS) {
    if (journey.id.toLowerCase() === key) return journey;
    if (journey.slug.toLowerCase() === key) return journey;
    if (journey.aliases?.some((alias) => alias.toLowerCase() === key)) {
      return journey;
    }
  }
  return null;
}

export interface ResolvedJourneyStep {
  order: number;
  milestone: SiretMilestoneDef;
  node: GraphNode;
  supplementaryHadiths: SupplementaryHadith[];
}

export interface JourneyCanvasMilestone {
  nodeId: string;
  order: number;
  titleTr: string;
  titleEn: string;
  era: JourneyEra;
}

/** Minimal journey state consumed by the 3D Firmament canvas. */
export interface JourneyCanvasState {
  activeNodeId: string;
  /** Supporting hadith node ids for the active milestone only. */
  supportIds: string[];
  /** All resolved milestones in chronological order. */
  milestones: JourneyCanvasMilestone[];
}

export function getJourneyEraLabel(era: JourneyEra, locale: Locale): string {
  if (locale === "tr") return era === "meccan" ? "Mekkî" : "Medenî";
  return era === "meccan" ? "Meccan" : "Medinan";
}

export function formatJourneyBadge(
  milestone: Pick<SiretMilestoneDef, "year" | "tagTr" | "tagEn" | "era">,
  locale: Locale
): string {
  const eraLabel = getJourneyEraLabel(milestone.era, locale);
  const tag = locale === "tr" ? milestone.tagTr : milestone.tagEn;
  if (tag) return `${tag} · ${eraLabel}`;
  if (milestone.year != null) return `${milestone.year} · ${eraLabel}`;
  return eraLabel;
}

/** Short caption under the timeline dot: calendar year or thematic step tag. */
export function getJourneyTimelineLabel(
  milestone: Pick<SiretMilestoneDef, "year" | "tagTr" | "tagEn">,
  locale: Locale
): string {
  if (milestone.year != null) return String(milestone.year);
  return (locale === "tr" ? milestone.tagTr : milestone.tagEn) ?? "";
}

const JOURNEY_EDGE_KINDS = new Set(["asbab_nuzul", "explains", "confirms"]);

function isJourneyHadithEdge(edge: GraphEdge): boolean {
  if (!edge.kind || edge.l !== "hadith" || !JOURNEY_EDGE_KINDS.has(edge.kind)) {
    return false;
  }
  // Occasions of revelation must remain strictly curated; never surface an
  // inferred asbab_nuzul link in a guided journey.
  if (edge.kind === "asbab_nuzul") {
    return edge.verificationStatus === "curated";
  }
  return true;
}

/**
 * Choose the strongest available `a:surah:ayah` node among a milestone's
 * candidates. Directly linked hadiths weigh most (they power the journey's
 * supporting evidence cards and 3D arcs), followed by Quranic connections.
 */
function pickStrongestAyah(
  candidates: string[],
  nodesById: Map<string, GraphNode>,
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>
): GraphNode | null {
  let best: GraphNode | null = null;
  let bestScore = -1;

  for (const candidateId of candidates) {
    const node = nodesById.get(candidateId);
    if (!node || node.type !== "ayah") continue;
    let hadithLinks = 0;
    let quranLinks = 0;
    for (const { neighbor, edge } of adjacency.get(candidateId) ?? []) {
      if (isJourneyHadithEdge(edge)) {
        const hadith = nodesById.get(neighbor);
        if (hadith?.type === "hadith") hadithLinks++;
      } else if (edge.l !== "hadith") {
        const other = nodesById.get(neighbor);
        if (other && other.type !== "hadith" && other.type !== "narrator") {
          quranLinks++;
        }
      }
    }
    // asbab_nuzul is the strongest kind of evidence, so give it an extra nudge.
    let asbabBonus = 0;
    for (const { neighbor, edge } of adjacency.get(candidateId) ?? []) {
      if (isJourneyHadithEdge(edge) && edge.kind === "asbab_nuzul") {
        const hadith = nodesById.get(neighbor);
        if (hadith?.type === "hadith") asbabBonus += 1;
      }
    }
    const score = hadithLinks * 3 + asbabBonus * 2 + quranLinks;
    if (score > bestScore) {
      best = node;
      bestScore = score;
    }
  }
  return best;
}

const VERIFICATION_RANK: Record<string, number> = {
  curated: 0,
  cross_verified: 1,
  machine_linked: 2,
};

/**
 * Collect the supplementary Sahih al-Bukhari narrations directly attached to
 * an ayah via `asbab_nuzul` → `explains` → `confirms`, preserving that
 * evidence order. Within a kind, curated / cross-verified links come first,
 * then hadith number for a stable reading order.
 */
function collectJourneyHadiths(
  ayahId: string,
  nodesById: Map<string, GraphNode>,
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>,
  maxHadiths: number
): SupplementaryHadith[] {
  const out: SupplementaryHadith[] = [];
  const seen = new Set<string>();

  for (const { neighbor, edge } of adjacency.get(ayahId) ?? []) {
    if (!isJourneyHadithEdge(edge)) continue;
    const hadithNode = nodesById.get(neighbor);
    if (!hadithNode || hadithNode.type !== "hadith") continue;
    if (seen.has(hadithNode.id)) continue;
    seen.add(hadithNode.id);
    out.push({ node: hadithNode, edge });
  }

  out.sort((a, b) => {
    const kindA = a.edge.kind ?? "explains";
    const kindB = b.edge.kind ?? "explains";
    const priorityA = EDGE_KIND_PRIORITY[kindA] ?? 9;
    const priorityB = EDGE_KIND_PRIORITY[kindB] ?? 9;
    if (priorityA !== priorityB) return priorityA - priorityB;

    const verifyA = VERIFICATION_RANK[a.edge.verificationStatus ?? ""] ?? 3;
    const verifyB = VERIFICATION_RANK[b.edge.verificationStatus ?? ""] ?? 3;
    if (verifyA !== verifyB) return verifyA - verifyB;

    const numA = a.node.hadithRef?.hadithNo ?? Number.MAX_SAFE_INTEGER;
    const numB = b.node.hadithRef?.hadithNo ?? Number.MAX_SAFE_INTEGER;
    if (numA !== numB) return numA - numB;
    return a.node.id.localeCompare(b.node.id);
  });

  return out.slice(0, maxHadiths);
}

/**
 * Resolve any curated journey against the merged runtime graph. Missing
 * candidate nodes are skipped gracefully; every other milestone resolves to
 * its strongest `a:surah:ayah` node with its supporting hadiths attached.
 */
export function resolveJourney(
  journey: SiretJourneyDef,
  nodesById: Map<string, GraphNode>,
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>
): ResolvedJourneyStep[] {
  const steps: ResolvedJourneyStep[] = [];
  for (const milestone of journey.milestones) {
    const node = pickStrongestAyah(
      milestone.ayahCandidates,
      nodesById,
      adjacency
    );
    if (!node) continue;
    steps.push({
      order: steps.length + 1,
      milestone,
      node,
      supplementaryHadiths: collectJourneyHadiths(
        node.id,
        nodesById,
        adjacency,
        milestone.maxHadiths ?? 6
      ),
    });
  }
  return steps;
}

/** Backwards-compatible Sîret resolver wrapper. */
export function resolveSiretJourney(
  nodesById: Map<string, GraphNode>,
  adjacency: Map<string, { neighbor: string; edge: GraphEdge }[]>
): ResolvedJourneyStep[] {
  return resolveJourney(SIRET_JOURNEY, nodesById, adjacency);
}
