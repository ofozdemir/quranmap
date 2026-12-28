# -*- coding: utf-8 -*-
"""Curated Quranic Knowledge Graph Ontology: Prophets, People, Nations, Places, Stories, Concepts, Roots, and Edges."""

ONTOLOGY_NODES = [
    # ================= PROPHETS & KEY FIGURES (person) =================
    {
        "id": "p:adem", "type": "person", "nameTr": "Hz. Âdem (a.s.)", "nameEn": "Prophet Adam (AS)", "nameAr": "آدم",
        "descTr": "İlk insan ve ilk peygamber. Topraktan yaratılışı, kendisine isimlerin öğretilmesi, meleklerin secdesi ve yeryüzünde halife kılınması anlatılır.",
        "descEn": "The first human and first prophet. Created from clay, taught the names of all things, honored by the angels' prostration, and appointed vicegerent on earth.",
        "aliases": ["Adem", "Adam", "Halife", "Safiyullah", "آدم"],
        "keyAyahs": ["2:30", "2:31", "2:34", "2:37", "3:33", "3:59", "7:11", "7:23", "15:28", "17:61", "20:115", "38:71"]
    },
    {
        "id": "p:havva", "type": "person", "nameTr": "Hz. Havvâ", "nameEn": "Hawwa (Eve)", "nameAr": "حواء",
        "descTr": "Hz. Âdem'in eşi ve insanlığın annesi; Kuran'da 'zevce' (eş) olarak zikredilir ve aynı özden (nefs-i vâhide) yaratılış vurgulanır.",
        "descEn": "Spouse of Prophet Adam and mother of humanity; referenced in the Quran as created from a single soul (nafs wahida) alongside Adam.",
        "aliases": ["Havva", "Eve", "Hawwa", "Zevce"],
        "keyAyahs": ["2:35", "4:1", "7:19", "7:23", "7:189", "20:117"]
    },
    {
        "id": "p:idris", "type": "person", "nameTr": "Hz. İdrîs (a.s.)", "nameEn": "Prophet Idris (AS)", "nameAr": "إدريس",
        "descTr": "Doğru sözlü (sıddîk) bir peygamber olarak anılır ve yüce bir makama yükseltildiği bildirilir.",
        "descEn": "Described in the Quran as a truthful prophet (siddiq) raised to an exalted station.",
        "aliases": ["Idris", "İdris", "Enoch", "إدريس"],
        "keyAyahs": ["19:56", "19:57", "21:85"]
    },
    {
        "id": "p:nuh", "type": "person", "nameTr": "Hz. Nûh (a.s.)", "nameEn": "Prophet Noah (AS)", "nameAr": "نوح",
        "descTr": "Kavmini 950 yıl tevhide çağıran ülü'l-azm peygamber. Gemi inşası ve Tufan kıssası ile sabır ve duanın sembolüdür.",
        "descEn": "One of the steadfast (Ulu'l-Azm) messengers who called his people for 950 years, built the Ark, and survived the Great Flood.",
        "aliases": ["Nuh", "Noah", "Şeyhül Enbiya", "نوح"],
        "keyAyahs": ["7:59", "10:71", "11:25", "11:37", "11:42", "23:23", "26:105", "29:14", "54:9", "71:1"]
    },
    {
        "id": "p:hud", "type": "person", "nameTr": "Hz. Hûd (a.s.)", "nameEn": "Prophet Hud (AS)", "nameAr": "هود",
        "descTr": "Güçlü ve kibirli Âd kavmine gönderilen peygamber. Kendi adıyla anılan 11. sure vardır.",
        "descEn": "Messenger sent to the mighty people of 'Ad; Surah 11 is named after him.",
        "aliases": ["Hud", "Hûd", "هود"],
        "keyAyahs": ["7:65", "11:50", "11:58", "26:124", "46:21"]
    },
    {
        "id": "p:salih", "type": "person", "nameTr": "Hz. Sâlih (a.s.)", "nameEn": "Prophet Salih (AS)", "nameAr": "صالح",
        "descTr": "Kayaları oyan Semûd kavmine mucize olarak verilen dişi deve (Nâkatullah) ile gönderilen peygamber.",
        "descEn": "Prophet sent to Thamud with the miraculous she-camel as a clear sign.",
        "aliases": ["Salih", "Sâlih", "Saleh", "صالح"],
        "keyAyahs": ["7:73", "11:61", "26:141", "27:45", "54:27", "91:11"]
    },
    {
        "id": "p:ibrahim", "type": "person", "nameTr": "Hz. İbrâhim (a.s.)", "nameEn": "Prophet Abraham (AS)", "nameAr": "إبراهيم",
        "descTr": "Halîlullah (Allah'ın dostu), hanîf tevhid önderi. Gök cisimleri üzerinden akıl yürütmesi, ateşe atılışı ve oğlu İsmâil ile Kâbe'yi yükseltmesi anlatılır.",
        "descEn": "Khalilullah (Friend of God) and patriarch of monotheism (hanif), tested through fire and sacrifice, who raised the foundations of the Kaaba.",
        "aliases": ["Ibrahim", "İbrahim", "Abraham", "Halilullah", "Hanif", "إبراهيم"],
        "keyAyahs": ["2:124", "2:127", "2:258", "2:260", "3:67", "6:75", "14:35", "16:120", "19:41", "21:51", "21:69", "37:83"]
    },
    {
        "id": "p:lut", "type": "person", "nameTr": "Hz. Lût (a.s.)", "nameEn": "Prophet Lot (AS)", "nameAr": "لوط",
        "descTr": "Hz. İbrâhim'in çağdaşı ve akrabası olup ahlâkî sapkınlığa karşı kavmini uyaran peygamber.",
        "descEn": "Contemporary and nephew of Abraham, sent to warn his people against moral corruption.",
        "aliases": ["Lut", "Lût", "Lot", "لوط"],
        "keyAyahs": ["7:80", "11:77", "15:61", "21:74", "26:160", "29:28", "54:33"]
    },
    {
        "id": "p:ismail", "type": "person", "nameTr": "Hz. İsmâil (a.s.)", "nameEn": "Prophet Ishmael (AS)", "nameAr": "إسماعيل",
        "descTr": "Hz. İbrâhim'in büyük oğlu; sabırla teslimiyeti, Zemzem'in çıktığı Mekke vadisi ve Kâbe'nin inşasındaki rolüyle öne çıkar.",
        "descEn": "Eldest son of Abraham, exemplifying patience and submission, co-builder of the Kaaba in Makkah.",
        "aliases": ["Ismail", "İsmail", "Ishmael", "Zebihullah", "إسماعيل"],
        "keyAyahs": ["2:125", "2:127", "14:39", "19:54", "21:85", "37:102"]
    },
    {
        "id": "p:ishak", "type": "person", "nameTr": "Hz. İshâk (a.s.)", "nameEn": "Prophet Isaac (AS)", "nameAr": "إسحاق",
        "descTr": "Hz. İbrâhim'e yaşlılığında müjdelenen sâlih ve bilgin peygamber oğlu.",
        "descEn": "Righteous and knowledgeable prophet promised to Abraham in his old age.",
        "aliases": ["Ishak", "İshak", "Isaac", "إسحاق"],
        "keyAyahs": ["11:71", "19:49", "21:72", "37:112", "38:45"]
    },
    {
        "id": "p:yakub", "type": "person", "nameTr": "Hz. Ya'kûb (a.s.)", "nameEn": "Prophet Jacob (AS)", "nameAr": "يعقوب",
        "descTr": "İsrâil lakabıyla da bilinen, Hz. İshâk'ın oğlu ve Hz. Yûsuf'un babası. 'Sabr-ı Cemîl' (güzel sabır) örneğidir.",
        "descEn": "Son of Isaac and father of Joseph, also known as Israel, renowned for 'Sabr Jamil' (beautiful patience).",
        "aliases": ["Yakub", "Yakup", "Jacob", "İsrail", "يعقوب"],
        "keyAyahs": ["2:132", "12:18", "12:83", "12:86", "19:49", "21:72", "38:45"]
    },
    {
        "id": "p:yusuf", "type": "person", "nameTr": "Hz. Yûsuf (a.s.)", "nameEn": "Prophet Joseph (AS)", "nameAr": "يوسف",
        "descTr": "Kıssası Kuran'da 'Ahsenü'l-Kasas' (kıssaların en güzeli) olarak nitelenen; rüya tabiri, iffet, sabır ve bağışlayıcılık timsali peygamber.",
        "descEn": "His narrative is called 'the most beautiful of stories' (Ahsan al-Qasas), embodying chastity, dream interpretation, patience, and forgiveness.",
        "aliases": ["Yusuf", "Joseph", "Sıddık", "يوسف"],
        "keyAyahs": ["12:4", "12:21", "12:33", "12:55", "12:90", "12:101", "40:34"]
    },
    {
        "id": "p:eyyub", "type": "person", "nameTr": "Hz. Eyyûb (a.s.)", "nameEn": "Prophet Job (AS)", "nameAr": "أيوب",
        "descTr": "Ağır hastalık ve kayıplar karşısında Rabbine sığınan, sabır ve teslimiyet örneği peygamber.",
        "descEn": "Archetype of steadfast patience and devotion amidst severe affliction and loss.",
        "aliases": ["Eyyub", "Eyüp", "Job", "أيوب"],
        "keyAyahs": ["21:83", "21:84", "38:41", "38:44"]
    },
    {
        "id": "p:suayb", "type": "person", "nameTr": "Hz. Şuayb (a.s.)", "nameEn": "Prophet Shu'ayb (AS)", "nameAr": "شعيب",
        "descTr": "Medyen ve Eyke halkını ölçüde-tartıda dürüstlüğe ve tevhide davet eden hatip peygamber.",
        "descEn": "Prophet sent to Midian and Aykah preaching monotheism and economic justice in weights and measures.",
        "aliases": ["Suayb", "Şuayb", "Shuayb", "Hatibül Enbiya", "شعيب"],
        "keyAyahs": ["7:85", "11:84", "26:177", "29:36"]
    },
    {
        "id": "p:musa", "type": "person", "nameTr": "Hz. Mûsâ (a.s.)", "nameEn": "Prophet Moses (AS)", "nameAr": "موسى",
        "descTr": "Kuran'da adı en çok geçen peygamber (136 kez). Kelîmullah (Allah'ın konuştuğu), Firavun'a karşı kıyamı, Kızıldeniz mucizesi, Tûr-i Sînâ'da Tevrat'ı alışı anlatılır.",
        "descEn": "The most frequently mentioned prophet in the Quran (136 times). Kalimullah (spoken to by God), liberator from Pharaoh, and recipient of the Torah at Sinai.",
        "aliases": ["Musa", "Mûsâ", "Moses", "Kelimullah", "موسى"],
        "keyAyahs": ["2:51", "7:143", "18:60", "20:9", "20:25", "20:77", "26:63", "28:7", "28:24", "79:15"]
    },
    {
        "id": "p:harun", "type": "person", "nameTr": "Hz. Hârûn (a.s.)", "nameEn": "Prophet Aaron (AS)", "nameAr": "هارون",
        "descTr": "Hz. Mûsâ'nın kardeşi, duası üzerine kendisine yardımcı kılınan fasih konuşmalı peygamber.",
        "descEn": "Brother and appointed prophetic helper of Moses, noted for his eloquence.",
        "aliases": ["Harun", "Aaron", "هارون"],
        "keyAyahs": ["19:53", "20:29", "20:90", "25:35", "28:34"]
    },
    {
        "id": "p:davud", "type": "person", "nameTr": "Hz. Dâvûd (a.s.)", "nameEn": "Prophet David (AS)", "nameAr": "داوود",
        "descTr": "Zebûr verilen, dağların ve kuşların kendisiyle tesbih ettiği, hikmet ve adalet sahibi hükümdar-peygamber.",
        "descEn": "King-prophet given the Psalms (Zabur), joined by mountains and birds in glorifying God, famed for wisdom and just judgment.",
        "aliases": ["Davud", "Davut", "David", "داوود"],
        "keyAyahs": ["2:251", "17:55", "21:79", "34:10", "38:17", "38:26"]
    },
    {
        "id": "p:suleyman", "type": "person", "nameTr": "Hz. Süleymân (a.s.)", "nameEn": "Prophet Solomon (AS)", "nameAr": "سليمان",
        "descTr": "Hz. Dâvûd'un oğlu; rüzgâr, cinler ve kuşların dilini anlama ilmi verilen şükür ehli hükümdar-peygamber.",
        "descEn": "Son of David, granted dominion over the wind, jinn, and speech of birds, remembered for gratitude and wisdom.",
        "aliases": ["Suleyman", "Süleyman", "Solomon", "سليمان"],
        "keyAyahs": ["2:102", "21:78", "27:16", "27:19", "27:40", "34:12", "38:30"]
    },
    {
        "id": "p:ilyas", "type": "person", "nameTr": "Hz. İlyâs (a.s.)", "nameEn": "Prophet Elijah (AS)", "nameAr": "إلياس",
        "descTr": "Ba'l putuna tapan kavmini bir olan Allah'a davet eden seçkin peygamber.",
        "descEn": "Prophet who called his people away from worshipping Ba'l back to the Creator.",
        "aliases": ["Ilyas", "İlyas", "Elijah", "إلياس"],
        "keyAyahs": ["6:85", "37:123", "37:130"]
    },
    {
        "id": "p:elyesa", "type": "person", "nameTr": "Hz. Elyesa‘ (a.s.)", "nameEn": "Prophet Elisha (AS)", "nameAr": "اليسع",
        "descTr": "Hz. İlyâs'tan sonra Benî İsrâîl'e rehberlik eden seçkin peygamber.",
        "descEn": "Righteous prophet chosen above the worlds who succeeded Elijah.",
        "aliases": ["Elyesa", "Elisha", "اليسع"],
        "keyAyahs": ["6:86", "38:48"]
    },
    {
        "id": "p:zulkifl", "type": "person", "nameTr": "Hz. Zülkifl (a.s.)", "nameEn": "Prophet Dhul-Kifl (AS)", "nameAr": "ذو الكفل",
        "descTr": "Sabırlı ve sâlih kullardan biri olarak övülen peygamber.",
        "descEn": "Praised in the Quran alongside Ismail and Idris among the patient and righteous.",
        "aliases": ["Zulkifl", "Zülkifl", "Dhul-Kifl", "ذو الكفل"],
        "keyAyahs": ["21:85", "38:48"]
    },
    {
        "id": "p:yunus", "type": "person", "nameTr": "Hz. Yûnus (a.s.)", "nameEn": "Prophet Jonah (AS)", "nameAr": "يونس",
        "descTr": "Zünnûn (balık sahibi); karanlıklar içinde 'Lâ ilâhe illâ ente sübhâneke...' duasıyla kurtuluşa eren ve kavmi iman eden peygamber.",
        "descEn": "Dhun-Nun (Companion of the Fish), whose prayer in the depths of darkness brought deliverance and whose people believed.",
        "aliases": ["Yunus", "Jonah", "Zünnun", "Zunnun", "يونس"],
        "keyAyahs": ["10:98", "21:87", "21:88", "37:139", "68:48"]
    },
    {
        "id": "p:zekeriyya", "type": "person", "nameTr": "Hz. Zekeriyyâ (a.s.)", "nameEn": "Prophet Zechariah (AS)", "nameAr": "زكريا",
        "descTr": "Hz. Meryem'in hamisi; ilerlemiş yaşında gizli ve samimi duasıyla Hz. Yahyâ ile müjdelenen peygamber.",
        "descEn": "Guardian of Mary whose quiet, heartfelt prayer in old age was answered with John (Yahya).",
        "aliases": ["Zekeriyya", "Zekeriya", "Zechariah", "زكريا"],
        "keyAyahs": ["3:37", "3:38", "19:2", "21:89"]
    },
    {
        "id": "p:yahya", "type": "person", "nameTr": "Hz. Yahyâ (a.s.)", "nameEn": "Prophet John (AS)", "nameAr": "يحيى",
        "descTr": "Çocukluğunda hikmet verilen, şefkatli, tertemiz (zekiyy) ve anne-babasına iyilik eden peygamber.",
        "descEn": "Granted wisdom as a child, known for compassion, purity, and devotion to his parents.",
        "aliases": ["Yahya", "Yahyâ", "John", "يحيى"],
        "keyAyahs": ["3:39", "19:7", "19:12", "21:90"]
    },
    {
        "id": "p:isa", "type": "person", "nameTr": "Hz. Îsâ (a.s.)", "nameEn": "Prophet Jesus (AS)", "nameAr": "عيسى",
        "descTr": "Mesîh, Kelimetullah ve Rûhullah; Hz. Meryem'den babasız mucizevi doğumu, İncil'i tebliği, beşikte konuşması ve Allah'ın kulu/resulü oluşu vurgulanır.",
        "descEn": "Al-Masih, Word and Spirit from God, born miraculously to Mary, given the Injil, speaking in the cradle as God's servant and messenger.",
        "aliases": ["Isa", "Îsâ", "İsa", "Jesus", "Mesih", "Ruhullah", "İbn Meryem", "عيسى"],
        "keyAyahs": ["2:87", "3:45", "3:59", "4:157", "4:171", "5:110", "19:30", "43:59", "61:6"]
    },
    {
        "id": "p:muhammed", "type": "person", "nameTr": "Hz. Muhammed (s.a.v.)", "nameEn": "Prophet Muhammad (PBUH)", "nameAr": "محمد",
        "descTr": "Hâtemü'l-Enbiyâ (peygamberlerin sonuncusu) ve Rahmeten li'l-Âlemîn (âlemlere rahmet). Kendisine Kuran-ı Kerim vahyedilmiştir.",
        "descEn": "Seal of the Prophets (Khatam an-Nabiyyin) and Mercy to the Worlds, recipient of the final Quranic revelation.",
        "aliases": ["Muhammed", "Muhammad", "Ahmed", "Resulullah", "Hatemül Enbiya", "محمد", "أحمد"],
        "keyAyahs": ["3:144", "21:107", "33:21", "33:40", "47:2", "48:29", "61:6", "68:4", "93:1"]
    },
    {
        "id": "p:meryem", "type": "person", "nameTr": "Hz. Meryem", "nameEn": "Mary (Maryam)", "nameAr": "مريم",
        "descTr": "Kuran'da adı açıkça zikredilen tek kadın; iffet, ihlas ve teslimiyetin zirve şahsiyeti. Kendi adıyla anılan 19. sure vardır.",
        "descEn": "The only woman named directly in the Quran; honored above the women of the worlds for purity and devotion.",
        "aliases": ["Meryem", "Maryam", "Mary", "Sıddıka", "مريم"],
        "keyAyahs": ["3:36", "3:42", "19:16", "19:27", "21:91", "66:12"]
    },
    {
        "id": "p:lokman", "type": "person", "nameTr": "Hz. Lokmân", "nameEn": "Luqman the Wise", "nameAr": "لقمان",
        "descTr": "Kendisine hikmet verilen; oğluna tevhid, şükür, anne-babaya iyilik, namaz, sabır ve alçakgönüllülük öğütleriyle tanınan bilge şahsiyet.",
        "descEn": "Sage granted wisdom (hikmah), renowned for his timeless counsel to his son on gratitude, humility, and righteousness.",
        "aliases": ["Lokman", "Luqman", "Hakim", "لقمان"],
        "keyAyahs": ["31:12", "31:13", "31:17", "31:18"]
    },
    {
        "id": "p:zulkarneyn", "type": "person", "nameTr": "Zülkarneyn", "nameEn": "Dhul-Qarnayn", "nameAr": "ذو القرنين",
        "descTr": "Yeryüzünün doğusuna ve batısına sefer eden, adaletle hükmeden ve Ye'cûc-Me'cûc'e karşı demir-bakır seddi inşa eden kudretli yönetici.",
        "descEn": "Righteous ruler who journeyed from west to east and constructed the iron-and-copper barrier against Gog and Magog.",
        "aliases": ["Zulkarneyn", "Zülkarneyn", "Dhul-Qarnayn", "ذو القرنين"],
        "keyAyahs": ["18:83", "18:86", "18:94", "18:98"]
    },
    {
        "id": "p:hizir", "type": "person", "nameTr": "Hızır (Salih Kul)", "nameEn": "Al-Khidr (Righteous Servant)", "nameAr": "الخضر",
        "descTr": "Kuran'da 'katımızdan bir rahmet ve ledün ilmi verdiğimiz kul' olarak geçen ve Hz. Mûsâ ile hikmet yolculuğuna çıkan bilge kul.",
        "descEn": "The servant endowed with divine mercy and esoteric wisdom (ladunni knowledge) whom Prophet Moses accompanied.",
        "aliases": ["Hizir", "Hızır", "Khidr", "Salih Kul"],
        "keyAyahs": ["18:65", "18:71", "18:78", "18:82"]
    },
    {
        "id": "p:asiye", "type": "person", "nameTr": "Hz. Âsiye (Firavun'un Eşi)", "nameEn": "Asiyah (Wife of Pharaoh)", "nameAr": "آسية",
        "descTr": "Firavun'un sarayında zulme karşı imanı seçen ve 'Rabbim, bana katında cennette bir ev yap' duasıyla müminlere örnek gösterilen kadın.",
        "descEn": "Wife of Pharaoh who stood firm in faith against tyranny, cited as an exemplar for all believers.",
        "aliases": ["Asiye", "Âsiye", "Asiyah", "Firavunun Eşi"],
        "keyAyahs": ["28:9", "66:11"]
    },
    {
        "id": "p:firavun", "type": "person", "nameTr": "Firavun", "nameEn": "Pharaoh (Fir'awn)", "nameAr": "فرعون",
        "descTr": "Mısır'da ilahlık iddiasında bulunan, Benî İsrâîl'e zulmeden ve Hz. Mûsâ'nın mücadelesine karşı Kızıldeniz'de boğulan kibir sembolü hükümdar.",
        "descEn": "Tyrannical ruler of Egypt who claimed divinity, oppressed the Israelites, and drowned pursuing Moses.",
        "aliases": ["Firavun", "Pharaoh", "Firawn", "فرعون"],
        "keyAyahs": ["2:49", "10:90", "20:24", "28:4", "40:26", "79:24", "89:10"]
    },
    {
        "id": "p:karun", "type": "person", "nameTr": "Kârûn", "nameEn": "Qarun (Korah)", "nameAr": "قارون",
        "descTr": "Hz. Mûsâ'nın kavminden olup hazinelerinin anahtarlarını güçlü toplulukların zor taşıdığı, malıyla şımarıp yerin dibine geçirilen şahıs.",
        "descEn": "Wealthy contemporary of Moses whose arrogance over his treasures led to his being swallowed by the earth.",
        "aliases": ["Karun", "Kârûn", "Qarun", "Korah", "قارون"],
        "keyAyahs": ["28:76", "28:79", "28:81", "29:39", "40:24"]
    },
    {
        "id": "p:belkis", "type": "person", "nameTr": "Belkıs (Sebe Melikesi)", "nameEn": "Queen of Sheba (Bilqis)", "nameAr": "بلقيس",
        "descTr": "İstişare ve feraset sahibi Sebe kraliçesi; Hz. Süleymân ile mektuplaşmasının ardından hakikati görüp teslim olmuştur.",
        "descEn": "Consultative Queen of Sheba who recognized truth after her encounter with Prophet Solomon and submitted to God.",
        "aliases": ["Belkis", "Belkıs", "Sebe Melikesi", "Queen of Sheba", "Bilqis"],
        "keyAyahs": ["27:23", "27:32", "27:42", "27:44"]
    },
    {
        "id": "p:imran", "type": "person", "nameTr": "İmrân (Âl-i İmrân)", "nameEn": "Imran (House of Imran)", "nameAr": "عمران",
        "descTr": "Hz. Meryem'in babası; ailesi (Âl-i İmrân) Kuran'da Âdem ve Nûh aileleriyle birlikte seçkin kılınmış ve 3. sureye adını vermiştir.",
        "descEn": "Father of Mary whose household is honored alongside Adam, Noah, and Abraham in Surah 3.",
        "aliases": ["Imran", "İmran", "Al-i İmran", "عمران"],
        "keyAyahs": ["3:33", "3:35", "66:12"]
    },

    # ================= NATIONS & GROUPS (nation) =================
    {
        "id": "n:nuh_kavmi", "type": "nation", "nameTr": "Kavm-i Nûh", "nameEn": "People of Noah", "nameAr": "قوم نوح",
        "descTr": "Putperestlikte ısrar eden ve Tufan ile helâk olan ilk büyük inkârcı topluluk.",
        "descEn": "The first major people warned across centuries who persisted in idol worship and perished in the Flood.",
        "aliases": ["Nuh Kavmi", "Kavm-i Nuh", "People of Noah"],
        "keyAyahs": ["7:59", "11:25", "25:37", "54:9", "71:1"]
    },
    {
        "id": "n:ad", "type": "nation", "nameTr": "Âd Kavmi", "nameEn": "People of 'Ad", "nameAr": "عاد",
        "descTr": "Ahkâf bölgesinde yüksek sütunlu İrem şehrini kuran, güçleriyle böbürlenip fırtına ile helâk edilen kavim.",
        "descEn": "Mighty builders of Iram of the Pillars who grew arrogant and were destroyed by a furious wind.",
        "aliases": ["Ad Kavmi", "Âd", "Ad", "عاد"],
        "keyAyahs": ["7:65", "11:50", "41:15", "46:21", "54:18", "69:6", "89:6"]
    },
    {
        "id": "n:semud", "type": "nation", "nameTr": "Semûd Kavmi", "nameEn": "People of Thamud", "nameAr": "ثمود",
        "descTr": "Hicr bölgesinde kayaları yontarak evler yapan, mucize deveyi keserek azabı hak eden kavim.",
        "descEn": "Carvers of rock dwellings in Al-Hijr who hamstrung the miraculous she-camel.",
        "aliases": ["Semud", "Semûd", "Thamud", "ثمود"],
        "keyAyahs": ["7:73", "11:61", "15:80", "26:141", "54:23", "89:9", "91:11"]
    },
    {
        "id": "n:beni_israil", "type": "nation", "nameTr": "Benî İsrâîl (İsrâiloğulları)", "nameEn": "Children of Israel", "nameAr": "بنو إسرائيل",
        "descTr": "Hz. Ya'kûb'un soyundan gelen, Mısır esaretinden Hz. Mûsâ ile kurtarılan ve içlerinden birçok peygamber çıkan topluluk.",
        "descEn": "Descendants of Jacob delivered from Pharaoh's bondage through Moses and given scripture and prophets.",
        "aliases": ["Beni Israil", "İsrailoğulları", "Children of Israel", "بنو إسرائيل"],
        "keyAyahs": ["2:40", "2:47", "5:12", "7:138", "17:2", "20:80", "45:16"]
    },
    {
        "id": "n:ehl_kitab", "type": "nation", "nameTr": "Ehl-i Kitâb", "nameEn": "People of the Book", "nameAr": "أهل الكتاب",
        "descTr": "Kendilerine daha önce Tevrat ve İncil gibi ilâhî kitap verilmiş olan Yahudi ve Hıristiyan topluluklar; ortak kelimeye (kelime-i sevâ) çağrılırlar.",
        "descEn": "Communities of earlier scripture (Torah and Gospel), invited in the Quran to a common word of pure monotheism.",
        "aliases": ["Ehli Kitap", "Ehl-i Kitab", "People of the Book", "أهل الكتاب"],
        "keyAyahs": ["2:62", "3:64", "3:110", "3:113", "5:69", "29:46"]
    },
    {
        "id": "n:kureys", "type": "nation", "nameTr": "Kureyş", "nameEn": "Quraysh", "nameAr": "قريش",
        "descTr": "Kâbe'nin muhafızlığını yapan, kış ve yaz ticaret yolculuklarıyla güven içinde yaşatılan Mekke kabilesi.",
        "descEn": "Tribe of Makkah entrusted with the Sanctuary and blessed with secure seasonal trade caravans.",
        "aliases": ["Kureys", "Kureyş", "Quraysh", "قريش"],
        "keyAyahs": ["106:1", "106:2", "106:3", "106:4"]
    },
    {
        "id": "n:ensar_muhacir", "type": "nation", "nameTr": "Muhâcirler ve Ensâr", "nameEn": "Muhajirun & Ansar", "nameAr": "المهاجرون والأنصار",
        "descTr": "İman uğruna Mekke'den hicret eden Muhacirler ile Medine'de onları kardeşlikle kucaklayan Ensâr.",
        "descEn": "The Emigrants from Makkah and the Helpers of Madinah united in exemplary brotherhood and sacrifice.",
        "aliases": ["Ensar", "Muhacir", "Muhacirun", "Ansar"],
        "keyAyahs": ["8:72", "8:74", "9:100", "9:117", "59:8", "59:9"]
    },
    {
        "id": "n:ashab_kehf", "type": "nation", "nameTr": "Ashâb-ı Kehf", "nameEn": "Companions of the Cave", "nameAr": "أصحاب الكهف",
        "descTr": "Zulme ve şirke karşı inançlarını korumak için mağaraya sığınan ve yüzyıllarca uyutulan genç müminler.",
        "descEn": "Righteous youths who took refuge in a cave to preserve their faith and were miraculously preserved across centuries.",
        "aliases": ["Ashabi Kehf", "Ashab-ı Kehf", "Companions of the Cave", "Yedi Uyurlar"],
        "keyAyahs": ["18:9", "18:10", "18:13", "18:18", "18:25"]
    },
    {
        "id": "n:yecuc_mecuc", "type": "nation", "nameTr": "Ye'cûc ve Me'cûc", "nameEn": "Gog and Magog", "nameAr": "يأجوج ومأجوج",
        "descTr": "Yeryüzünde bozgunculuk çıkaran ve Zülkarneyn tarafından set ile engellenen topluluklar.",
        "descEn": "Corrupting forces walled off behind Dhul-Qarnayn's barrier until the appointed promise.",
        "aliases": ["Yecuc", "Mecuc", "Gog and Magog", "يأجوج ومأجوج"],
        "keyAyahs": ["18:94", "18:98", "21:96"]
    },
    {
        "id": "n:havariler", "type": "nation", "nameTr": "Havârîler", "nameEn": "The Disciples (Hawariyyun)", "nameAr": "الحواريون",
        "descTr": "Hz. Îsâ'nın 'Allah'ın dinine yardımcılarım kim?' çağrısına 'Biziz!' diyerek icabet eden seçkin arkadaşları.",
        "descEn": "Devoted disciples of Jesus who pledged to be helpers in the cause of God.",
        "aliases": ["Havariler", "Disciples", "Hawariyyun", "الحواريون"],
        "keyAyahs": ["3:52", "5:111", "5:112", "61:14"]
    },
    {
        "id": "n:muminler", "type": "nation", "nameTr": "Mü'minler", "nameEn": "The Believers", "nameAr": "المؤمنون",
        "descTr": "Kalpleri Allah anıldığında ürperen, namazda huşûlu, sözüne sadık ve kardeşliği yaşatan iman topluluğu.",
        "descEn": "Community of faith characterized by humility in prayer, trustworthiness, mutual care, and remembrance of God.",
        "aliases": ["Muminler", "Müminler", "Believers", "المؤمنون"],
        "keyAyahs": ["2:285", "8:2", "9:71", "23:1", "49:10", "49:15"]
    },
    {
        "id": "n:munafiklar", "type": "nation", "nameTr": "Münâfıklar", "nameEn": "The Hypocrites", "nameAr": "المنافقون",
        "descTr": "Dilleriyle iman ettiğini söyleyip kalplerinde ikilik barındıran, Kuran'da başlı başına sureyle tahlil edilen topluluk.",
        "descEn": "Those professing outward belief while concealing duplicity; analyzed in depth in Surah Al-Munafiqun and Al-Baqarah.",
        "aliases": ["Munafiklar", "Münafıklar", "Hypocrites", "المنافقون"],
        "keyAyahs": ["2:8", "2:14", "4:142", "9:67", "63:1", "63:4"]
    },

    # ================= PLACES (place) =================
    {
        "id": "pl:mekke", "type": "place", "nameTr": "Mekke (Bekke / Ümmü'l-Kurâ)", "nameEn": "Makkah (Bakkah)", "nameAr": "مكة / بكة",
        "descTr": "Şehirlerin anası, güvenli belde (Beledü'l-Emîn) ve Kâbe'nin bulunduğu mübarek şehir.",
        "descEn": "Mother of Cities, the Secure Land, home to the Sacred House of the Kaaba.",
        "aliases": ["Mekke", "Bekke", "Mecca", "Makkah", "Ummul Kura", "مكة", "بكة"],
        "keyAyahs": ["3:96", "6:92", "28:57", "42:7", "48:24", "95:3"]
    },
    {
        "id": "pl:kabe", "type": "place", "nameTr": "Kâbe (Mescid-i Harâm / Beytullah)", "nameEn": "Kaaba & Masjid al-Haram", "nameAr": "الكعبة / المسجد الحرام",
        "descTr": "İnsanlık için kurulan ilk mabed, kıblegâh, Hz. İbrâhim ve Hz. İsmâil'in temellerini yükselttiği Beyt-i Atîk.",
        "descEn": "The First House established for humanity and direction of prayer (Qiblah), raised by Abraham and Ishmael.",
        "aliases": ["Kabe", "Kâbe", "Kaaba", "Mescid-i Haram", "Beytullah", "الكعبة"],
        "keyAyahs": ["2:125", "2:127", "2:144", "3:96", "3:97", "5:97", "22:26"]
    },
    {
        "id": "pl:medine", "type": "place", "nameTr": "Medine (Yesrib)", "nameEn": "Madinah (Yathrib)", "nameAr": "المدينة / يثرب",
        "descTr": "Hicret yurdu, İslam toplumunun ilk merkezi ve Medenî surelerin nazil olduğu şehir.",
        "descEn": "City of the Migration (Hijrah) and hub of the Medinan community and revelation.",
        "aliases": ["Medine", "Yesrib", "Madinah", "Yathrib", "المدينة"],
        "keyAyahs": ["9:101", "9:120", "33:13", "33:60", "59:9", "63:8"]
    },
    {
        "id": "pl:kudus", "type": "place", "nameTr": "Mescid-i Aksâ (Kudüs)", "nameEn": "Al-Masjid al-Aqsa (Jerusalem)", "nameAr": "المسجد الأقصى",
        "descTr": "Çevresi mübarek kılınmış, İsrâ gecesi Hz. Muhammed'in (s.a.v.) ulaştırıldığı kutsal mabed.",
        "descEn": "The Farthest Mosque whose precincts God blessed, destination of the Prophet's Night Journey (Isra).",
        "aliases": ["Kudus", "Kudüs", "Mescidi Aksa", "Al-Aqsa", "Jerusalem", "المسجد الأقصى"],
        "keyAyahs": ["5:21", "17:1", "21:71", "21:81"]
    },
    {
        "id": "pl:misir", "type": "place", "nameTr": "Mısır", "nameEn": "Egypt (Misr)", "nameAr": "مصر",
        "descTr": "Hz. Yûsuf'un vezirlik yaptığı, Hz. Ya'kûb ailesinin yerleştiği ve Hz. Mûsâ'nın Firavun'a karşı mücadele ettiği belde.",
        "descEn": "Land where Joseph served as steward and where Moses confronted Pharaoh.",
        "aliases": ["Misir", "Mısır", "Egypt", "Misr", "مصر"],
        "keyAyahs": ["10:87", "12:21", "12:99", "43:51"]
    },
    {
        "id": "pl:tur", "type": "place", "nameTr": "Tûr-i Sînâ (Mukaddes Vâdi Tuvâ)", "nameEn": "Mount Sinai (Tuwa)", "nameAr": "طور سيناء / طوى",
        "descTr": "Hz. Mûsâ'nın ilâhî hitaba mazhar olduğu ve Tevrat levhalarının verildiği kutsal dağ ve vadi.",
        "descEn": "Sacred mountain and valley of Tuwa where Moses received revelation and the Tablets.",
        "aliases": ["Tur", "Tûr", "Sina", "Sinai", "Tuva", "طور سيناء"],
        "keyAyahs": ["2:63", "7:143", "19:52", "20:12", "23:20", "28:29", "95:2"]
    },
    {
        "id": "pl:babil", "type": "place", "nameTr": "Bâbil", "nameEn": "Babylon", "nameAr": "بابل",
        "descTr": "Bakara Suresi'nde Hârût ve Mârût imtihanıyla zikredilen kadim şehir.",
        "descEn": "Ancient city mentioned in Surah Al-Baqarah in connection with the trial of Harut and Marut.",
        "aliases": ["Babil", "Bâbil", "Babylon", "بابل"],
        "keyAyahs": ["2:102"]
    },
    {
        "id": "pl:medyen", "type": "place", "nameTr": "Medyen", "nameEn": "Midian", "nameAr": "مدين",
        "descTr": "Hz. Şuayb'ın kavminin yaşadığı ve Hz. Mûsâ'nın Mısır'dan çıkıp sığındığı belde.",
        "descEn": "Land of Prophet Shu'ayb where Moses also sought refuge and married.",
        "aliases": ["Medyen", "Midian", "مدين"],
        "keyAyahs": ["7:85", "9:70", "11:84", "20:40", "28:22", "28:23"]
    },
    {
        "id": "pl:bedir", "type": "place", "nameTr": "Bedir", "nameEn": "Badr", "nameAr": "بدر",
        "descTr": "Hicretin 2. yılında 'Yevmü'l-Furkân' (hak ile batılın ayrıldığı gün) zaferinin yaşandığı yer.",
        "descEn": "Site of the decisive victory (Yawm al-Furqan) in the second year of Hijrah.",
        "aliases": ["Bedir", "Badr", "Yevmul Furkan", "بدر"],
        "keyAyahs": ["3:123", "8:9", "8:41", "8:42"]
    },
    {
        "id": "pl:uhud", "type": "place", "nameTr": "Uhud", "nameEn": "Uhud", "nameAr": "أحد",
        "descTr": "İtaat, sebat ve imtihan derslerinin Âl-i İmrân Suresi'nde genişçe işlendiği Medine yakınındaki dağ.",
        "descEn": "Mountain near Madinah where the believers faced a profound test of discipline and steadfastness.",
        "aliases": ["Uhud", "أحد"],
        "keyAyahs": ["3:121", "3:140", "3:152", "3:165"]
    },
    {
        "id": "pl:sebe", "type": "place", "nameTr": "Sebe Ülkesi", "nameEn": "Land of Sheba (Saba)", "nameAr": "سبأ",
        "descTr": "Sağlı-sollu bahçeleri, Me'rib seddi ve Melike Belkıs ile anılan Yemen'deki kadim medeniyet.",
        "descEn": "Prosperous ancient realm in Yemen with twin gardens and the dam of Ma'rib.",
        "aliases": ["Sebe", "Sheba", "Saba", "سبأ"],
        "keyAyahs": ["27:22", "34:15", "34:16"]
    },
    {
        "id": "pl:cennet", "type": "place", "nameTr": "Cennet (Adn / Firdevs / Naîm)", "nameEn": "Paradise (Jannah)", "nameAr": "الجنة",
        "descTr": "Altından ırmaklar akan, esenlik ve ebedî rıza yurdu (Dârü's-Selâm).",
        "descEn": "Abode of Peace and eternal bliss beneath which rivers flow.",
        "aliases": ["Cennet", "Jannah", "Firdevs", "Adn", "Darusselam", "الجنة"],
        "keyAyahs": ["2:25", "3:133", "9:72", "13:23", "18:107", "36:55", "55:46", "76:12"]
    },
    {
        "id": "pl:cehennem", "type": "place", "nameTr": "Cehennem", "nameEn": "Hellfire (Jahannam)", "nameAr": "جهنم",
        "descTr": "Zulüm, kibir ve hakikati inkârda ısrarın uhrevî karşılığı olan azap yurdu.",
        "descEn": "Realm of reckoning for persistent tyranny, arrogance, and rejection of truth.",
        "aliases": ["Cehennem", "Jahannam", "Nar", "جهنم"],
        "keyAyahs": ["2:24", "4:56", "19:68", "67:6", "78:21", "89:23"]
    },

    # ================= STORIES / EPISODES (story) =================
    {
        "id": "st:yaratilis", "type": "story", "nameTr": "Yaratılış ve Secde İmtihanı", "nameEn": "Creation & The Prostration", "nameAr": "قصة الخلق والسجود",
        "descTr": "İnsanın halife kılınışı, isimlerin öğretilmesi, İblis'in kibri nedeniyle secdeden kaçınması ve yeryüzü yolculuğu.",
        "descEn": "Appointment of Adam as vicegerent, teaching of the names, Iblis's refusal out of arrogance, and descent to earth.",
        "aliases": ["Yaratılış", "Creation", "Secde İmtihanı", "Iblis", "Şeytan"],
        "keyAyahs": ["2:30", "2:34", "7:11", "15:28", "17:61", "18:50", "20:116", "38:71"]
    },
    {
        "id": "st:habil_kabil", "type": "story", "nameTr": "Âdem'in İki Oğlu (Hâbil ve Kâbil)", "nameEn": "Two Sons of Adam (Abel & Cain)", "nameAr": "ابنا آدم",
        "descTr": "Takvâ ölçüsünün ortaya konduğu ve 'bir cana kıymanın tüm insanlığı öldürmek gibi olduğu' evrensel ilkenin bildirildiği kıssa.",
        "descEn": "Narrative establishing God-consciousness in acceptance and the sanctity of every human life.",
        "aliases": ["Habil", "Kabil", "Abel", "Cain", "Ademin İki Oğlu"],
        "keyAyahs": ["5:27", "5:28", "5:30", "5:32"]
    },
    {
        "id": "st:tufan", "type": "story", "nameTr": "Nûh Tufanı ve Gemi", "nameEn": "Noah's Ark & The Flood", "nameAr": "طوفان نوح",
        "descTr": "Vahiy gözetiminde geminin inşası, suların taşması, iman etmeyen oğulla imtihan ve Cûdî dağına iniş.",
        "descEn": "Building of the Ark under divine guidance, the surging waters, and landing upon Mount Judi.",
        "aliases": ["Tufan", "Nuhun Gemisi", "Flood", "Ark", "Cudi"],
        "keyAyahs": ["11:37", "11:40", "11:44", "23:27", "54:11", "71:25"]
    },
    {
        "id": "st:ibrahim_ates", "type": "story", "nameTr": "İbrâhim, Putlar ve Serin Ateş", "nameEn": "Abraham, the Idols & Cool Fire", "nameAr": "إبراهيم والنار",
        "descTr": "Putların akıl yoluyla sorgulanması ve 'Ey ateş! İbrâhim'e karşı serin ve esenlikli ol!' ilâhî emri.",
        "descEn": "Abraham's rational challenge to idolatry and God's command making the fire cool and peaceful.",
        "aliases": ["İbrahim ve Ateş", "Putlar", "Nemrud", "Serin Ateş"],
        "keyAyahs": ["2:258", "6:76", "21:57", "21:68", "21:69", "37:97"]
    },
    {
        "id": "st:kabe_insa", "type": "story", "nameTr": "Kâbe'nin İnşası ve Kurban İmtihanı", "nameEn": "Building the Kaaba & Sacrifice", "nameAr": "بناء الكعبة والذبيح",
        "descTr": "Hz. İbrâhim ve Hz. İsmâil'in teslimiyet imtihanı ve Kâbe'nin temellerini yükseltip yaptıkları dua.",
        "descEn": "Trial of Abraham and Ishmael's devotion and their prayer while raising the Kaaba's foundations.",
        "aliases": ["Kabe İnşası", "Kurban İmtihanı", "Zemzem", "Rabbena Tekabbel"],
        "keyAyahs": ["2:127", "2:128", "14:37", "37:102", "37:107"]
    },
    {
        "id": "st:yusuf_kissasi", "type": "story", "nameTr": "Yûsuf Kıssası (Ahsenü'l-Kasas)", "nameEn": "Story of Joseph", "nameAr": "أحسن القصص",
        "descTr": "On bir yıldız rüyası, kuyu, Mısır sarayı, zindan, hazine bakanlığı ve kardeşleri bağışlama ile örülü bütünlüklü kıssa.",
        "descEn": "Complete surah-long narrative spanning dream, well, palace, prison, stewardship, and reconciliation.",
        "aliases": ["Yusuf Kıssası", "Ahsenül Kasas", "Züleyha", "Kuyu"],
        "keyAyahs": ["12:3", "12:4", "12:15", "12:23", "12:55", "12:92", "12:100"]
    },
    {
        "id": "st:musa_firavun", "type": "story", "nameTr": "Mûsâ, Firavun ve Kızıldeniz", "nameEn": "Moses, Pharaoh & The Sea", "nameAr": "موسى وفرعون",
        "descTr": "Sandıkla nehre bırakılış, sarayda yetişme, asâ mucizesi, sihirbazların imanı ve denizin yarılışı.",
        "descEn": "Basket on the river, signs of the staff, magicians' faith, and parting of the sea.",
        "aliases": ["Musa ve Firavun", "Kızıldeniz", "Asa Mucizesi", "Exodus"],
        "keyAyahs": ["7:107", "10:90", "20:20", "20:70", "26:63", "28:7", "44:24"]
    },
    {
        "id": "st:musa_hizir", "type": "story", "nameTr": "Mûsâ ve Hızır Hikmet Yolculuğu", "nameEn": "Moses & Al-Khidr Journey", "nameAr": "موسى والخضر",
        "descTr": "İki denizin birleştiği yerde başlayan; gemi, çocuk ve yıkılan duvar olaylarıyla zahir-bâtın hikmetini öğreten yolculuk.",
        "descEn": "Journey at the junction of two seas revealing hidden divine wisdom behind the ship, youth, and wall.",
        "aliases": ["Musa ve Hızır", "Mecmaul Bahreyn", "Ledün İlmi"],
        "keyAyahs": ["18:60", "18:65", "18:71", "18:74", "18:77", "18:82"]
    },
    {
        "id": "st:ashab_kehf_st", "type": "story", "nameTr": "Ashâb-ı Kehf Kıssası", "nameEn": "Story of the Cave Companions", "nameAr": "قصة أصحاب الكهف",
        "descTr": "Gençlerin mağaraya sığınması, Kıtmîr ile bekleyişleri ve 309 yıl sonra dirilişin bir delili olarak uyanışları.",
        "descEn": "Youths sheltered in the cave for 309 years as a sign of God's promise and resurrection.",
        "aliases": ["Mağara Arkadaşları", "Kıtmir", "Kehf Kıssası"],
        "keyAyahs": ["18:9", "18:13", "18:18", "18:21", "18:25"]
    },
    {
        "id": "st:suleyman_belkis", "type": "story", "nameTr": "Süleymân, Hüdhüd ve Belkıs", "nameEn": "Solomon, Hoopoe & Sheba", "nameAr": "سليمان وبلقيس",
        "descTr": "Hüdhüd'ün getirdiği Sebe haberi, ilim sahibi zatın tahtı getirişi ve Belkıs'ın imanı.",
        "descEn": "The hoopoe's report from Sheba, miraculous transport of the throne, and Queen's submission.",
        "aliases": ["Hüdhüd", "Sebe Melikesi", "Karınca Vadisi"],
        "keyAyahs": ["27:18", "27:20", "27:28", "27:40", "27:44"]
    },
    {
        "id": "st:yunus_balik", "type": "story", "nameTr": "Yûnus ve Karanlıklar İçindeki Dua", "nameEn": "Jonah & Prayer in Darkness", "nameAr": "يونس والحوت",
        "descTr": "Denize atılışı, balığın karnındaki zikir ve tüm kavminin azaptan dönüp iman edişi.",
        "descEn": "Swallowed by the whale, his prayer of repentance in darkness, and his people's salvation.",
        "aliases": ["Yunus ve Balık", "Zünnun Duası", "La ilahe illa ente subhaneke"],
        "keyAyahs": ["10:98", "21:87", "21:88", "37:142", "37:146"]
    },
    {
        "id": "st:meryem_isa", "type": "story", "nameTr": "Hz. Meryem ve Hz. Îsâ'nın Doğumu", "nameEn": "Mary & Birth of Jesus", "nameAr": "مريم وميلاد عيسى",
        "descTr": "Rûh'un müjdesi, hurma ağacı altındaki doğum ve kundaktaki bebeğin 'Ben Allah'ın kuluyum' şehadeti.",
        "descEn": "Annunciation, birth beneath the palm tree, and infant Jesus speaking from the cradle.",
        "aliases": ["İsanın Doğumu", "Beşikte Konuşma", "Meryem Kıssası"],
        "keyAyahs": ["3:45", "19:17", "19:23", "19:30", "19:34"]
    },
    {
        "id": "st:isra_mirac", "type": "story", "nameTr": "İsrâ ve Mi'râc", "nameEn": "The Night Journey & Ascension", "nameAr": "الإسراء والمعراج",
        "descTr": "Mescid-i Harâm'dan Mescid-i Aksâ'ya gece yürüyüşü ve Sidretü'l-Müntehâ'da büyük âyetlerin müşahedesi.",
        "descEn": "Night journey from Makkah to Al-Aqsa and witnessing the greatest signs at Sidrat al-Muntaha.",
        "aliases": ["İsra", "Mirac", "Mi'rac", "Sidretül Münteha"],
        "keyAyahs": ["17:1", "17:60", "53:13", "53:14", "53:18"]
    },
    {
        "id": "st:fil_vakasi", "type": "story", "nameTr": "Fil Vakası (Ashâb-ı Fîl)", "nameEn": "Year of the Elephant", "nameAr": "أصحاب الفيل",
        "descTr": "Kâbe'yi yıkmaya gelen fil ordusunun Ebâbîl kuşlarıyla bozguna uğratılması.",
        "descEn": "Defeat of the marching army of the elephant sent against the Kaaba.",
        "aliases": ["Fil Olayı", "Ebabil", "Ebrehe", "Ashab-ı Fil"],
        "keyAyahs": ["105:1", "105:2", "105:3", "105:4", "105:5"]
    },

    # ================= THEMATIC CONCEPTS (concept) =================
    {
        "id": "c:tevhid", "type": "concept", "nameTr": "Tevhîd (Allah'ın Birliği)", "nameEn": "Tawhid (Oneness of God)", "nameAr": "التوحيد",
        "descTr": "Kuran'ın merkezî mesajı: Eşi ve benzeri olmayan bir tek Allah'a iman ve yalnız O'na kulluk.",
        "descEn": "Central axis of the Quran: absolute Oneness of God, His sovereignty, and exclusive devotion to Him.",
        "aliases": ["Tevhid", "Tawhid", "Vahdaniyet", "Birlik", "Lailaheillallah", "İhlas"],
        "keyAyahs": ["1:5", "2:163", "2:255", "3:18", "6:102", "21:22", "59:22", "112:1"]
    },
    {
        "id": "c:rahmet", "type": "concept", "nameTr": "Rahmet ve Merhamet", "nameEn": "Mercy & Compassion (Rahmah)", "nameAr": "الرحمة",
        "descTr": "Allah'ın her şeyi kuşatan rahmeti, Besmele'nin özü ve kullar arası şefkat ahlâkı.",
        "descEn": "God's all-encompassing mercy inscribed upon Himself and manifested in creation and ethics.",
        "aliases": ["Rahmet", "Merhamet", "Mercy", "Rahman", "Rahim", "Şefkat"],
        "keyAyahs": ["1:1", "6:12", "6:54", "7:156", "21:107", "39:53", "55:1", "90:17"]
    },
    {
        "id": "c:adalet", "type": "concept", "nameTr": "Adalet ve Kıst", "nameEn": "Justice & Equity ('Adl / Qist)", "nameAr": "العدل والقسط",
        "descTr": "Kendi aleyhine bile olsa doğruluktan şaşmamak, düşmanlığa rağmen adaleti ayakta tutmak.",
        "descEn": "Upholding unwavering justice and equity even against oneself or one's kin.",
        "aliases": ["Adalet", "Kıst", "Justice", "Equity", "Mizan", "Hukuk"],
        "keyAyahs": ["4:58", "4:135", "5:8", "6:152", "16:90", "42:15", "55:7", "57:25"]
    },
    {
        "id": "c:sabir", "type": "concept", "nameTr": "Sabır ve Sebat", "nameEn": "Patience & Perseverance (Sabr)", "nameAr": "الصبر",
        "descTr": "Zorluklara göğüs germe, iyilikte sebat ve Allah'ın 'sabredenlerle beraber olduğu' müjdesi.",
        "descEn": "Steadfast endurance in adversity and obedience, accompanied by divine support.",
        "aliases": ["Sabır", "Sabr", "Patience", "Sebat", "Metanet"],
        "keyAyahs": ["2:45", "2:153", "2:155", "3:200", "16:127", "39:10", "94:5", "103:3"]
    },
    {
        "id": "c:sukur", "type": "concept", "nameTr": "Şükür ve Nimet Bilinci", "nameEn": "Gratitude (Shukr)", "nameAr": "الشكر",
        "descTr": "Nimetlerin kaynağını bilip hamd ve iyilikle karşılık verme; şükrettikçe nimetin artması.",
        "descEn": "Recognizing blessings with thankfulness and purposeful action, which multiplies grace.",
        "aliases": ["Şükür", "Sukur", "Hamd", "Gratitude", "Shukr"],
        "keyAyahs": ["1:2", "2:152", "14:7", "16:78", "27:40", "31:12", "34:13"]
    },
    {
        "id": "c:tevekkul", "type": "concept", "nameTr": "Tevekkül", "nameEn": "Trust in God (Tawakkul)", "nameAr": "التوكل",
        "descTr": "Elinden gelen tüm sebeplere sarıldıktan sonra kalben yalnızca Allah'a dayanıp güvenmek.",
        "descEn": "Taking diligent practical means while entrusting the outcome wholeheartedly to God.",
        "aliases": ["Tevekkül", "Tevekkul", "Tawakkul", "Güven"],
        "keyAyahs": ["3:159", "3:173", "8:2", "9:51", "11:123", "14:12", "65:3"]
    },
    {
        "id": "c:takva", "type": "concept", "nameTr": "Takvâ (Sorumluluk Bilinci)", "nameEn": "God-Consciousness (Taqwa)", "nameAr": "التقوى",
        "descTr": "Allah'ın gözetimi bilinciyle kötülüklerden korunma; üstünlüğün tek ölçüsü olarak takvâ.",
        "descEn": "Mindful reverence and moral vigilance before God; the sole measure of human nobility.",
        "aliases": ["Takva", "Takvâ", "Taqwa", "Sakınma", "Üstünlük"],
        "keyAyahs": ["2:2", "2:177", "2:197", "3:102", "5:2", "49:13", "65:2"]
    },
    {
        "id": "c:ilim_tefekkur", "type": "concept", "nameTr": "İlim, Akıl ve Tefekkür", "nameEn": "Knowledge, Reason & Reflection", "nameAr": "العلم والعقل والتفكر",
        "descTr": "Okumak ('İkra'), kâinat ve nefis ayetlerini düşünmek, 'akletmez misiniz?' çağrısı ve ilim sahiplerinin derecesi.",
        "descEn": "Command to read, ponder cosmic and inner signs, exercise reason ('aql), and elevate knowledge.",
        "aliases": ["İlim", "Akıl", "Tefekkür", "Tedebbür", "Knowledge", "Reason", "Hikmet", "İkra"],
        "keyAyahs": ["2:269", "3:190", "20:114", "35:28", "39:9", "41:53", "58:11", "96:1"]
    },
    {
        "id": "c:infak", "type": "concept", "nameTr": "İnfâk, Zekât ve Paylaşma", "nameEn": "Charity & Spending (Infaq / Zakah)", "nameAr": "الإنفاق والزكاة",
        "descTr": "Malı yetim, yoksul ve yolda kalmışla paylaşmak; sevdiğinden vermedikçe gerçek iyiliğe (birr) erişilememesi.",
        "descEn": "Giving wealth out of compassion to the needy, orphans, and wayfarers; purifying society and soul.",
        "aliases": ["İnfak", "Zekat", "Sadaka", "Charity", "Infaq", "Paylaşma", "Yetim"],
        "keyAyahs": ["2:177", "2:261", "2:267", "3:92", "9:60", "51:19", "70:24", "107:1"]
    },
    {
        "id": "c:salat_dua", "type": "concept", "nameTr": "Salât (Namaz), Duâ ve Zikir", "nameEn": "Prayer, Supplication & Remembrance", "nameAr": "الصلاة والدعاء والذكر",
        "descTr": "Kalplerin huzur bulduğu zikir, mümini kötülükten alıkoyan namaz ve Allah'ın 'Bana dua edin, karşılık vereyim' vaadi.",
        "descEn": "Remembrance that quiets hearts, ritual prayer restraining indecency, and direct supplication.",
        "aliases": ["Namaz", "Salat", "Dua", "Zikir", "Prayer", "Dhikr"],
        "keyAyahs": ["2:152", "2:186", "2:238", "13:28", "20:14", "29:45", "40:60"]
    },
    {
        "id": "c:tovbe", "type": "concept", "nameTr": "Tövbe, İstiğfar ve Ümit", "nameEn": "Repentance, Forgiveness & Hope", "nameAr": "التوبة والمغفرة",
        "descTr": "Allah'ın rahmetinden asla ümit kesmemek; samimi dönüşün (nasûh tövbe) günahları iyiliğe tebdil etmesi.",
        "descEn": "Never despairing of divine mercy; sincere repentance transforming past wrongs into renewal.",
        "aliases": ["Tövbe", "Tevbe", "Mağfiret", "Bağışlanma", "Repentance", "Ümit"],
        "keyAyahs": ["3:135", "4:110", "11:3", "25:70", "39:53", "42:25", "66:8"]
    },
    {
        "id": "c:ahiret", "type": "concept", "nameTr": "Âhiret, Kıyamet ve Hesap", "nameEn": "Hereafter, Resurrection & Reckoning", "nameAr": "الآخرة والقيامة",
        "descTr": "Zerre kadar hayır ve şerrin karşılık bulduğu Mîzân günü ve ebedî hayat sorumluluğu.",
        "descEn": "Day of Judgment and Balance where even an atom's weight of good or evil is accounted for.",
        "aliases": ["Ahiret", "Kıyamet", "Hesap", "Mizan", "Hereafter", "Resurrection"],
        "keyAyahs": ["2:4", "2:281", "21:47", "36:78", "75:1", "99:7", "99:8"]
    },
    {
        "id": "c:vahiy", "type": "concept", "nameTr": "Vahiy, Kuran ve Nübüvvet", "nameEn": "Revelation, Quran & Prophethood", "nameAr": "الوحي والقرآن",
        "descTr": "Kuran'ın hidayet ve şifa oluşu, önceki kitapları tasdik edişi ve korunmuşluğu.",
        "descEn": "Quran as guidance, healing, confirmation of prior scriptures, and divinely preserved revelation.",
        "aliases": ["Vahiy", "Kuran", "Kur'an", "Nübüvvet", "Revelation", "Furkan"],
        "keyAyahs": ["2:2", "2:185", "10:57", "15:9", "17:9", "17:82", "38:29", "97:1"]
    },
    {
        "id": "c:kozmos", "type": "concept", "nameTr": "Kozmos, Âfâk ve Yaratılış Âyetleri", "nameEn": "Cosmos & Signs in Nature", "nameAr": "الكون والآيات",
        "descTr": "Göklerin ve yerin düzeni, gece-gündüzün değişimi, yağmur, denizler ve yıldızlardaki ilâhî sanat.",
        "descEn": "Harmony of heavens and earth, alternation of night and day, rain, seas, and stars as signs.",
        "aliases": ["Kozmos", "Yaratılış", "Evren", "Doğa", "Tabiat", "Cosmos", "Stars"],
        "keyAyahs": ["2:164", "13:2", "21:30", "30:22", "51:47", "55:5", "67:3", "88:17"]
    },
    {
        "id": "c:kardeslik", "type": "concept", "nameTr": "Kardeşlik, Birlik ve Sulh", "nameEn": "Brotherhood, Unity & Peace", "nameAr": "الأخوة والصلح",
        "descTr": "Allah'ın ipine sımsıkı sarılmak, 'müminler ancak kardeştir' ilkesi, barış ve güzel sözle davet.",
        "descEn": "Holding fast to the rope of God, brotherhood of believers, reconciliation, and wise invitation.",
        "aliases": ["Kardeşlik", "Birlik", "Sulh", "Barış", "Brotherhood", "Peace", "Ümmet"],
        "keyAyahs": ["3:103", "8:61", "16:125", "41:34", "49:9", "49:10", "49:13"]
    },
    {
        "id": "c:aile_anne_baba", "type": "concept", "nameTr": "Anne-Baba Hakkı ve Aile", "nameEn": "Parents & Family Ties", "nameAr": "بر الوالدين والأسرة",
        "descTr": "Anne-babaya 'öf' bile dememek, merhamet kanadını germek ve eşler arasında sevgi-merhamet (meveddet ve rahmet).",
        "descEn": "Honoring parents with utmost kindness and grounding marriage in affection and mercy.",
        "aliases": ["Anne Baba", "Valideyn", "Aile", "Parents", "Family"],
        "keyAyahs": ["2:83", "17:23", "17:24", "30:21", "31:14", "46:15"]
    },
    {
        "id": "c:zulm_sirk", "type": "concept", "nameTr": "Zulüm, Kibir ve Şirkten Sakınma", "nameEn": "Oppression, Arrogance & Shirk", "nameAr": "الظلم والكبر والشرك",
        "descTr": "Hakikati örten kibir, başkasının hakkına tecavüz (zulüm) ve Allah'a ortak koşmanın yıkıcı sonuçları.",
        "descEn": "Spiritual and social perils of arrogance, injustice, and associating partners with God.",
        "aliases": ["Zulüm", "Kibir", "Şirk", "Fesat", "Injustice", "Arrogance"],
        "keyAyahs": ["4:48", "14:42", "17:37", "28:83", "31:13", "31:18", "42:42"]
    },
    {
        "id": "c:maghfirah", "type": "concept", "nameTr": "Mağfiret (Bağışlanma)", "nameEn": "Forgiveness (Maghfirah)", "nameAr": "المغفرة",
        "descTr": "Allah'ın günahları örtüp bağışlaması; tövbe ve istiğfarın karşılığı olan ilâhî af.",
        "descEn": "Divine pardon and covering of sins, granted in response to repentance and seeking forgiveness.",
        "aliases": ["Mağfiret", "Maghfirah", "Bağışlanma", "Forgiveness", "Af", "İstiğfar"],
        "keyAyahs": ["2:173", "2:199", "3:133", "3:135", "4:106", "39:53", "71:10"]
    },
    {
        "id": "c:zikir", "type": "concept", "nameTr": "Zikir (Allah'ı Anma)", "nameEn": "Remembrance of God (Dhikr)", "nameAr": "الذكر",
        "descTr": "Kalplerin huzur bulduğu Allah'ı anma, tesbih ve Kur'an tilâveti; namazın özü.",
        "descEn": "Remembrance, glorification, and recitation of God that brings hearts tranquility and forms the essence of prayer.",
        "aliases": ["Zikir", "Dhikr", "Anma", "Remembrance", "Tesbih"],
        "keyAyahs": ["2:152", "2:200", "13:28", "20:14", "29:45", "33:41", "62:10", "73:8"]
    },
    {
        "id": "c:zafer", "type": "concept", "nameTr": "Nusret ve Zafer (Allah'ın Yardımı)", "nameEn": "Victory & Divine Help (Nasr)", "nameAr": "النصر والفتح",
        "descTr": "Allah'ın müminlere yardımı, sabır ve tevekkülle gelen fetih ve zafer.",
        "descEn": "Divine help and victory granted to believers through patience, trust, and striving in His cause.",
        "aliases": ["Zafer", "Nusret", "Nasr", "Fetih", "Victory", "Divine Help"],
        "keyAyahs": ["2:214", "2:249", "3:126", "8:10", "8:46", "47:7", "61:13", "110:1"]
    },
]

# Curated core Arabic roots with Turkish & English semantic glosses.
# Actual ayah occurrences are extracted deterministically from quran_morphology.txt!
CURATED_ROOTS = {
    "رحم": ("r-h-m", "Rahmet, merhamet, şefkat", "Mercy, compassion, womb"),
    "علم": ("a-l-m", "Bilmek, ilim, âlim, âlem", "Knowledge, knowing, worlds"),
    "أمن": ("e-m-n", "İman, güven, emanet, emniyet", "Faith, trust, security"),
    "حمد": ("h-m-d", "Hamd, övgü, şükür, Mahmûd", "Praise, gratitude"),
    "ربب": ("r-b-b", "Rab, terbiye eden, mâlik", "Lord, sustainer, nurturer"),
    "عبد": ("a-b-d", "Kul, ibadet, kulluk", "Servant, worship, devotion"),
    "هدي": ("h-d-y", "Hidayet, doğru yol, rehber", "Guidance, right path"),
    "صبر": ("s-b-r", "Sabır, sebat, dayanıklılık", "Patience, steadfastness"),
    "شكر": ("ş-k-r", "Şükür, nimetin kıymetini bilme", "Gratitude, thankfulness"),
    "عدل": ("a-d-l", "Adalet, denge, doğruluk", "Justice, balance, equity"),
    "حكم": ("h-k-m", "Hikmet, hüküm, hâkim", "Wisdom, judgment, decree"),
    "توب": ("t-v-b", "Tövbe, dönüş, Tevvâb", "Repentance, turning back"),
    "غفر": ("ğ-f-r", "Mağfiret, bağışlama, örtme", "Forgiveness, pardon"),
    "صلو": ("s-l-v", "Salât, namaz, dua, destek", "Prayer, blessing, connection"),
    "زكو": ("z-k-v", "Zekât, arınma, bereket", "Purification, alms, growth"),
    "ذكر": ("z-k-r", "Zikir, anma, öğüt, Kuran", "Remembrance, reminder"),
    "عقل": ("a-q-l", "Akıl, düşünme, bağ kurma", "Reason, intellect, reflection"),
    "فكر": ("f-k-r", "Tefekkür, derin düşünme", "Contemplation, deep thought"),
    "خلق": ("h-l-q", "Yaratma, fıtrat, ahlâk", "Creation, nature, character"),
    "رزق": ("r-z-q", "Rızık, nimet, geçim", "Provision, sustenance"),
    "حيي": ("h-y-y", "Hayat, dirilik, hayâ", "Life, living, modesty"),
    "موت": ("m-v-t", "Ölüm, fânilik, diriliş öncesi", "Death, mortality"),
    "نور": ("n-v-r", "Nur, ışık, aydınlanma", "Light, illumination"),
    "ظلم": ("z-l-m", "Zulüm, karanlık, haksızlık", "Injustice, darkness, wrong"),
    "شرك": ("ş-r-k", "Şirk, ortak koşma, ortaklık", "Association, partnership"),
    "نفق": ("n-f-q", "İnfak (harcama) / Nifak", "Spending in charity / hypocrisy"),
    "صدق": ("s-d-q", "Doğruluk, sadakat, sadaka", "Truthfulness, sincerity, charity"),
    "كذب": ("k-z-b", "Yalan, yalanlama", "Falsehood, denial"),
    "قسط": ("q-s-t", "Kıst, tam adalet, ölçü", "Equity, fairness, measure"),
    "سلم": ("s-l-m", "İslam, barış, selâm, teslimiyet", "Peace, safety, submission"),
    "حبب": ("h-b-b", "Sevgi, muhabbet, habîb", "Love, affection"),
    "خوف": ("h-v-f", "Korku, endişe, saygı", "Fear, awe"),
    "رجو": ("r-c-v", "Ümit, umut, beklenti", "Hope, expectation"),
    "وكل": ("v-k-l", "Tevekkül, vekil kılma", "Reliance, trust, trustee"),
    "قرب": ("q-r-b", "Yakınlık, kurban, akraba", "Nearness, closeness, kin"),
    "نصر": ("n-s-r", "Yardım, zafer, Ensâr", "Help, victory, support"),
    "فتح": ("f-t-h", "Fetih, açılış, Fâtiha", "Opening, victory"),
    "جهد": ("c-h-d", "Cehd, gayret, mücadele", "Striving, utmost effort"),
    "كتب": ("k-t-b", "Kitap, yazma, farz kılma", "Book, writing, prescription"),
    "قرأ": ("q-r-e", "Okuma, kıraat, Kuran", "Reading, recitation, Quran"),
    "نزل": ("n-z-l", "Nüzul, indirme, vahiy", "Descent, sending down revelation"),
    "وحي": ("v-h-y", "Vahiy, ilham, işaret", "Revelation, inspiration"),
    "نبأ": ("n-b-e", "Haber, nebî, peygamberlik", "Tidings, prophecy, prophet"),
    "رسل": ("r-s-l", "Elçi, resûl, gönderme", "Messenger, sending"),
    "ملك": ("m-l-k", "Mülk, melik, melek", "Sovereignty, king, angel"),
    "سجد": ("s-c-d", "Secde, mescit, tevazu", "Prostration, mosque"),
    "سبح": ("s-b-h", "Tesbih, tenzih, yüzme/yörünge", "Glorification, orbit"),
    "وقي": ("v-q-y", "Takvâ, korunma, sakınma", "Protection, God-consciousness"),
    "برر": ("b-r-r", "Birr, iyilik, kara parçası", "Righteousness, piety, land"),
    "خير": ("h-y-r", "Hayır, iyilik, tercih edilen", "Goodness, best, charity"),
    "حسن": ("h-s-n", "İhsan, güzellik, ahsen", "Excellence, beauty, kindness"),
    "سمو": ("s-m-v", "Sema, gökyüzü, isim, yücelik", "Heaven, sky, name, loftiness"),
    "أرض": ("e-r-d", "Arz, yeryüzü, toprak", "Earth, land"),
    "شمس": ("ş-m-s", "Güneş", "Sun"),
    "قمر": ("q-m-r", "Ay", "Moon"),
    "نجم": ("n-c-m", "Yıldız", "Star"),
    "موه": ("m-v-h", "Su, hayat kaynağı", "Water"),
    "بحر": ("b-h-r", "Deniz", "Sea, ocean"),
    "قلب": ("q-l-b", "Kalp, gönül, dönüşüm", "Heart, turning"),
    "نفس": ("n-f-s", "Nefs, can, benlik, insan", "Soul, self, person"),
    "روح": ("r-v-h", "Ruh, rahmet esintisi", "Spirit, breath, relief"),
    "حقق": ("h-q-q", "Hak, gerçek, adalet", "Truth, reality, right"),
    "بطل": ("b-t-l", "Batıl, boş, asılsız", "Falsehood, vanity"),
    "فسد": ("f-s-d", "Fesat, bozgunculuk", "Corruption, mischief"),
    "صلح": ("s-l-h", "Salâh, ıslah, sulh, sâlih", "Righteousness, reform, peace"),
    "شفع": ("ş-f-a", "Şefaat, çift", "Intercession, pair"),
    "وزن": ("v-z-n", "Mizan, ölçü, tartı", "Weight, balance, scale"),
    "أخو": ("e-h-v", "Kardeşlik", "Brotherhood, sibling"),
    "ولد": ("v-l-d", "Anne-baba, evlat, doğum", "Parent, child, birth"),
    "كبر": ("k-b-r", "Kibriya (yücelik) / Kibir", "Greatness / arrogance"),
    "خلو": ("h-l-v", "İhlâs/Halvet değil — boş/geçmiş", "Passing away, solitude"),
    "خلص": ("h-l-s", "İhlâs, arılık, samimiyet", "Sincerity, purity"),
    "عهد": ("a-h-d", "Ahit, sözleşme, emanet", "Covenant, pledge"),
    "سأل": ("s-e-l", "Soru, isteme, dua", "Asking, questioning"),
    "فوز": ("f-v-z", "Fevz, büyük kurtuluş ve başarı", "Triumph, salvation"),
}

# Curated cross-node edges with explicit provenance layer:
# layer in: "narrative", "thematic", "linguistic", "structural"
# (source_id, target_id, layer, labelTr, labelEn)
CURATED_EDGES = [
    # ---- Prophetic Lineage / Silsile (narrative) ----
    ("p:adem", "p:havva", "narrative", "İlk İnsan ve Eşi", "First Human & Spouse"),
    ("p:adem", "p:idris", "narrative", "Nübüvvet Silsilesi", "Prophetic Lineage"),
    ("p:idris", "p:nuh", "narrative", "Nübüvvet Silsilesi", "Prophetic Lineage"),
    ("p:nuh", "p:hud", "narrative", "Nübüvvet Silsilesi", "Prophetic Lineage"),
    ("p:hud", "p:salih", "narrative", "Nübüvvet Silsilesi", "Prophetic Lineage"),
    ("p:nuh", "p:ibrahim", "narrative", "Halîlullah Soyu (Sâffât 37:83)", "Lineage of Abraham (37:83)"),
    ("p:salih", "p:ibrahim", "narrative", "Nübüvvet Silsilesi", "Prophetic Lineage"),
    ("p:ibrahim", "p:lut", "narrative", "Çağdaş & Akraba Peygamberler", "Contemporary & Kin Prophets"),
    ("p:ibrahim", "p:ismail", "narrative", "Baba – Oğul (Kâbe & Teslimiyet)", "Father – Son (Kaaba & Submission)"),
    ("p:ibrahim", "p:ishak", "narrative", "Baba – Oğul", "Father – Son"),
    ("p:ishak", "p:yakub", "narrative", "Baba – Oğul", "Father – Son"),
    ("p:yakub", "p:yusuf", "narrative", "Baba – Oğul (Sabr-ı Cemîl)", "Father – Son"),
    ("p:yakub", "p:eyyub", "narrative", "İbrâhim Zümresi (En'âm 6:84)", "Prophetic House (6:84)"),
    ("p:ibrahim", "p:suayb", "narrative", "Medyen & Nübüvvet Bağı", "Prophetic Lineage"),
    ("p:yusuf", "p:musa", "narrative", "Mısır Tarihî Sürekliliği (Mü'min 40:34)", "Egypt Continuity (40:34)"),
    ("p:suayb", "p:musa", "narrative", "Medyen'de Buluşma", "Encounter in Midian"),
    ("p:musa", "p:harun", "narrative", "Kardeş ve Yardımcı Peygamberler", "Brother & Co-Prophet"),
    ("p:musa", "p:davud", "narrative", "Benî İsrâîl Nübüvvet Halkası", "Israelite Prophetic Chain"),
    ("p:davud", "p:suleyman", "narrative", "Baba – Oğul & Vâris", "Father – Son & Heir"),
    ("p:davud", "p:ilyas", "narrative", "En'âm 6:85 Silsilesi", "Prophetic List (6:85)"),
    ("p:ilyas", "p:elyesa", "narrative", "Halef – Selef Peygamberler", "Predecessor & Successor"),
    ("p:eyyub", "p:zulkifl", "narrative", "Sabır Ehli (Enbiyâ 21:85)", "Steadfast Prophets (21:85)"),
    ("p:zulkifl", "p:yunus", "narrative", "Salih Peygamberler", "Righteous Prophets"),
    ("p:imran", "p:meryem", "narrative", "Baba – Kız (Âl-i İmrân)", "Father – Daughter"),
    ("p:zekeriyya", "p:meryem", "narrative", "Kefâlet / Hamîlik (3:37)", "Guardianship (3:37)"),
    ("p:zekeriyya", "p:yahya", "narrative", "Baba – Oğul (Müjde Duası)", "Father – Son (Answered Prayer)"),
    ("p:yahya", "p:isa", "narrative", "Kelimetullah'ı Tasdik (3:39)", "Confirming the Word (3:39)"),
    ("p:meryem", "p:isa", "narrative", "Anne – Oğul (Mucizevî Doğum)", "Mother – Son (Miraculous Birth)"),
    ("p:isa", "p:muhammed", "narrative", "Ahmed Müjdesi (Saff 61:6)", "Foretold as Ahmad (61:6)"),
    ("p:ismail", "p:muhammed", "narrative", "İbrâhim & İsmâil Duası (2:129)", "Prayer of Abraham & Ishmael (2:129)"),
    ("p:ibrahim", "p:muhammed", "narrative", "Millet-i İbrâhim & Hâtemü'l-Enbiyâ", "Creed of Abraham & Seal of Prophets"),

    # ---- Prophet <-> Nation / Antagonist / Companion (narrative) ----
    ("p:nuh", "n:nuh_kavmi", "narrative", "950 Yıllık Davet", "950-Year Mission"),
    ("p:hud", "n:ad", "narrative", "Âd Kavmine Gönderiliş", "Sent to 'Ad"),
    ("p:salih", "n:semud", "narrative", "Semûd Kavmine Gönderiliş", "Sent to Thamud"),
    ("p:ibrahim", "n:ehl_kitab", "narrative", "Müşterek Tevhid Atası (3:67)", "Shared Patriarch (3:67)"),
    ("p:musa", "n:beni_israil", "narrative", "Esaretten Kurtuluş Lideri", "Deliverer of Israel"),
    ("p:musa", "p:firavun", "narrative", "Hak – Bâtıl Mücadelesi", "Confrontation with Tyranny"),
    ("p:musa", "p:karun", "narrative", "Mülk ve Kibir İmtihanı", "Warning Against Arrogance"),
    ("p:musa", "p:hizir", "narrative", "Hikmet Yolculuğu (Kehf)", "Journey of Wisdom"),
    ("p:asiye", "p:firavun", "narrative", "Zulüm Sarayında İman Direnişi", "Faith Amidst Tyranny"),
    ("p:asiye", "p:musa", "narrative", "Nil'den Saraya Himaye", "Protection of Infant Moses"),
    ("p:suleyman", "p:belkis", "narrative", "Mektup & Hakikate Teslimiyet", "Correspondence & Submission"),
    ("p:zulkarneyn", "n:yecuc_mecuc", "narrative", "Demir-Bakır Sedd İnşası", "Barrier Against Corruption"),
    ("p:isa", "n:havariler", "narrative", "Allah'ın Yardımcıları", "Disciples & Helpers"),
    ("p:muhammed", "n:kureys", "narrative", "Mekke Tebliğ Süreci", "Makkan Mission"),
    ("p:muhammed", "n:ensar_muhacir", "narrative", "Hicret & Medine Kardeşliği", "Hijrah & Madinan Brotherhood"),
    ("p:muhammed", "n:muminler", "narrative", "Üsve-i Hasene (En Güzel Örnek)", "Exemplar Model (33:21)"),

    # ---- Places <-> People / Nations / Stories (narrative) ----
    ("p:ibrahim", "pl:kabe", "narrative", "Temellerini Yükseltme (2:127)", "Raising Foundations (2:127)"),
    ("p:ismail", "pl:kabe", "narrative", "Temellerini Yükseltme (2:127)", "Raising Foundations (2:127)"),
    ("pl:kabe", "pl:mekke", "structural", "Mekke'nin Kalbi", "Heart of Makkah"),
    ("p:muhammed", "pl:mekke", "narrative", "Doğum ve İlk Vahiy Şehri", "Birthplace & First Revelation"),
    ("p:muhammed", "pl:medine", "narrative", "Hicret ve İslam Toplumu", "Hijrah & Community"),
    ("p:muhammed", "pl:kudus", "narrative", "İsrâ Gece Yürüyüşü (17:1)", "Night Journey (17:1)"),
    ("p:davud", "pl:kudus", "narrative", "Nübüvvet Merkezi", "Center of Ministry"),
    ("p:suleyman", "pl:kudus", "narrative", "Mescid ve Hükümranlık", "Sanctuary & Rule"),
    ("p:yusuf", "pl:misir", "narrative", "Hazine Bakanlığı & Buluşma", "Stewardship & Reunion"),
    ("p:musa", "pl:misir", "narrative", "Doğum ve Firavun Mücadelesi", "Birth & Exodus"),
    ("p:musa", "pl:tur", "narrative", "Vahiy ve Tevrat Levhaları", "Revelation & Tablets"),
    ("p:musa", "pl:medyen", "narrative", "Hicret ve Sığınma Yılları", "Years of Refuge"),
    ("p:suayb", "pl:medyen", "narrative", "Medyen Tebliği", "Mission in Midian"),
    ("p:belkis", "pl:sebe", "narrative", "Sebe Melikesi", "Queen of Sheba"),
    ("n:kureys", "pl:mekke", "narrative", "Kâbe Muhafızlığı", "Custodians of Makkah"),
    ("n:ensar_muhacir", "pl:medine", "narrative", "Kardeşlik Yurdu", "City of Brotherhood"),
    ("pl:medine", "pl:bedir", "narrative", "İlk Büyük Zafer", "First Decisive Battle"),
    ("pl:medine", "pl:uhud", "narrative", "Sebat İmtihanı", "Trial of Steadfastness"),

    # ---- Stories <-> People / Nations / Places (narrative) ----
    ("st:yaratilis", "p:adem", "narrative", "Ana Şahsiyet", "Central Figure"),
    ("st:yaratilis", "p:havva", "narrative", "Ana Şahsiyet", "Central Figure"),
    ("st:habil_kabil", "p:adem", "narrative", "Âdem'in İki Oğlu", "Two Sons of Adam"),
    ("st:tufan", "p:nuh", "narrative", "Ana Şahsiyet", "Central Figure"),
    ("st:tufan", "n:nuh_kavmi", "narrative", "Tufan İmtihanı", "Trial of the Flood"),
    ("st:ibrahim_ates", "p:ibrahim", "narrative", "Ana Şahsiyet", "Central Figure"),
    ("st:kabe_insa", "p:ibrahim", "narrative", "Bânisi", "Co-Builder"),
    ("st:kabe_insa", "p:ismail", "narrative", "Bânisi", "Co-Builder"),
    ("st:kabe_insa", "pl:kabe", "narrative", "İnşa Edilen Mabed", "Built Sanctuary"),
    ("st:yusuf_kissasi", "p:yusuf", "narrative", "Ana Şahsiyet", "Central Figure"),
    ("st:yusuf_kissasi", "p:yakub", "narrative", "Hasret ve Kavuşma", "Longing & Reunion"),
    ("st:yusuf_kissasi", "pl:misir", "narrative", "Kıssa Mekânı", "Setting"),
    ("st:musa_firavun", "p:musa", "narrative", "Ana Şahsiyet", "Central Figure"),
    ("st:musa_firavun", "p:harun", "narrative", "Destekçi", "Co-Messenger"),
    ("st:musa_firavun", "p:firavun", "narrative", "Karşıt Güç", "Antagonist"),
    ("st:musa_firavun", "pl:misir", "narrative", "Kıssa Mekânı", "Setting"),
    ("st:musa_hizir", "p:musa", "narrative", "Yolcu / Öğrenci", "Seeker"),
    ("st:musa_hizir", "p:hizir", "narrative", "Hikmet Rehberi", "Guide"),
    ("st:ashab_kehf_st", "n:ashab_kehf", "narrative", "Mağara Gençleri", "The Youths"),
    ("st:suleyman_belkis", "p:suleyman", "narrative", "Ana Şahsiyet", "Central Figure"),
    ("st:suleyman_belkis", "p:belkis", "narrative", "Sebe Kraliçesi", "Queen of Sheba"),
    ("st:suleyman_belkis", "pl:sebe", "narrative", "Kıssa Mekânı", "Setting"),
    ("st:yunus_balik", "p:yunus", "narrative", "Ana Şahsiyet", "Central Figure"),
    ("st:meryem_isa", "p:meryem", "narrative", "Ana Şahsiyet", "Central Figure"),
    ("st:meryem_isa", "p:isa", "narrative", "Mucizevî Doğum", "Miraculous Birth"),
    ("st:isra_mirac", "p:muhammed", "narrative", "Mi'râc Yolculuğu", "Ascension"),
    ("st:isra_mirac", "pl:kabe", "narrative", "Başlangıç Noktası", "Origin Point"),
    ("st:isra_mirac", "pl:kudus", "narrative", "İsrâ Durağı", "Destination of Isra"),
    ("st:fil_vakasi", "n:kureys", "narrative", "Kâbe'nin Korunması", "Protection of Makkah"),
    ("st:fil_vakasi", "pl:kabe", "narrative", "Hedef Alınan Mabed", "Protected Sanctuary"),

    # ---- Concepts <-> Concepts & Concepts <-> People/Places (thematic) ----
    ("c:tevhid", "c:vahiy", "thematic", "Vahyin Özü", "Core of Revelation"),
    ("c:tevhid", "c:zulm_sirk", "thematic", "Zıt Kavramlar (Tevhid vs Şirk)", "Antithesis (Tawhid vs Shirk)"),
    ("c:tevhid", "p:ibrahim", "thematic", "Hanîf Tevhid Önderi", "Model of Hanif Monotheism"),
    ("c:rahmet", "c:tovbe", "thematic", "Rahmet Kapısı (39:53)", "Door of Mercy (39:53)"),
    ("c:rahmet", "p:muhammed", "thematic", "Rahmeten li'l-Âlemîn (21:107)", "Mercy to the Worlds (21:107)"),
    ("c:sabir", "c:tevekkul", "thematic", "Ayrılmaz İkili (16:42)", "Twin Virtues (16:42)"),
    ("c:sabir", "p:eyyub", "thematic", "Sabır Zirvesi", "Pinnacle of Patience"),
    ("c:sabir", "p:yakub", "thematic", "Sabr-ı Cemîl", "Beautiful Patience"),
    ("c:sabir", "p:yusuf", "thematic", "İffet ve Sabır", "Chastity & Patience"),
    ("c:sukur", "p:suleyman", "thematic", "Şükür Duası (27:19)", "Prayer of Gratitude (27:19)"),
    ("c:sukur", "p:lokman", "thematic", "Hikmet ve Şükür (31:12)", "Wisdom & Gratitude (31:12)"),
    ("c:adalet", "c:infak", "thematic", "Toplumsal Denge", "Social Justice"),
    ("c:adalet", "p:davud", "thematic", "Adaletle Hüküm (38:26)", "Just Governance (38:26)"),
    ("c:adalet", "p:suayb", "thematic", "Ölçü ve Tartı Adaleti", "Commercial Integrity"),
    ("c:takva", "c:adalet", "thematic", "'Adalet Takvâya En Yakındır' (5:8)", "Justice Nearest to Taqwa (5:8)"),
    ("c:takva", "c:kardeslik", "thematic", "Üstünlük Ölçüsü (49:13)", "Measure of Honor (49:13)"),
    ("c:ilim_tefekkur", "c:kozmos", "thematic", "Âfâk ve Enfüs Tefekkürü (41:53)", "Contemplating Signs (41:53)"),
    ("c:ilim_tefekkur", "p:lokman", "thematic", "Hikmet Ekolü", "School of Wisdom"),
    ("c:ilim_tefekkur", "p:hizir", "thematic", "Ledün İlmi (18:65)", "Divine Knowledge (18:65)"),
    ("c:salat_dua", "c:tovbe", "thematic", "Yöneliş ve Arınma", "Turning & Purification"),
    ("c:salat_dua", "p:yunus", "thematic", "Zünnûn Duası (21:87)", "Supplication in Darkness (21:87)"),
    ("c:salat_dua", "p:zekeriyya", "thematic", "Gizli Niyaz (19:3)", "Quiet Supplication (19:3)"),
    ("c:ahiret", "pl:cennet", "thematic", "İyilerin Yurdu", "Abode of Righteous"),
    ("c:ahiret", "pl:cehennem", "thematic", "Zalimlerin Karşılığı", "Consequence of Oppression"),
    ("c:aile_anne_baba", "p:lokman", "thematic", "Evlada Öğütler (31:14)", "Counsel on Parents (31:14)"),
    ("c:aile_anne_baba", "p:yahya", "thematic", "Anne-Babaya İyilik (19:14)", "Dutiful to Parents (19:14)"),
    ("c:kardeslik", "n:ensar_muhacir", "thematic", "Tarihî Kardeşlik Örneği", "Living Brotherhood"),
    ("c:infak", "n:muminler", "thematic", "Müminlerin Vasfı", "Mark of Believers"),

    # ---- Phase 10: Salvation & Worship Bridges (each edge cites its Quranic evidence) ----
    ("c:tovbe", "pl:cennet", "thematic", "Tövbe Edenlere Cennet Vaadi (19:60; 25:70-71; 39:53; 66:8)", "Paradise Promised to the Penitent (19:60; 25:70-71; 39:53; 66:8)"),
    ("c:tovbe", "c:maghfirah", "thematic", "Tövbe Mağfirete Götürür (3:135; 4:110; 39:53)", "Tawbah Leads to Maghfirah (3:133-136; 4:110; 39:53)"),
    ("c:maghfirah", "pl:cennet", "thematic", "Mağfiret Cennet Müjdesidir (3:133; 3:136; 9:72)", "Maghfirah Opens the Way to Paradise (3:133; 3:136; 9:72)"),
    ("c:rahmet", "c:maghfirah", "thematic", "Rahmetin Tezahürü Mağfirettir (7:156; 39:53)", "Mercy Manifests as Forgiveness (7:156; 39:53)"),
    ("c:salat_dua", "c:zikir", "thematic", "Namaz Allah'ı Zikretmektir (20:14; 29:45)", "Prayer is Remembrance of God (20:14; 29:45)"),
    ("c:salat_dua", "c:takva", "thematic", "Namaz Takvâya Erdirir (2:21; 29:45; 87:14-15)", "Prayer Nurtures Taqwa (2:21; 29:45; 87:14-15)"),
    ("c:salat_dua", "pl:cennet", "thematic", "Namaz ve Zikir Cennete Götürür (13:28; 23:1-11; 29:45)", "Salah and Dhikr Lead to Paradise (13:28; 23:1-11; 29:45)"),
    ("c:takva", "pl:cennet", "thematic", "Takvâ Sahipleri Cennete Mirasçıdır (3:133; 19:63; 25:15)", "The God-Conscious Inherit Paradise (3:133; 19:63; 25:15)"),
    ("c:sabir", "c:zafer", "thematic", "Sabırla Allah'ın Yardımı Gelir (2:153; 8:46; 47:7)", "Patience Brings Divine Victory (2:153; 8:46; 47:7)"),
    ("c:sabir", "pl:cennet", "thematic", "Sabredenlerin Mükâfatı Cennettir (3:200; 16:96; 39:10)", "Paradise is the Reward of the Patient (3:200; 16:96; 39:10)"),

    # ---- Roots <-> Concepts (linguistic) ----
    ("r:رحم", "c:rahmet", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:علم", "c:ilim_tefekkur", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:عقل", "c:ilim_tefekkur", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:فكر", "c:ilim_tefekkur", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:صبر", "c:sabir", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:شكر", "c:sukur", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:حمد", "c:sukur", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:عدل", "c:adalet", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:قسط", "c:adalet", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:وكل", "c:tevekkul", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:وقي", "c:takva", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:صلو", "c:salat_dua", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:ذكر", "c:salat_dua", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:توب", "c:tovbe", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:غفر", "c:tovbe", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:نفق", "c:infak", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:زكو", "c:infak", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:أمن", "c:tevhid", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:خلص", "c:tevhid", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:سلم", "c:kardeslik", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:أخو", "c:kardeslik", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:خلق", "c:kozmos", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:سمو", "c:kozmos", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:نجم", "c:kozmos", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:نزل", "c:vahiy", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:وحي", "c:vahiy", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:قرأ", "c:vahiy", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:ظلم", "c:zulm_sirk", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:شرك", "c:zulm_sirk", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:ولد", "c:aile_anne_baba", "linguistic", "Kök – Kavram Bağı", "Root – Concept Link"),
    ("r:أخو", "p:musa", "linguistic", "Kardeşlik Bağı", "Brotherhood Link"),
]

# Guided journeys (like "Jesus's Family Tree from Adam" in the video!)
GUIDED_JOURNEYS = [
    {
        "id": "j:prophetic_lineage",
        "titleTr": "Nübüvvet Silsilesi: Âdem'den Muhammed'e",
        "titleEn": "Prophetic Lineage: Adam to Muhammad",
        "descTr": "İlk peygamber Hz. Âdem'den Hz. Nûh, İbrâhim, İsmâil ve Hâtemü'l-Enbiyâ Hz. Muhammed'e (s.a.v.) uzanan vahiy zinciri.",
        "descEn": "Trace the prophetic chain from Adam through Noah, Abraham, and Ishmael to Prophet Muhammad (PBUH).",
        "from": "p:adem",
        "to": "p:muhammed",
    },
    {
        "id": "j:rahmet_root",
        "titleTr": "Rahmet Kökü (ر-ح-م) ve Besmele Ağı",
        "titleEn": "The Root of Mercy (ر-ح-م) Network",
        "descTr": "Kuran'ın açılışındaki Rahmân ve Rahîm kavramlarının ayetler ve şefkat temasıyla kurduğu bağlantılar.",
        "descEn": "Explore how the Arabic root r-h-m weaves through the opening verses and the concept of Mercy.",
        "from": "r:رحم",
        "to": "p:muhammed",
    },
    {
        "id": "j:musa_to_isa",
        "titleTr": "Mûsâ'dan Îsâ'ya ve Sabır Yolculuğu",
        "titleEn": "Moses to Jesus & Spiritual Wisdom",
        "descTr": "Benî İsrâîl peygamberlik halkası üzerinden Hz. Mûsâ'dan Hz. Dâvûd, Süleymân ve Hz. Îsâ'ya uzanan hat.",
        "descEn": "Follow the Israelite prophetic thread from Moses through David and Solomon to Jesus.",
        "from": "p:musa",
        "to": "p:isa",
    },
    {
        "id": "j:sabir_tevekkul",
        "titleTr": "Yûsuf'un Sabrından Tevekkül ve Zikir'e",
        "titleEn": "From Joseph's Patience to Trust in God",
        "descTr": "Ahsenü'l-Kasas'tan (Yûsuf Kıssası) Sabır, Tevekkül ve Zünnûn duasına uzanan kavramsal köprü.",
        "descEn": "Conceptual bridge from Joseph's story through Patience and Trust in God to Supplication.",
        "from": "p:yusuf",
        "to": "p:yunus",
    },
    {
        "id": "j:ayatul_kursi",
        "titleTr": "Âyetü'l-Kürsî (2:255) → İhlâs (112:1)",
        "titleEn": "Ayat al-Kursi (2:255) → Al-Ikhlas (112:1)",
        "descTr": "Kuran'ın en büyük tevhid ayetlerinden biri olan Âyetü'l-Kürsî ile İhlâs Suresi arasındaki tevhid ve kök bağı.",
        "descEn": "Trace the Tawhid and linguistic connection between Ayat al-Kursi (2:255) and Surah Al-Ikhlas (112:1).",
        "from": "a:2:255",
        "to": "a:112:1",
    },
]
