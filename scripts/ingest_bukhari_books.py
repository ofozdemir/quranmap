#!/usr/bin/env python3
"""
Deterministic, idempotent Sahih al-Bukhari book ingestion (Waves 1, 2, 3 & 4).

Reads the pinned Fawaz Ahmed Hadith API editions (Arabic / Turkish / English)
at the commit recorded in scripts/hadith/manifest.json and emits normalized,
raw book datasets under scripts/hadith/books/. The build step
(scripts/build_hadith_layer.py) merges these datasets with the curated seed
without touching the existing curated narrations.

Wave 1 books:
   1  Kitab al-Wahy       (01-revelation.json)
   2  Kitab al-Iman       (02-belief.json)
   3  Kitab al-Ilm        (03-knowledge.json)
   8  Kitab as-Salah      (08-prayer.json)
  65  Kitab at-Tafsir     (65-tafsir.json)

Wave 2 books (high-signal):
  24  Kitab az-Zakah      (24-zakah.json)
  25  Kitab al-Hajj       (25-hajj.json)
  30  Kitab as-Sawm       (30-fasting.json)
  60  Kitab al-Anbiya     (60-prophets.json)
  81  Kitab ar-Riqaq      (81-riqaq.json)

Wave 3 books (theology, ethics & supplication):
  66  Kitab Fada'il al-Qur'an              (66-virtues-of-the-quran.json)
  78  Kitab al-Adab                         (78-good-manners.json)
  80  Kitab ad-Da'awat                     (80-invocations.json)
  92  Kitab al-Fitan                       (92-afflictions.json)
  96  Kitab al-I'tisam bil-Kitab was-Sunnah (96-holding-fast-to-the-quran-and-sunnah.json)
  97  Kitab at-Tawhid                      (97-tawhid.json)

Wave 4 books (ethics, family, charity & history):
   4  Kitab al-Wudu                       (04-ablutions.json)
  56  Kitab al-Jihad was-Siyar            (56-jihad.json)
  64  Kitab al-Maghazi                    (64-maghazi.json)
  67  Kitab an-Nikah                      (67-marriage.json)
  76  Kitab at-Tibb                       (76-medicine.json)
  93  Kitab al-Ahkam                      (93-judgments.json)

Policies:
- Exact API / Dar-us-Salam numbering (`bookNo`, `hadithNo`, `inBookNo`) is kept.
  Non-integer API rows (e.g. 402.2) are ignored, matching manifest numbering.
- Explicit Quran citations in the source editions (e.g. `(8.24)`,
  `Bakara 255`, `Surah al-Baqarah 255`, `[Enfal 24]`) produce `cross_verified`
  links. Textual / normalized-Arabic quotation matches produce `machine_linked`
  links.
- No `asbab_nuzul` tag is ever inferred automatically. Automated links default
  to `explains` for Book 65 (Tafsir) and `confirms` for all other books.
- For Book 60 (al-Anbiya), narrations are conservatively linked to existing
  Quran `person` nodes (recorded as `related_concept`) only on unambiguous
  prophet-name matches in the Arabic / Turkish / English text; Arabic-only
  names are not trusted without translation corroboration to avoid isnad and
  lexical ambiguities.
- For Book 80 (ad-Da'awat) and Book 97 (at-Tawhid), narrations are
  conservatively linked to existing Quran `concept` nodes (recorded as
  `related_concept`) only on unambiguous multilingual textual matches; a
  translation match must be corroborated by the Arabic text or by the other
  translation.
- Narrator names are extracted only from explicit formulas in the Arabic isnad
  text and are marked with generic, unassessed metadata. Every automated chain
  is emitted with `complete: false` and an explicit, never-filled gap.

Usage:
    python scripts/ingest_bukhari_books.py
    python scripts/ingest_bukhari_books.py --force-download
    python scripts/ingest_bukhari_books.py --offline
"""
from __future__ import annotations

import argparse
import copy
import hashlib
import json
import re
import sys
import urllib.request
from collections import defaultdict
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
MANIFEST_PATH = ROOT / "scripts" / "hadith" / "manifest.json"
CHAPTERS_PATH = ROOT / "scripts" / "hadith" / "chapters.json"
OUT_DIR = ROOT / "scripts" / "hadith" / "books"
RAW_DIR = ROOT / "scripts" / "raw" / "hadith"
VERSES_PATH = ROOT / "public" / "data" / "quran-verses.json"
BASE_GRAPH_PATH = ROOT / "public" / "data" / "firmament-graph.json"

# Phase 18 safe refinement thresholds/constants.
SAFE_MIN_QUOTE_TOKENS = 4
SHINGLE_SIZE = 6
EN_CORROB_STOP = set(
    "a an the and or but if then so of to in on at by for from with as into upon about against "
    "is are was were be been being am do does did have has had will would shall should may might can could "
    "this that these those it its he she they them their his her him we us our you your i me my "
    "not no nor all any some every each other another such than too very only just also there here "
    "when what which who whom whose why how where while until till because though although "
    "said say says saying narrated messenger prophet allah lord god o"
    .split()
)
TR_CORROB_STOP = set(
    "ve bir bu da de ki için ile olan olarak allah resulullah resulü resulü neb i nebi nebi peygamber "
    "dedi dedi ki şöyle buyurdu rivayet edilmiştir nakledilmiştir hadis hadisi ne de mi mı mu mü ise ancak "
    "daha çok en gibi kadar sonra önce ona onu onun ben sen biz siz onlar var yok olur oldu olduğu ey ya "
    "diye ise hem ama fakat veya ya da karşı göre üzere"
    .split()
)

BOOK_CONFIG: dict[int, dict[str, str]] = {
    1: {
        "slug": "revelation",
        "bookNameTr": "Vahiy Kitabı",
        "bookNameEn": "Book of Revelation (Kitab al-Wahy)",
    },
    2: {
        "slug": "belief",
        "bookNameTr": "Îmân Kitabı",
        "bookNameEn": "Book of Belief (Kitab al-Iman)",
    },
    3: {
        "slug": "knowledge",
        "bookNameTr": "İlim Kitabı",
        "bookNameEn": "Book of Knowledge (Kitab al-Ilm)",
    },
    8: {
        "slug": "prayer",
        "bookNameTr": "Namaz Kitabı",
        "bookNameEn": "Book of Prayers (Kitab as-Salat)",
    },
    65: {
        "slug": "tafsir",
        "bookNameTr": "Tefsir Kitabı",
        "bookNameEn": "Book of Prophetic Commentary on the Qur'an (Kitab al-Tafsir)",
    },
    24: {
        "slug": "zakah",
        "bookNameTr": "Zekât Kitabı",
        "bookNameEn": "Book of Zakat (Kitab az-Zakah)",
    },
    25: {
        "slug": "hajj",
        "bookNameTr": "Hac Kitabı",
        "bookNameEn": "Book of Hajj (Kitab al-Hajj)",
    },
    30: {
        "slug": "fasting",
        "bookNameTr": "Oruç Kitabı",
        "bookNameEn": "Book of Fasting (Kitab as-Sawm)",
    },
    60: {
        "slug": "prophets",
        "bookNameTr": "Peygamberler Kitabı",
        "bookNameEn": "Book of Prophets (Kitab al-Anbiya)",
    },
    81: {
        "slug": "riqaq",
        "bookNameTr": "Kalpleri Yumuşatan Kitap",
        "bookNameEn": "Book of Heart-Softening (Kitab ar-Riqaq)",
    },
    66: {
        "slug": "virtues-of-the-quran",
        "bookNameTr": "Kur'an'ın Faziletleri",
        "bookNameEn": "Book of Virtues of the Qur'an",
    },
    78: {
        "slug": "good-manners",
        "bookNameTr": "Edep Kitabı",
        "bookNameEn": "Book of Good Manners (Kitab al-Adab)",
    },
    80: {
        "slug": "invocations",
        "bookNameTr": "Dualar Kitabı",
        "bookNameEn": "Book of Invocations (Kitab ad-Da'awat)",
    },
    92: {
        "slug": "afflictions",
        "bookNameTr": "Fitneler Kitabı",
        "bookNameEn": "Book of Afflictions (Kitab al-Fitan)",
    },
    96: {
        "slug": "holding-fast-to-the-quran-and-sunnah",
        "bookNameTr": "Kur'an ve Sünnet'e Sarılma Kitabı",
        "bookNameEn": "Book of Holding Fast to the Qur'an and Sunnah (Kitab al-I'tisam bil-Kitab was-Sunnah)",
    },
    97: {
        "slug": "tawhid",
        "bookNameTr": "Tevhid Kitabı",
        "bookNameEn": "Book of Tawhid (Kitab at-Tawhid)",
    },
    4: {
        "slug": "ablutions",
        "bookNameTr": "Abdest Kitabı",
        "bookNameEn": "Book of Ablutions (Kitab al-Wudu)",
    },
    56: {
        "slug": "jihad",
        "bookNameTr": "Cihat ve Siyer Kitabı",
        "bookNameEn": "Book of Jihad and Siyar (Kitab al-Jihad was-Siyar)",
    },
    64: {
        "slug": "maghazi",
        "bookNameTr": "Meğâzî Kitabı",
        "bookNameEn": "Book of Military Expeditions (Kitab al-Maghazi)",
    },
    67: {
        "slug": "marriage",
        "bookNameTr": "Nikâh Kitabı",
        "bookNameEn": "Book of Marriage (Kitab an-Nikah)",
    },
    76: {
        "slug": "medicine",
        "bookNameTr": "Tıp Kitabı",
        "bookNameEn": "Book of Medicine (Kitab at-Tibb)",
    },
    93: {
        "slug": "judgments",
        "bookNameTr": "Ahkâm Kitabı",
        "bookNameEn": "Book of Judgments (Kitab al-Ahkam)",
    },
}

WAVE1_BOOKS = {1, 2, 3, 8, 65}
WAVE2_BOOKS = {24, 25, 30, 60, 81}
WAVE3_BOOKS = {66, 78, 80, 92, 96, 97}
WAVE4_BOOKS = {4, 56, 64, 67, 76, 93}

# Conservative, unambiguous prophet-name forms used only for Book 60
# (Kitab al-Anbiya) -> existing Quran `person` node `related_concept` links.
# Ambiguous Turkish forms such as "Salih" (also a common adjective) are
# deliberately omitted; English forms are matched case-sensitively.
PROPHET_PERSON_FORMS: dict[str, dict[str, list[str]]] = {
    "p:adem": {"ar": ["آدم"], "tr": ["Adem", "Âdem"], "en": ["Adam"]},
    "p:idris": {"ar": ["إدريس"], "tr": ["İdris", "Idris"], "en": ["Idris", "Enoch"]},
    "p:nuh": {"ar": ["نوح"], "tr": ["Nuh", "Nûh"], "en": ["Noah"]},
    "p:hud": {"ar": ["هود"], "tr": ["Hud", "Hûd"], "en": ["Hud"]},
    "p:salih": {"ar": ["صالح"], "tr": [], "en": ["Salih", "Saleh"]},
    "p:ibrahim": {"ar": ["إبراهيم"], "tr": ["İbrahim", "Ibrahim"], "en": ["Abraham"]},
    "p:lut": {"ar": ["لوط"], "tr": ["Lut", "Lût"], "en": ["Lot"]},
    "p:ismail": {"ar": ["إسماعيل"], "tr": ["İsmail", "Ismail"], "en": ["Ishmael"]},
    "p:ishak": {"ar": ["إسحاق"], "tr": ["İshak", "Ishak"], "en": ["Isaac"]},
    "p:yakub": {"ar": ["يعقوب"], "tr": ["Yakub", "Yakup"], "en": ["Jacob"]},
    "p:yusuf": {"ar": ["يوسف"], "tr": ["Yusuf"], "en": ["Joseph"]},
    "p:eyyub": {"ar": ["أيوب"], "tr": ["Eyyub", "Eyyüb", "Eyüp", "Eyyüp"], "en": ["Job", "Ayyub"]},
    "p:suayb": {"ar": ["شعيب"], "tr": ["Şuayb", "Suayb"], "en": ["Shuayb", "Shuaib"]},
    "p:musa": {"ar": ["موسى"], "tr": ["Musa", "Mûsâ"], "en": ["Moses"]},
    "p:harun": {"ar": ["هارون"], "tr": ["Harun"], "en": ["Aaron"]},
    "p:davud": {"ar": ["داود", "داوود"], "tr": ["Davud", "Davut", "Dâvûd"], "en": ["David"]},
    "p:suleyman": {"ar": ["سليمان"], "tr": ["Süleyman", "Suleyman", "Süleymân"], "en": ["Solomon"]},
    "p:ilyas": {"ar": ["إلياس"], "tr": ["İlyas", "Ilyas"], "en": ["Elijah"]},
    "p:elyesa": {"ar": ["اليسع"], "tr": ["Elyesa"], "en": ["Elisha"]},
    "p:zulkifl": {"ar": ["ذو الكفل", "ذا الكفل"], "tr": ["Zülkifl", "Zulkifl"], "en": ["Dhul-Kifl", "Zul-Kifl", "Dhul Kifl"]},
    "p:yunus": {"ar": ["يونس"], "tr": ["Yunus", "Yûnus"], "en": ["Jonah"]},
    "p:zekeriyya": {"ar": ["زكريا"], "tr": ["Zekeriyya", "Zekeriya"], "en": ["Zechariah"]},
    "p:yahya": {"ar": ["يحيى"], "tr": ["Yahya", "Yahyâ"], "en": ["John"]},
    "p:isa": {"ar": ["عيسى"], "tr": ["İsa", "Isa", "Îsâ"], "en": ["Jesus"]},
    "p:muhammed": {"ar": ["محمد"], "tr": ["Muhammed", "Muhammad"], "en": ["Muhammad"]},
}

# Conservative concept-term forms used only for Books 80 (ad-Da'awat) and 97
# (at-Tawhid) -> existing Quran `concept` node `related_concept` links.
# Forms are unambiguous lexical phrases; matching requires at least one
# translation (Turkish or English) hit corroborated by the Arabic text or by
# the other translation. Ambiguous single words are deliberately omitted.
CONCEPT_FORMS: dict[str, dict[str, list[str]]] = {
    "c:tevhid": {
        "ar": [
            "التوحيد",
            "توحيد",
            "لا إله إلا الله",
            "لا إله إلا أنت",
            "يوحدوا الله",
            "يوحد الله",
            "وحدانية",
        ],
        "tr": [
            "tevhid",
            "Allah'ın birliği",
            "Allah’ın birliği",
            "la ilaha illallah",
            "la ilahe illallah",
            "Allah'tan başka ilah yoktur",
            "Allah’tan başka ilah yoktur",
            "Senden başka ilah yoktur",
            "Ondan başka ilah yoktur",
            "Ortağı bulunmayan Allah'tan başka ilah yoktur",
            "Ortağı olmayan Allah'tan başka ilah yoktur",
        ],
        "en": [
            "tawhid",
            "tauhid",
            "oneness of allah",
            "la ilaha illallah",
            "la ilaha il-lallah",
            "la ilaha illal-lahu",
            "la ilaha illal-lah",
            "none has the right to be worshipped but allah",
            "none deserves worship but allah",
            "there is no god but allah",
            "no god but allah",
        ],
    },
    "c:rahmet": {
        "ar": [
            "الرحمة",
            "رحمه",
            "رحمته",
            "برحمته",
            "ارحم",
            "يرحم",
            "الراحمين",
            "رحماء",
            "مرحوم",
        ],
        "tr": [
            "rahmet",
            "rahmeti",
            "rahmetinden",
            "merhamet",
            "merhameti",
            "merhametinden",
            "merhametli",
            "merhamet et",
        ],
        "en": [
            "mercy",
            "merciful",
            "mercifully",
            "compassion",
            "bestow mercy",
            "shows mercy",
            "have mercy",
        ],
    },
    "c:zikir": {
        "ar": [
            "الذكر",
            "ذكر الله",
            "ذكر اسم الله",
            "ذكرت اسم الله",
            "وذكرت اسم الله",
            "يذكرون الله",
            "يذكر الله",
            "باسم الله",
            "اذكر",
            "أذكر",
            "اذكروا",
            "فاذكروا",
            "الذاكرين",
            "ذاكر",
            "ذاكره",
            "أهل الذكر",
            "ذكرني",
            "ذكرته",
            "فذكر",
        ],
        "tr": [
            "zikir",
            "zikirler",
            "zikreden",
            "zikredenler",
            "zikrederek",
            "zikrederken",
            "zikrederse",
            "zikreder",
            "zikrediyor",
            "zikrediyorlar",
            "zikredip",
            "zikredin",
            "zikredilmesi",
            "anmak",
            "anar",
            "anması",
            "anılması",
            "anarım",
            "andığı",
            "Allah'ı anmak",
            "Allah'ı anan",
            "Allah'ı zikreden",
            "Allah'ın ismini zikreden",
            "Allah'ın ismini zikredip",
            "Allah'ın ismini zikrediyorlar",
        ],
        "en": [
            "dhikr",
            "remembrance",
            "remembrance of allah",
            "remember allah",
            "remembering allah",
            "mention of allah",
            "mentioning allah",
            "mention the name of allah",
            "mentioning the name of allah",
            "mentioned the name of allah",
            "mention allah's name",
            "mentioning allah's name",
            "mentioned allah's name",
            "celebrate the praises of allah",
            "celebrating the praises of allah",
            "remembers me",
            "remember him",
            "remember me",
            "remembering me",
            "remembering him",
        ],
    },
    "c:maghfirah": {
        "ar": [
            "المغفرة",
            "مغفرة",
            "غفران",
            "استغفار",
            "استغفر",
            "فاغفر",
            "اغفر",
            "يغفر",
            "تغفر",
            "غفرت",
            "غفور",
            "غفار",
        ],
        "tr": [
            "mağfiret",
            "bağışlanma",
            "istiğfar",
            "istiğfarın",
            "affet",
            "bağışla",
            "bağışlaması",
            "bağışlayacak",
            "günahları bağışlayan",
            "günahlarını affet",
            "beni affet",
        ],
        "en": [
            "forgiveness",
            "forgive",
            "forgiving",
            "forgive me",
            "asking for forgiveness",
            "pardon",
        ],
    },
    "c:takva": {
        "ar": [
            "التقوى",
            "تقوى",
            "متقين",
            "متقي",
            "متقون",
            "اتقوا",
            "فاتقوا",
            "اتق",
            "فاتق",
            "اتق الله",
            "فاتق الله",
            "اتقوا النار",
            "فاتقوا النار",
            "يتق",
        ],
        "tr": [
            "takva",
            "takvaya",
            "takvalı",
            "Allah'tan kork",
            "Allah’tan kork",
            "Allah'tan korkup",
            "ateşten korunun",
            "ateşten korunmak",
            "Allah korkusu",
            "korkup sakınan",
            "sakınıp korkan",
        ],
        "en": [
            "taqwa",
            "piety",
            "pious",
            "god-fearing",
            "god consciousness",
            "fear allah",
            "fear of allah",
            "afraid of allah",
            "save yourself from the fire",
            "save yourself from the hell fire",
            "guard against evil",
            "fear him",
        ],
    },
    "c:tovbe": {
        "ar": [
            "التوبة",
            "توبة",
            "توبوا",
            "يتوب",
            "تبت",
            "تواب",
            "تائبون",
            "يتوبون",
        ],
        "tr": [
            "tövbe",
            "tövbeleri",
            "tövbe et",
            "tevbeleri",
            "tövbe eder",
            "tövbe edip",
        ],
        "en": [
            "repentance",
            "repent",
            "repented",
            "turns in repentance",
            "turning in repentance",
        ],
    },
    "c:salat_dua": {
        "ar": [
            "الدعاء",
            "دعاء",
            "ادعوا",
            "يدعو",
            "فدعا",
            "دعوت",
            "دعوته",
            "الصلاة",
            "صلاة",
            "الصلوات",
            "يصلي",
            "فصلى",
            "فصلوا",
        ],
        "tr": [
            "dua",
            "duası",
            "duasını",
            "dua et",
            "dua eder",
            "dua ederdi",
            "dua edip",
            "namaz",
            "namazı",
            "namazın",
            "namaz kılar",
        ],
        "en": [
            "invocation",
            "invocations",
            "supplication",
            "supplicate",
            "supplicated",
            "prayer",
            "prayers",
            "pray",
            "prayed",
            "invoke allah",
            "invoked allah",
            "invoking allah",
        ],
    },
    "c:ahiret": {
        "ar": [
            "الآخرة",
            "الاخرة",
            "القيامة",
            "يوم القيامة",
            "الحساب",
            "المعاد",
        ],
        "tr": [
            "ahiret",
            "ahirette",
            "ahiretin",
            "kıyamet",
            "kıyamette",
            "kıyamet günü",
            "hesap günü",
        ],
        "en": [
            "hereafter",
            "the afterlife",
            "day of resurrection",
            "resurrection",
            "day of judgment",
            "day of reckoning",
            "judgment day",
        ],
    },
    "c:sabir": {
        "ar": [
            "الصبر",
            "صبر",
            "اصبر",
            "فاصبر",
            "الصابرين",
            "صابر",
            "صابرين",
            "الصابرون",
            "صابرون",
        ],
        "tr": [
            "sabır",
            "sabırlı",
            "sabret",
            "sabreden",
            "sabır et",
        ],
        "en": [
            "patience",
            "patient",
            "perseverance",
            "persevere",
            "persevered",
        ],
    },
    "c:sukur": {
        "ar": [
            "الشكر",
            "شكر",
            "اشكر",
            "اشكروا",
            "الشاكرين",
            "شاكر",
            "شاكرون",
            "الحمد",
            "فالحمد",
            "حمد",
        ],
        "tr": [
            "şükür",
            "şükret",
            "şükreder",
            "şükreden",
            "şükredin",
            "hamd",
            "hamdolsun",
            "hamd eder",
        ],
        "en": [
            "gratitude",
            "grateful",
            "thankful",
            "give thanks",
            "giving thanks",
            "praise",
            "praising",
            "thanks",
        ],
    },
    "c:tevekkul": {
        "ar": [
            "التوكل",
            "توكل",
            "يتوكل",
            "المتوكلين",
            "توكلت",
            "متوكل",
            "فليتوكل",
        ],
        "tr": [
            "tevekkül",
            "tevekkül et",
            "tevekkül ettim",
            "tevekkül edip",
            "Allah'a güven",
            "Allah'a dayandım",
            "sana dayandım",
        ],
        "en": [
            "trust in allah",
            "reliance upon allah",
            "put trust in allah",
            "trust in god",
            "rely on allah",
            "i trust in allah",
            "tawakkul",
        ],
    },
    "c:zulm_sirk": {
        "ar": [
            "الظلم",
            "ظلم",
            "ظالم",
            "الكبر",
            "الشرك",
            "شرك",
            "مشرك",
            "المشركين",
            "كبرياء",
            "الكبرياء",
        ],
        "tr": [
            "zulüm",
            "kibir",
            "şirk",
            "müşrik",
            "kibirlenme",
            "haksızlık",
            "büyüklük taslama",
        ],
        "en": [
            "oppression",
            "arrogance",
            "polytheism",
            "shirk",
            "associate partners",
            "injustice",
            "tyranny",
        ],
    },
    "c:kardeslik": {
        "ar": [
            "الأخوة",
            "الإخوة",
            "اخوة",
            "أخوك",
            "أخوه",
            "أخيه",
            "المسلم أخو المسلم",
            "إصلاح",
            "صلح",
            "إخوانكم",
            "إخوان",
        ],
        "tr": [
            "kardeşlik",
            "kardeş",
            "kardeşin",
            "kardeşler",
            "barış",
            "sulh",
            "aralarını düzeltme",
            "kardeşleriniz",
        ],
        "en": [
            "brotherhood",
            "brother",
            "brethren",
            "brothers",
            "reconcile",
            "reconciliation",
            "peacemaking",
            "make peace",
        ],
    },
    "c:aile_anne_baba": {
        "ar": [
            "الوالدين",
            "الوالد",
            "الوالدة",
            "بر الوالدين",
            "الأرحام",
            "صلة الرحم",
            "اقرباء",
            "الأقرباء",
            "قريب",
            "أقرباء",
        ],
        "tr": [
            "anne-baba",
            "anne baba",
            "anne-babaya",
            "anne ve baba",
            "anne babaya",
            "anne babayı",
            "sıla-i rahim",
            "akrabalık",
            "akrabalar",
            "aile",
            "anne babanın",
        ],
        "en": [
            "parents",
            "mother",
            "father",
            "kinship",
            "family ties",
            "relatives",
            "one's parents",
            "his parents",
            "their parents",
        ],
    },
    "c:infak": {
        "ar": [
            "الصدقة",
            "صدقة",
            "الزكاة",
            "زكاة",
            "الإنفاق",
            "إنفاق",
            "ينفق",
            "تصدق",
            "الصدقات",
            "يتصدق",
        ],
        "tr": [
            "sadaka",
            "zekat",
            "zekât",
            "infak",
            "yardım etme",
            "hayır yapma",
        ],
        "en": [
            "charity",
            "almsgiving",
            "spend in the way of allah",
            "give charity",
            "gave in charity",
            "gives in charity",
        ],
    },
    "c:vahiy": {
        "ar": [
            "القرآن",
            "قرآن",
            "كتاب الله",
            "السنة",
            "سنة النبي",
            "سنتي",
        ],
        "tr": [
            "Kur'an",
            "Kuran",
            "Kur’an",
            "Kur'an'a",
            "Kur'an'ı",
            "sünnet",
            "sünnetim",
            "sünnetime",
            "Allah'ın kitabı",
            "Kitabullah",
        ],
        "en": [
            "quran",
            "qur'an",
            "sunnah",
            "my sunnah",
            "book of allah",
            "revelation",
        ],
    },
}

MAX_LINKS_PER_HADITH = 20
MAX_RANGE_EXPANSION = 20

AR_MARKS = re.compile(
    r"[\u064B-\u065F\u0670\u06D6-\u06ED\u0640\u200B-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]"
)
ARABIC_LETTERS = re.compile(r"[\u0621-\u064A]")
LATIN_FOLD = str.maketrans(
    {
        "â": "a",
        "ä": "a",
        "à": "a",
        "á": "a",
        "å": "a",
        "î": "i",
        "ï": "i",
        "ì": "i",
        "í": "i",
        "ı": "i",
        "û": "u",
        "ü": "u",
        "ù": "u",
        "ú": "u",
        "ô": "o",
        "ö": "o",
        "ò": "o",
        "ó": "o",
        "ğ": "g",
        "ş": "s",
        "ç": "c",
        "ñ": "n",
        "é": "e",
        "è": "e",
        "ê": "e",
        "ë": "e",
        "ž": "z",
        "’": "",
        "‘": "",
        "`": "",
        "'": "",
        "ʿ": "",
        "ʾ": "",
    }
)

TR_COMMENTARY_MARKERS = [
    re.compile(r"Fethu['’`]?l[- ]?Bari", re.IGNORECASE),
    re.compile(r"Diğer\s*[Tt]ahric"),
    re.compile(r"Hadisin geçtiği diğer yerler", re.IGNORECASE),
    re.compile(r"\bTekrar(?:ı|i)?(?:\s+yerler)?\s*(?:[:;.,]|\d|$)"),
]

# Arabic isnad markers and name delimiters (used on diacritic-stripped text).
NAME_DELIMITERS = [
    "قال",
    "قالت",
    "قالا",
    "قالوا",
    "قلت",
    "فقال",
    "فقالت",
    "فقلت",
    "فأخبرني",
    "فأخبرنا",
    "فحدثنا",
    "فحدثني",
    "أراه",
    "أظنه",
    "حسبه",
    "يعني",
    "رضي",
    "رضى",
    "يقول",
    "تقول",
    "يقولان",
    "سمعت",
    "سمع",
    "سمعنا",
    "عن",
    "أن",
    "أنه",
    "أنها",
    "أنهم",
    "إن",
    "إنه",
    "حدثنا",
    "حدثني",
    "حدثه",
    "حدثها",
    "حدثهم",
    "أخبرنا",
    "أخبرني",
    "أخبره",
    "أخبرها",
    "أخبرهم",
    "أنبأنا",
    "أنبأني",
    "صلى",
    "رضي",
    "عليه",
    "عليها",
    "عليهم",
    "على",
    "في",
    "من",
    "إلى",
    "بعد",
    "قبل",
    "بين",
    "عند",
    "يوم",
    "حين",
    "إذا",
    "كان",
    "كنت",
    "كانت",
    "لا",
    "ما",
    "هذا",
    "هذه",
    "ذلك",
    "تلك",
    "وهو",
    "وهي",
    "يحدث",
    "تحدث",
    "مولى",
    "زوج",
    "رسول",
    "النبي",
    "نبي",
]
NAME_DELIMITER_RE = re.compile(
    r"\s+(?:" + "|".join(sorted(NAME_DELIMITERS, key=len, reverse=True)) + r")\b"
)

HONORIFICS_RE = re.compile(
    r"\b(?:رض[يى] الله عن(?:ه|ها|هما|هم)|رحمه الله|عليه السلام|صلى الله عليه وسلم|"
    r"أم المؤمنين|زوج النبي|مولى(?: ابن عمر)?)\b"
)

REJECT_NAMES = {
    "ابيه",
    "ابي",
    "ابو",
    "اباه",
    "اباها",
    "ابيها",
    "امه",
    "امها",
    "ام",
    "اخوه",
    "اخوها",
    "اخيه",
    "اخيها",
    "اخاها",
    "زوجها",
    "زوجته",
    "زوجة",
    "صاحبته",
    "مولاها",
    "قومه",
    "قومها",
    "اهله",
    "اهلها",
    "بعضا",
    "بعضهم",
    "اولئك",
    "هولاء",
    "هنا",
    "هناك",
    "حينئذ",
    "يومئذ",
    "عنده",
    "عندها",
    "لديه",
    "لديها",
    "معه",
    "معها",
    "كلهم",
    "كلها",
    "اجمعون",
    "اجمعين",
    "غيره",
    "غيرها",
    "مثله",
    "مثلها",
    "قبله",
    "بعده",
    "قبلها",
    "بعدها",
    "جده",
    "جدها",
    "جدهما",
    "عمه",
    "عمها",
    "خاله",
    "خالها",
    "مولاه",
    "مولاها",
    "صاحبه",
    "صاحبها",
    "غيره",
    "غيرهم",
    "غيرهما",
    "النبي",
    "رسول الله",
    "نبي الله",
    "الله",
    "ربه",
    "ربها",
    "رجل",
    "امراه",
    "شيخ",
    "غلام",
    "بعضهم",
    "بعض",
    "فلان",
    "فلانه",
    "من",
    "ما",
    "انه",
    "انها",
    "انهم",
    "هو",
    "هي",
    "هم",
    "انا",
    "نحن",
    "انت",
    "قال",
    "قالت",
    "حدثنا",
    "حدثني",
    "اخبرنا",
    "اخبرني",
    "عن",
    "ان",
    "اما",
    "هذا",
    "هذه",
    "ذلك",
    "تلك",
    "الذي",
    "التي",
    "الذين",
    "احد",
    "احدهم",
    "قوم",
    "اهل",
    "اصحاب",
    "اصحابه",
    "اهله",
    "ابن",
    "ابنه",
    "اخوه",
    "اخيه",
    "اختها",
    "ابنتها",
    "بنته",
    "عم",
    "خال",
    "اخي",
    "اخت",
    "فترة",
    "الوحي",
    "حديث",
    "حديثه",
    "شيء",
    "المسجد",
    "الناس",
    "مسلم",
    "اسلام",
    "قران",
    "القران",
    "تفسير",
    "باب",
    "كتاب",
    "سورة",
    "سوره",
    "اية",
    "ايه",
    "ذاك",
    "اول",
    "أول",
    "امراه",
    "امرأة",
    "رجل",
    "رجلا",
}
REJECT_TOKENS = {
    "قال",
    "قالت",
    "يقول",
    "تقول",
    "سمعت",
    "سمع",
    "عن",
    "ان",
    "انه",
    "انها",
    "حدثنا",
    "حدثني",
    "اخبرنا",
    "اخبرني",
    "صلى",
    "رضي",
    "عليه",
    "عليها",
    "النبي",
    "رسول",
    "الوحي",
    "فترة",
    "حديث",
    "حديثه",
    "شيء",
    "في",
    "من",
    "على",
    "الى",
    "إلى",
    "هذا",
    "هذه",
    "ذلك",
    "تلك",
    "أو",
    "او",
    "ثم",
    "لكن",
    "حتى",
    "ذاك",
    "أول",
    "اول",
    "امرأة",
    "امراه",
    "رجلا",
}
SINGLE_TOKEN_STOP = {
    "قال",
    "قالت",
    "قلت",
    "كنت",
    "كان",
    "كانت",
    "جاء",
    "ذهب",
    "رايت",
    "رايته",
    "سمعت",
    "سمع",
    "دخل",
    "خرج",
    "قام",
    "قمت",
    "صلى",
    "صليت",
    "صام",
    "حج",
    "اعتمر",
    "نهى",
    "امر",
    "سئل",
    "سالت",
    "سال",
    "اجاب",
    "قرا",
    "قرات",
    "تلا",
    "قالوا",
    "قلنا",
    "فعل",
    "فعلت",
    "مر",
    "راي",
    "راى",
    "اتى",
    "اتاه",
    "اتت",
    "جاءه",
    "جاءت",
    "كانوا",
    "كانا",
    "هو",
    "هي",
    "هم",
    "هذا",
    "هذه",
    "ذلك",
    "تلك",
}

# Seed narrators safe to reuse for exact Arabic form matches. Ambiguous forms
# (for example bare "عبد الله") are deliberately excluded.
SAFE_SEED_FORM_TO_ID = {
    "ابن عمر": "n:ibn_umar",
    "أبي هريرة": "n:abu_huraira",
    "أبو هريرة": "n:abu_huraira",
    "عائشة": "n:aisha",
    "أنس": "n:anas",
    "شعبة": "n:shuba",
    "علقمة": "n:alqama",
    "ابن شهاب": "n:zuhri",
    "الليث": "n:layth",
    "أبي سعيد بن المعلى": "n:abu_said_mualla",
    "زيد بن أرقم": "n:zayd_arqam",
    "عكرمة بن خالد": "n:ikrima_khalid",
    "حنظلة بن أبي سفيان": "n:hanzala",
    "عبيد الله بن موسى": "n:ubaydullah_musa",
    "عمر بن الخطاب": "n:umar",
    "البراء بن عازب": "n:bara_azib",
    "هشيم": "n:hushaym",
    "مسروق": "n:masruq",
    "مسدد": "n:musaddad",
    "قتيبة": "n:qutayba",
}


class IngestError(Exception):
    pass


def clean_common(text: str) -> str:
    if not text:
        return ""
    s = str(text)
    s = s.replace("\u00a0", " ").replace("\u2007", " ").replace("\u202f", " ")
    s = re.sub(r"[\u200b-\u200f\u202a-\u202e\u2066-\u2069\ufeff\u00ad]", "", s)
    s = re.sub(r"\s+", " ", s)
    return s.strip()


def strip_ar_marks(text: str) -> str:
    return AR_MARKS.sub("", text or "")


def normalize_ar_for_id(text: str) -> str:
    s = strip_ar_marks(text)
    s = re.sub(r"[أإآٲٱ]", "ا", s)
    s = re.sub(r"[ىئ]", "ي", s)
    s = s.replace("ؤ", "و").replace("ة", "ه").replace("ء", "")
    s = re.sub(r"[^\u0621-\u064A\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def normalize_ar_for_match(text: str) -> str:
    # Uthmani dagger alef (U+0670) is a vowel letter, not a removable mark.
    s = strip_ar_marks((text or "").replace("\u0670", "ا"))
    s = re.sub(r"[أإآٲٱ]", "ا", s)
    s = s.replace("ى", "ي").replace("ة", "ه")
    s = s.replace("ؤ", "و").replace("ئ", "ي").replace("ء", " ")
    # Keep only Arabic letters and spaces; drops punctuation and Latin noise.
    s = re.sub(r"[^\u0621-\u064A\s]", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def normalize_latin(text: str) -> str:
    s = (text or "").lower().translate(LATIN_FOLD)
    s = re.sub(r"[^a-z0-9]+", " ", s)
    return re.sub(r"\s+", " ", s).strip()


def load_json(path: Path):
    with path.open("r", encoding="utf-8") as f:
        return json.load(f)


def ensure_editions(manifest: dict, force_download: bool, offline: bool) -> dict[str, list[dict]]:
    editions: dict[str, list[dict]] = {}
    RAW_DIR.mkdir(parents=True, exist_ok=True)
    for name, cfg in manifest["editions"].items():
        edition_id = cfg["id"]
        cache_path = RAW_DIR / f"{edition_id}.json"
        if force_download or not cache_path.exists():
            if offline:
                raise IngestError(f"missing cached edition {cache_path} (offline mode)")
            url = cfg["url"]
            print(f"Downloading {name} edition: {url}")
            req = urllib.request.Request(url, headers={"User-Agent": "quranmap-ingest/1.0"})
            with urllib.request.urlopen(req, timeout=180) as resp:
                data = resp.read()
            cache_path.write_bytes(data)
        with cache_path.open("r", encoding="utf-8") as f:
            payload = json.load(f)
        rows = payload.get("hadiths")
        if not isinstance(rows, list):
            raise IngestError(f"{cache_path} does not contain a hadiths array")
        editions[name] = rows
    return editions


BISMILLAH_NORM = normalize_ar_for_match("بِسْمِ ٱللَّهِ ٱلرَّحْمَٰنِ ٱلرَّحِيمِ")


class VerseMatcher:
    def __init__(self, verses: dict[str, dict], graph: dict):
        self.verses = verses
        self.ayah_counts: dict[int, int] = defaultdict(int)
        self.normalized: dict[str, str] = {}
        for key, entry in verses.items():
            s, n = key.split(":")
            s_int, n_int = int(s), int(n)
            if n_int > self.ayah_counts[s_int]:
                self.ayah_counts[s_int] = n_int
            norm = normalize_ar_for_match(entry.get("ar", ""))
            if s_int != 1 and n_int == 1 and norm.startswith(BISMILLAH_NORM + " "):
                norm = norm[len(BISMILLAH_NORM) :].strip()
            self.normalized[key] = norm

        # Unique 6-word shingles across all verses (conservative textual match).
        self.shingle_to_verse: dict[tuple[str, ...], str] = {}
        ambiguous: set[tuple[str, ...]] = set()
        for key, norm in self.normalized.items():
            tokens = norm.split()
            if len(tokens) < 6:
                continue
            seen_in_verse: set[tuple[str, ...]] = set()
            for i in range(len(tokens) - 5):
                shingle = tuple(tokens[i : i + 6])
                if shingle in seen_in_verse:
                    continue
                seen_in_verse.add(shingle)
                if shingle in self.shingle_to_verse:
                    if self.shingle_to_verse[shingle] != key:
                        ambiguous.add(shingle)
                else:
                    self.shingle_to_verse[shingle] = key
        for shingle in ambiguous:
            self.shingle_to_verse.pop(shingle, None)

        # Surah aliases
        aliases: dict[str, str] = {}

        def add_alias(alias: str, surah: int) -> None:
            norm = normalize_latin(alias)
            if len(norm) >= 3:
                aliases.setdefault(norm, str(surah))

        for surah in graph["surahs"]:
            num = int(surah["number"])
            for field in ("nameTr", "nameEn"):
                raw = str(surah.get(field, ""))
                add_alias(raw, num)
                norm = normalize_latin(raw)
                tokens = norm.split()
                if len(tokens) > 1 and tokens[0] in {"al", "ar", "as", "at", "an", "ash", "ad", "az", "ath", "el"}:
                    stripped = " ".join(tokens[1:])
                    add_alias(stripped, num)
                    if stripped.endswith("h"):
                        add_alias(stripped[:-1], num)
                    if " " in stripped:
                        add_alias(stripped.replace(" ", ""), num)

        extra_aliases = {
            "ai i imran": 3,
            "ai i imram": 3,
            "al i imran": 3,
            "ali imran": 3,
            "enfai": 8,
            "en nisa": 4,
            "el ma ide": 5,
            "ma ide": 5,
            "mumtehine": 60,
            "mumtehime": 60,
            "muddessir": 74,
            "muzzemmil": 73,
            "mulk": 67,
            "zumer": 39,
            "mu min": 40,
            "mumin": 40,
            "gafir": 40,
            "sura": 42,
            "suara": 26,
            "ankebut": 29,
            "ankebun": 29,
            "lokman": 31,
            "lukman": 31,
        }
        for alias, num in extra_aliases.items():
            add_alias(alias, num)
        self.surah_aliases = aliases
        # Longest first so "ali imran" wins before "imran"/shorter overlaps.
        self.alias_names = sorted(aliases, key=lambda a: (-len(a), a))
        alias_pattern = "|".join(
            r"\s+".join(re.escape(tok) for tok in alias.split()) for alias in self.alias_names
        )
        self.alias_re = re.compile(
            r"(?<![a-z])(" + alias_pattern + r")(?![a-z])"
            r"(?:\s+(?:suresi(?:nin|nde|ne)?|surah|surat|surati|ayeti(?:ni)?|ayet(?:i)?|verse))?"
            r"\s*(?:[,;:.\-]\s*)?"
            r"(?:(\d{1,3})\s*/\s*(\d{1,3})|(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?)(?!\d)",
            re.IGNORECASE,
        )
        self.numeric_ref_re = re.compile(
            r"[\(\[（]\s*(?:verse|ayat|ayet|surah|surat|quran|kur an)?\s*"
            r"(\d{1,3})\s*[.:]\s*(\d{1,3})"
            r"(?:\s*[-–—]\s*(\d{1,3}))?"
            r"\s*(?:[^\)\]\d]{0,14})?[\)\]]",
            re.IGNORECASE,
        )
        self.colon_ref_re = re.compile(r"(?<![\d:])(\d{1,3}):(\d{1,3})(?![\d:])")

    def valid_ayah(self, surah: int, ayah: int) -> bool:
        return 1 <= surah <= 114 and 1 <= ayah <= self.ayah_counts.get(surah, 0)

    def add_with_range(self, out: dict[str, str], surah: int, a: int, b: int | None, basis: str) -> None:
        if b is None or b < a:
            end = a
        else:
            end = min(b, a + MAX_RANGE_EXPANSION - 1)
        for ayah in range(a, end + 1):
            if self.valid_ayah(surah, ayah):
                key = f"{surah}:{ayah}"
                if basis == "cross_verified" or key not in out:
                    out[key] = basis

    def extract_explicit(self, text: str, *, is_turkish: bool = False) -> dict[str, str]:
        found: dict[str, str] = {}
        if not text:
            return found
        if is_turkish:
            norm = normalize_latin(text)
            for m in self.alias_re.finditer(norm):
                alias = m.group(1)
                surah = int(self.surah_aliases.get(alias, "0") or 0)
                if not surah:
                    continue
                if m.group(2) and m.group(3):
                    first = int(m.group(2))
                    second = int(m.group(3))
                    if first == surah:
                        self.add_with_range(found, surah, second, None, "cross_verified")
                    else:
                        continue
                else:
                    a = int(m.group(4))
                    b = int(m.group(5)) if m.group(5) else None
                    self.add_with_range(found, surah, a, b, "cross_verified")
        for m in self.numeric_ref_re.finditer(text):
            surah = int(m.group(1))
            a = int(m.group(2))
            b = int(m.group(3)) if m.group(3) else None
            self.add_with_range(found, surah, a, b, "cross_verified")
        for m in self.colon_ref_re.finditer(text):
            surah = int(m.group(1))
            a = int(m.group(2))
            self.add_with_range(found, surah, a, None, "cross_verified")
        # ASCII-formatted references in the English edition, e.g. "[8:24]".
        for m in re.finditer(r"[\(\[]\s*(\d{1,3})\s*:\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?\s*[\)\]]", text):
            surah = int(m.group(1))
            a = int(m.group(2))
            b = int(m.group(3)) if m.group(3) else None
            self.add_with_range(found, surah, a, b, "cross_verified")
        return found

    def match_quote(self, quote: str) -> list[str]:
        norm = normalize_ar_for_match(quote)
        if not norm:
            return []
        if len(norm.replace(" ", "")) < 12:
            return []

        exact: list[str] = []
        contained: list[str] = []
        for key, verse_norm in self.normalized.items():
            if not verse_norm:
                continue
            if norm == verse_norm:
                exact.append(key)
            elif len(norm) >= 18 and norm in verse_norm:
                contained.append(key)
            elif len(verse_norm) >= 18 and verse_norm in norm:
                contained.append(key)
        if exact:
            return exact
        if len(contained) == 1:
            return contained
        return []

    def extract_heuristic(self, arabic_text: str, chapter_heading: str = "") -> dict[str, str]:
        found: dict[str, str] = {}
        sources = [arabic_text or ""]
        if chapter_heading:
            sources.append(chapter_heading)
        for text in sources:
            if not text:
                continue
            # Explicit Arabic quotation braces.
            quotes: list[str] = []
            for m in re.finditer(r"\{([^{}]+)\}", text):
                quotes.append(m.group(1))
            for m in re.finditer(r"﴿([^﴿﴾]+)﴾", text):
                quotes.append(m.group(1))
            for quote in quotes:
                for part in re.split(r"\s*\*\s*", quote):
                    for key in self.match_quote(part):
                        found[key] = "machine_linked"
            # Conservative normalized-Arabic n-gram matching (6-word unique shingle).
            norm_tokens = normalize_ar_for_match(text).split()
            if len(norm_tokens) >= 6:
                for i in range(len(norm_tokens) - 5):
                    shingle = tuple(norm_tokens[i : i + 6])
                    key = self.shingle_to_verse.get(shingle)
                    if key:
                        found.setdefault(key, "machine_linked")
        return found


def load_chapters() -> dict:
    """Load pinned Book 65 chapter (bab) headings used by the Phase 18 audit."""
    if not CHAPTERS_PATH.exists():
        raise IngestError(f"missing chapter heading dataset: {CHAPTERS_PATH}")
    data = load_json(CHAPTERS_PATH)
    headings = data.get("headings")
    if not isinstance(headings, dict):
        raise IngestError("chapters.json must contain a headings object")
    return data


def extract_heading_refs_en(text: str, matcher: VerseMatcher) -> set[str]:
    """
    Extract explicit surah:ayah references from an English chapter heading/text.

    Handles "(V.2:31)", "(V. 2:31)", "V.93:1-3", "(V.54:1,2)" and "(63:7)" forms.
    """
    refs: set[str] = set()
    if not text:
        return refs
    pattern = re.compile(
        r"(?<![\d:])(?:V\s*\.?\s*)?(\d{1,3})\s*[:.]\s*(\d{1,3})"
    )
    for m in pattern.finditer(text):
        surah = int(m.group(1))
        ayah = int(m.group(2))
        if not (1 <= surah <= 114):
            continue
        targets = [ayah]
        last_ayah = ayah
        pos = m.end()
        while pos < len(text):
            piece = re.match(
                r"\s*([-–,])\s*(\d{1,3})(?!\s*[:.])", text[pos : pos + 32]
            )
            if not piece:
                break
            sep = piece.group(1)
            num = int(piece.group(2))
            if sep == ",":
                targets.append(num)
                last_ayah = num
            else:
                if num >= last_ayah and num - last_ayah <= MAX_RANGE_EXPANSION:
                    targets.extend(range(last_ayah + 1, num + 1))
                    last_ayah = num
            pos += piece.end()
        for target_ayah in targets:
            if matcher.valid_ayah(surah, target_ayah):
                refs.add(f"{surah}:{target_ayah}")
    return refs


def extract_heading_quotes_ar(
    ar_text: str, matcher: VerseMatcher, base_nodes: dict[str, dict]
) -> set[str]:
    """Resolve Arabic Qur'anic quotations in a chapter (bab) heading to verse keys."""
    refs: set[str] = set()
    if not ar_text:
        return refs
    for m in re.finditer(r"\{([^{}]+)\}", ar_text):
        for part in re.split(r"\s*\*\s*", m.group(1)):
            for key in matcher.match_quote(part):
                if f"a:{key}" in base_nodes:
                    refs.add(key)
    return refs


def resolve_heading_context(
    ar_text: str,
    en_text: str,
    matcher: VerseMatcher,
    base_nodes: dict[str, dict],
) -> dict:
    """
    Resolve a chapter heading to an unambiguous verse context.

    Rules:
    - Explicit English surah:ayah references are authoritative.
    - Arabic quotation matches are corroborating evidence.
    - If both are present, use their intersection; an empty intersection is
      reported as a conflict and yields no automatic recovery context.
    - If only one source resolves, use it (only when non-empty).
    """
    en_refs = extract_heading_refs_en(en_text, matcher)
    ar_quotes = extract_heading_quotes_ar(ar_text, matcher, base_nodes)
    if en_refs and ar_quotes:
        inter = en_refs & ar_quotes
        if inter:
            targets = inter
            mode = "intersection"
        else:
            targets = set()
            mode = "conflict"
    elif en_refs:
        targets = en_refs
        mode = "en_only"
    elif ar_quotes:
        targets = ar_quotes
        mode = "ar_only"
    else:
        targets = set()
        mode = "none"
    return {
        "enRefs": sorted(en_refs),
        "arQuotes": sorted(ar_quotes),
        "targets": sorted(targets),
        "mode": mode,
    }


def _corrob_tokens_en(text: str) -> set[str]:
    return {t for t in re.findall(r"[a-z]+", (text or "").lower()) if len(t) >= 2} - EN_CORROB_STOP


def _corrob_tokens_tr(text: str) -> set[str]:
    s = (text or "").lower().replace("\u0307", "")
    s = s.translate(LATIN_FOLD)
    return {t for t in re.findall(r"[a-z]+", s) if len(t) >= 2} - TR_CORROB_STOP


def translation_corroboration(
    hadith: dict,
    target_key: str,
    verses: dict[str, dict],
) -> dict:
    """Measure whether TR/EN translations contain meaningful words from the target verse."""
    verse = verses.get(target_key, {})
    ven = _corrob_tokens_en(verse.get("en", ""))
    vtr = _corrob_tokens_tr(verse.get("tr", ""))
    hen = _corrob_tokens_en(hadith.get("englishText", ""))
    htr = _corrob_tokens_tr(hadith.get("turkishText", ""))
    ov_en = sorted(ven & hen)
    ov_tr = sorted(vtr & htr)
    return {
        "corroborated": bool(ov_en or ov_tr),
        "enOverlap": ov_en,
        "trOverlap": ov_tr,
        "enScore": len(ov_en),
        "trScore": len(ov_tr),
    }


def machine_link_match_info(
    arabic_text: str,
    chapter_heading: str,
    target_key: str,
    matcher: VerseMatcher,
) -> list[dict]:
    """
    Reproduce the heuristic Arabic match and return the exact spans for a target.

    This mirrors VerseMatcher.extract_heuristic (brace quotations + unique
    6-word shingles) so the audit and refinement pass can measure match length
    and duplicate-rule provenance deterministically.
    """
    matches: dict[tuple[str, str, str], dict] = {}
    verse_norm = matcher.normalized.get(target_key, "")
    sources = [("arabic", arabic_text or "")]
    if chapter_heading:
        sources.append(("chapterHeading", chapter_heading))
    for source_name, text in sources:
        if not text:
            continue
        quotes: list[str] = []
        for m in re.finditer(r"\{([^{}]+)\}", text):
            quotes.append(m.group(1))
        for m in re.finditer(r"﴿([^﴿﴾]+)﴾", text):
            quotes.append(m.group(1))
        for quote in quotes:
            for part in re.split(r"\s*\*\s*", quote):
                if target_key not in matcher.match_quote(part):
                    continue
                qnorm = normalize_ar_for_match(part)
                qtokens = qnorm.split()
                vtokens = verse_norm.split()
                if qnorm == verse_norm:
                    kind = "quote_exact"
                    span = qtokens
                elif qnorm and qnorm in verse_norm:
                    kind = "quote_in_verse"
                    span = qtokens
                elif verse_norm and verse_norm in qnorm:
                    kind = "verse_in_quote"
                    span = vtokens
                else:
                    kind = "quote_match"
                    span = qtokens
                key = ("quote", kind, " ".join(span))
                matches.setdefault(key, {
                    "source": "quote",
                    "matchKind": kind,
                    "span": list(span),
                    "spanText": " ".join(span),
                    "tokenCount": len(span),
                    "textSource": source_name,
                })
        norm_tokens = normalize_ar_for_match(text).split()
        if len(norm_tokens) >= SHINGLE_SIZE:
            for i in range(len(norm_tokens) - SHINGLE_SIZE + 1):
                shingle = tuple(norm_tokens[i : i + SHINGLE_SIZE])
                if matcher.shingle_to_verse.get(shingle) != target_key:
                    continue
                key = ("shingle", "shingle6", " ".join(shingle))
                matches.setdefault(key, {
                    "source": "shingle",
                    "matchKind": "shingle6",
                    "span": list(shingle),
                    "spanText": " ".join(shingle),
                    "tokenCount": SHINGLE_SIZE,
                    "textSource": source_name,
                })
    return sorted(matches.values(), key=lambda m: (m["source"], m["tokenCount"], m["spanText"]))


def _link_sort_key(link: dict) -> tuple[int, int]:
    target = str(link.get("target", ""))
    parts = target.split(":")
    if target.startswith("a:") and len(parts) == 3:
        try:
            return (int(parts[1]), int(parts[2]))
        except ValueError:
            pass
    return (999, 999)


LINK_STATUS_RANK = {
    "curated": 3,
    "cross_verified": 2,
    "machine_linked": 1,
}


def canonicalize_ayah_links(links: list[dict]) -> list[dict]:
    """
    Collapse identical (hadithId, ayahId, kind) edges to one canonical edge.

    The hadith id is fixed for a call, so (target, kind) identifies an edge.
    When duplicates disagree on verificationStatus, the highest-ranked status
    wins (curated > cross_verified > machine_linked).
    """
    canonical: dict[tuple[str, str], dict] = {}
    for link in links:
        target = str(link.get("target", ""))
        kind = str(link.get("kind", ""))
        key = (target, kind)
        existing = canonical.get(key)
        if existing is None:
            canonical[key] = dict(link)
            continue
        new_rank = LINK_STATUS_RANK.get(str(link.get("verificationStatus", "")), 0)
        old_rank = LINK_STATUS_RANK.get(str(existing.get("verificationStatus", "")), 0)
        if new_rank > old_rank:
            canonical[key] = dict(link)
    return sorted(canonical.values(), key=lambda l: (_link_sort_key(l), str(l.get("kind", ""))))


def refine_automated_links(
    hadith: dict,
    links: list[dict],
    heading_info: dict | None,
    matcher: VerseMatcher,
    base_nodes: dict[str, dict],
    verses: dict[str, dict],
) -> tuple[list[dict], dict]:
    """
    Phase 18 safe refinement for one automated hadith:

    1. Upgrade existing machine_linked links confirmed by an explicit
       surah:ayah reference in the TR/EN text or chapter heading.
    2. Prune short/generic Arabic quote matches (< SAFE_MIN_QUOTE_TOKENS) that
       lack TR/EN translation corroboration.
    3. For Book 65 (Tafsir), recover missed links solely from an unambiguous
       chapter-heading (bab) verse context, always as cross_verified.

    Phase 21 cleanup for Book 65 chapter-context conflicts:
    4. Collapse identical (hadithId, ayahId, kind) edges to a single canonical
       edge, keeping the highest verificationStatus (cross_verified wins).
    5. Resolve remaining machine_linked bab-context conflicts: prune short
       (< SAFE_MIN_QUOTE_TOKENS) weak quotation mismatches, keep valid
       cross-surah citations with a cross_surah_citation provenance note, and
       keep valid same-surah context citations with a same_surah_context note.

    Curated seed records never pass through this function.
    """
    deduplicated_before = len(links)
    result = canonicalize_ayah_links([dict(link) for link in links])
    deduplicated = deduplicated_before - len(result)
    upgrades: list[dict] = []
    pruned: list[dict] = []
    recovered: list[dict] = []
    cross_surah_citations: list[dict] = []
    same_surah_contexts: list[dict] = []
    conflict_pruned: list[dict] = []

    arabic = str(hadith.get("arabicText", ""))
    turkish = str(hadith.get("turkishText", ""))
    english = str(hadith.get("englishText", ""))
    chapter_heading = str(hadith.get("chapterHeading", ""))

    # Explicit TR/EN text citations (and existing embedded chapter headings).
    confirm_sources: dict[str, set[str]] = defaultdict(set)
    for key in matcher.extract_explicit(english):
        confirm_sources[key].add("en_text")
    for key in extract_heading_refs_en(english, matcher):
        confirm_sources[key].add("en_text")
    for key in matcher.extract_explicit(turkish, is_turkish=True):
        confirm_sources[key].add("tr_text")
    for key in extract_heading_refs_en(turkish, matcher):
        confirm_sources[key].add("tr_text")
    if chapter_heading:
        for key in matcher.extract_explicit(chapter_heading):
            confirm_sources[key].add("chapter_heading")
        for key in matcher.extract_explicit(chapter_heading, is_turkish=True):
            confirm_sources[key].add("chapter_heading")
        for key in extract_heading_refs_en(chapter_heading, matcher):
            confirm_sources[key].add("chapter_heading")

    heading_ctx = None
    if heading_info and int(hadith.get("bookNo", 0)) == 65:
        heading_ctx = resolve_heading_context(
            str(heading_info.get("ar", "")),
            str(heading_info.get("en", "")),
            matcher,
            base_nodes,
        )
        for key in heading_ctx["enRefs"]:
            confirm_sources[key].add("en_chapter_heading")

    # ── 1. Upgrade verified machine links ──────────────────────────────────
    for link in result:
        if link.get("verificationStatus") != "machine_linked":
            continue
        target = str(link.get("target", ""))
        if not target.startswith("a:"):
            continue
        key = target[2:]
        sources = sorted(confirm_sources.get(key, ()))
        if not sources:
            continue
        link["verificationStatus"] = "cross_verified"
        if "en_chapter_heading" in sources:
            note_tr = (
                f"Otomatik Arapça eşleşme, İngilizce bâb (chapter) başlığındaki açık "
                f"Kur'an atfıyla ({key}) doğrulandığı için çapraz doğrulandı."
            )
            note_en = (
                f"Automated Arabic match promoted to cross-verified because the English "
                f"chapter (bab) heading explicitly cites {key}."
            )
        else:
            src_tr = "Türkçe/İngilizce kaynak metnindeki"
            src_en = "the Turkish/English source text's"
            note_tr = (
                f"Otomatik Arapça eşleşme, {src_tr} açık Kur'an atfıyla ({key}) "
                f"doğrulandığı için çapraz doğrulandı."
            )
            note_en = (
                f"Automated Arabic match promoted to cross-verified because {src_en} "
                f"explicit citation names {key}."
            )
        link["noteTr"] = note_tr
        link["noteEn"] = note_en
        upgrades.append({"target": target, "sources": sources})

    # ── 2. Prune short / generic false positives ───────────────────────────
    kept: list[dict] = []
    for link in result:
        if link.get("verificationStatus") != "machine_linked":
            kept.append(link)
            continue
        target = str(link.get("target", ""))
        if not target.startswith("a:"):
            kept.append(link)
            continue
        key = target[2:]
        details = machine_link_match_info(arabic, chapter_heading, key, matcher)
        min_tokens = min((d["tokenCount"] for d in details), default=0)
        corroboration = translation_corroboration(hadith, key, verses)
        short_and_uncorroborated = (
            min_tokens < SAFE_MIN_QUOTE_TOKENS
            and not corroboration["corroborated"]
        )
        if short_and_uncorroborated:
            pruned.append({
                "target": target,
                "reason": "short_generic_uncorroborated_quote",
                "matchedTokens": min_tokens,
                "matches": details,
                "corroboration": corroboration,
            })
            continue
        kept.append(link)
    result = kept

    # ── 3. Recover missed Book 65 links from chapter-heading context ───────
    if int(hadith.get("bookNo", 0)) == 65 and not result and heading_ctx:
        targets = heading_ctx["targets"]
        if targets and len(targets) <= 3:
            existing = {str(l.get("target", "")) for l in result}
            for key in sorted(targets, key=lambda k: (int(k.split(":")[0]), int(k.split(":")[1]))):
                target = f"a:{key}"
                if target in existing or target not in base_nodes:
                    continue
                if base_nodes[target].get("type") != "ayah":
                    continue
                using_ar_only = heading_ctx["mode"] == "ar_only"
                context_tr = (
                    "Arapça bâb başlığındaki Kur'an iktibasından"
                    if using_ar_only
                    else "bâb (chapter) başlığındaki açık Kur'an atfından"
                )
                context_en = (
                    "the Qur'anic quotation in the Arabic chapter (bab) heading"
                    if using_ar_only
                    else "the explicit Qur'an citation in the chapter (bab) heading"
                )
                result.append({
                    "target": target,
                    "kind": "explains",
                    "noteTr": (
                        f"Kitâbü't-Tefsîr {context_tr} ({key}) geri kazanılan çapraz "
                        f"doğrulanmış bağlantı; bâb bağlamı belirsiz olmadığı için eklendi."
                    ),
                    "noteEn": (
                        f"Cross-verified link recovered from {context_en} ({key}) for "
                        f"Kitab al-Tafsir; added only because the bab context is unambiguous."
                    ),
                    "verificationStatus": "cross_verified",
                    "recoveredFrom": "book65_chapter_heading",
                })
                existing.add(target)
                recovered.append({"target": target, "context": heading_ctx})
            result.sort(key=_link_sort_key)

    # ── 4. Resolve remaining Book 65 chapter-context conflicts ─────────────
    if heading_ctx and heading_ctx["targets"] and int(hadith.get("bookNo", 0)) == 65:
        ctx_targets = set(heading_ctx["targets"])
        ctx_surahs = {int(key.split(":")[0]) for key in ctx_targets}
        resolved: list[dict] = []
        for link in result:
            target = str(link.get("target", ""))
            if link.get("verificationStatus") != "machine_linked" or not target.startswith("a:"):
                resolved.append(link)
                continue
            key = target[2:]
            if key in ctx_targets:
                resolved.append(link)
                continue
            details = machine_link_match_info(arabic, chapter_heading, key, matcher)
            min_tokens = min((d["tokenCount"] for d in details), default=0)
            if not details or min_tokens < SAFE_MIN_QUOTE_TOKENS:
                conflict_pruned.append({
                    "target": target,
                    "reason": "short_weak_chapter_context_conflict",
                    "matchedTokens": min_tokens,
                    "matches": details,
                })
                continue
            target_surah = int(key.split(":")[0])
            if target_surah not in ctx_surahs:
                link["provenance"] = "cross_surah_citation"
                link["noteTr"] = (
                    f"Kur'anlar arası atıf kaynağı (cross_surah_citation): otomatik Arapça "
                    f"eşleşme, bâb bağlamındaki sureden farklı bir sureden {key} ayetini "
                    f"doğrudan iktibas ettiği için kasıtlı çapraz sure atfı olarak korundu."
                )
                link["noteEn"] = (
                    f"Cross-surah citation provenance (cross_surah_citation): automated "
                    f"Arabic match legitimately quotes {key} from another surah while inside "
                    f"this chapter (bab) context; retained as an intentional cross-surah citation."
                )
                cross_surah_citations.append({"target": target, "targetSurah": target_surah})
            else:
                link["provenance"] = "same_surah_context"
                link["noteTr"] = (
                    f"Aynı sure bağlamı kaynağı (same_surah_context): otomatik Arapça eşleşme, "
                    f"bâb bağlamıyla aynı sureden {key} ayetini iktibas ediyor; bâb başlığı "
                    f"ayetiyle çelişki değil, geçerli sure içi bağlam olarak korundu."
                )
                link["noteEn"] = (
                    f"Same-surah context provenance (same_surah_context): automated Arabic "
                    f"match quotes {key} from the same surah as the chapter (bab) context; "
                    f"retained as valid within-surah context rather than a conflict."
                )
                same_surah_contexts.append({"target": target, "targetSurah": target_surah})
            resolved.append(link)
        result = resolved

    # ── 5. Final canonical edge pass (Phase 21 dedupe) ─────────────────────
    deduplicated += len(result) - len(canonicalize_ayah_links(result))
    result = canonicalize_ayah_links(result)

    return result, {
        "upgrades": upgrades,
        "pruned": pruned,
        "recovered": recovered,
        "deduplicated": deduplicated,
        "crossSurahCitations": cross_surah_citations,
        "sameSurahContexts": same_surah_contexts,
        "conflictPruned": conflict_pruned,
    }


def clean_turkish_text(raw: str) -> tuple[str, str]:
    text = clean_common(raw)
    if not text:
        return "", ""
    # Split an embedded chapter heading (e.g. "باب: ...") from the translation.
    heading = ""
    m = re.search(r"(?:^|\s)(باب\s*:?\s*)", text)
    if m:
        start = m.start(1)
        candidate = text[start:].strip()
        # Only treat as heading if it contains Arabic letters (avoid normal prose).
        if ARABIC_LETTERS.search(candidate):
            heading = re.sub(r"\s+", " ", candidate)
            text = text[:start].strip()
    cut = len(text)
    for pattern in TR_COMMENTARY_MARKERS:
        mm = pattern.search(text)
        if mm:
            cut = min(cut, mm.start())
    text = text[:cut].strip(" \t\r\n\"'“”‘’.,;:،؛")
    text = re.sub(r"\s+", " ", text).strip()
    return text, heading


def clean_english_text(raw: str) -> str:
    text = clean_common(raw)
    return text.strip(' "\t\r\n')


def derive_summary(text: str, fallback: str, limit: int = 120) -> str:
    base = clean_common(text) or clean_common(fallback)
    if not base:
        return ""
    if len(base) <= limit:
        return base
    sliced = base[:limit]
    if " " in sliced:
        sliced = sliced.rsplit(" ", 1)[0]
    return sliced.rstrip(" ,;:-") + "…"


def parse_arabic_names(arabic_text: str) -> list[tuple[str, str]]:
    """
    Extract explicit narrator names from the Arabic isnad prefix.

    Returns a list of (display_name, match_form) in textual order (newest
    transmitter first, as written in the source).
    """
    if not arabic_text:
        return []
    stripped = strip_ar_marks(arabic_text)
    # Restrict to the isnad portion: stop at explicit matn/quote markers.
    # A leading "{حدثنا" (row 4894) is an editorial brace, not a verse quote.
    cut = len(stripped)
    for pat in (r'"', r"“", r"«", r"\{", r"﴿", r"صلى الله عليه وسلم", r"صلي الله عليه وسلم"):
        for m in re.finditer(pat, stripped):
            if pat == r"\{" and m.start() < 2:
                continue
            cut = min(cut, m.start())
            break
    cut = min(cut, 1400)
    prefix = stripped[:cut]

    candidates: list[tuple[int, str]] = []
    boundary = r"(?:^|[\s،,.:؛;{\[\(])"
    marker_patterns = [
        boundary + r"[وف]?(?:حدثنا|حدثناه|حدثني|أخبرنا|أخبرناه|أخبرني|أنبأنا|أنبأني)\s+([^،,:\n]{2,90})",
        boundary + r"[وف]?عن\s+([^،,:\n]{2,90})",
        boundary + r"[وف]?(?:سمعت|سمع)\s+([^،,:\n]{2,90})",
        boundary + r"[وف]?(?:أن|أنه|أنها)\s+([^،,:\n]{2,90})",
    ]
    for pattern in marker_patterns:
        for m in re.finditer(pattern, prefix):
            raw_candidate = m.group(1)
            name_start_in_group = 0
            candidates.append((m.start(1) + name_start_in_group, raw_candidate))
    candidates.sort(key=lambda item: item[0])

    results: list[tuple[str, str]] = []
    seen_keys: set[str] = set()
    for _, raw_candidate in candidates:
        name = raw_candidate.strip(" \t،,.:؛;()[]{}")
        # Remove honorifics (including OCR form "رضى") before cutting delimiters.
        name = HONORIFICS_RE.sub(" ", name)
        # Cut at first delimiter word (standalone word boundary semantics).
        dm = NAME_DELIMITER_RE.search(" " + name)
        if dm:
            name = (" " + name)[: dm.start()]
        # Any remaining punctuation ends the name (e.g. "عائشة . أول").
        name = re.split(r"[^\u0621-\u064A\s]", name)[0]
        name = name.strip(" \t،,.:؛;()[]{}")
        name = re.sub(r"\s+", " ", name)
        if not name:
            continue
        if not ARABIC_LETTERS.search(name):
            continue
        if len(name) < 2 or len(name) > 60:
            continue
        tokens = name.split()
        if len(tokens) > 5:
            continue
        norm_key = normalize_ar_for_id(name)
        if not norm_key or norm_key in REJECT_NAMES:
            continue
        if any(tok in REJECT_TOKENS for tok in tokens):
            continue
        if len(tokens) == 1 and norm_key in SINGLE_TOKEN_STOP:
            continue
        # Reject obvious sentence fragments with a conjunction/verb prefix.
        first_tok = tokens[0]
        if first_tok in {"و", "ف", "ثم", "حتى", "لكن", "او", "أو"}:
            continue
        if len(first_tok) <= 1:
            continue
        # Clean parenthetical notes such as "هو ابن سلام".
        if "هو" in tokens or "ابن" == tokens[0] and len(tokens) == 1:
            continue
        if norm_key in seen_keys:
            continue
        seen_keys.add(norm_key)
        # Preserve an exact substring from the diacritic-stripped source so the
        # build validator can verify ordered isnad occurrence.
        display = name
        # Trim possible remaining honorific-ish suffixes.
        for suffix in (" رضي الله عنه", " رضي الله عنها", " رضي الله عنهما", " رضي الله عنهم"):
            if display.endswith(suffix):
                display = display[: -len(suffix)].strip()
        match_form = display
        if match_form not in prefix:
            # Never fall back to a shortened token: that would fabricate a
            # narrator name. Skip ambiguous candidates instead.
            continue
        results.append((display, match_form))
    return results


def seed_form_map(seed: dict) -> dict[str, str]:
    mapping: dict[str, str] = {}
    for narrator in seed.get("narrators", []):
        for form in narrator.get("isnadMatchForms", []):
            stripped = clean_common(str(form))
            if stripped in SAFE_SEED_FORM_TO_ID and SAFE_SEED_FORM_TO_ID[stripped] == narrator["id"]:
                mapping[stripped] = narrator["id"]
    return mapping


def build_auto_narrator(name_ar: str, match_form: str, seed_ids: set[str]) -> dict:
    norm = normalize_ar_for_id(name_ar)
    digest = hashlib.sha1(norm.encode("utf-8")).hexdigest()[:10]
    nid = f"n:auto_{digest}"
    if nid in seed_ids:
        nid = f"n:auto_{digest}_x"
    return {
        "id": nid,
        "nameTr": name_ar,
        "nameEn": name_ar,
        "nameAr": name_ar,
        "generation": "other",
        "reliability": "Unassessed (automated extraction)",
        "reliabilityTr": "Değerlendirilmedi (otomatik çıkarım)",
        "bioTr": "Kaynak Arapça metindeki açık isnad kalıbından otomatik çıkarılmış râvi adı; tabaka ve güvenilirlik değerlendirmesi yapılmamıştır.",
        "bioEn": "Narrator name extracted automatically from an explicit Arabic isnad formula; generation and reliability were not assessed.",
        "aliases": [name_ar],
        "isnadMatchForms": [match_form],
    }


def make_links(
    hadith_no: int,
    book_no: int,
    explicit: dict[str, str],
    heuristic: dict[str, str],
) -> list[dict]:
    combined: dict[str, str] = {}
    for key, basis in heuristic.items():
        combined[key] = basis
    for key, basis in explicit.items():
        combined[key] = basis
    if not combined:
        return []

    kind = "explains" if book_no == 65 else "confirms"
    ordered = sorted(
        combined.items(),
        key=lambda item: (int(item[0].split(":")[0]), int(item[0].split(":")[1])),
    )
    ordered = ordered[:MAX_LINKS_PER_HADITH]
    links: list[dict] = []
    for key, basis in ordered:
        surah, ayah = key.split(":")
        if basis == "cross_verified":
            note_tr = f"Kaynak metinde açıkça anılan Kur'an atfı ({surah}:{ayah}); otomatik çıkarım."
            note_en = f"Explicit Qur'an citation stated in the source text ({surah}:{ayah}); automated extraction."
        else:
            note_tr = "Arapça metindeki Kur'an iktibasının normalize edilmiş ayet metniyle otomatik eşleşmesi."
            note_en = "Automated match of a Qur'anic quotation in the Arabic text against normalized verse text."
        links.append({
            "target": f"a:{surah}:{ayah}",
            "kind": kind,
            "noteTr": note_tr,
            "noteEn": note_en,
            "verificationStatus": basis,
        })
    return links


def is_muallaq_text(arabic_text: str) -> bool:
    stripped = strip_ar_marks(arabic_text).lstrip(" {")
    return not bool(
        re.match(
            r"(?:و?حدثنا|و?حدثني|و?أخبرنا|و?أخبرني|و?أنبأنا|و?أنبأني|و?اخبرنا|و?اخبرني)",
            stripped,
        )
    )


AR_HONORIFIC_NORM = normalize_ar_for_match("صلى الله عليه وسلم")
AR_HONORIFIC_OCR_NORM = normalize_ar_for_match("صلي الله عليه وسلم")
AR_COMPANION_HONORIFIC_RE = re.compile(
    normalize_ar_for_match("رضي الله عن") + r"(?:ه|ها|هما|هم)"
)
LATIN_LETTER_BOUNDARY_BEFORE = r"(?<![^\W\d_])"
LATIN_LETTER_BOUNDARY_AFTER = r"(?![^\W\d_])"


def _arabic_person_matn(arabic_text: str) -> str:
    """Best-effort matn slice (drops isnad prefix and trailing commentary)."""
    t = normalize_ar_for_match(arabic_text)
    for marker in (AR_HONORIFIC_NORM, AR_HONORIFIC_OCR_NORM):
        idx = t.find(marker)
        if idx >= 0:
            t = t[idx + len(marker):]
            # Use only the first quoted narration block when present so
            # trailing cross-reference chains cannot leak narrator names.
            for opener, closer in (('"', '"'), ("“", "”"), ("«", "»")):
                start = t.find(opener)
                end = t.find(closer, start + 1) if start >= 0 else -1
                if start >= 0 and end > start:
                    return t[start + 1:end]
            return t
    m = AR_COMPANION_HONORIFIC_RE.search(t)
    if m:
        return t[m.end():]
    return t


def _turkish_person_matn(turkish_text: str) -> str:
    """Extract the main Turkish narration body used for conservative matching."""
    colon = turkish_text.find(":")
    if not (0 <= colon < 250):
        return ""
    t = turkish_text[colon + 1:]
    for pattern in (
        r"\[-\d+-\]",
        r"\bel-Hamevi\b",
        r"\bBu rivayette\b",
        r"\bMuhammed b\.",
        r"\bBu Hadis\b",
    ):
        m = re.search(pattern, t)
        if m:
            t = t[: m.start()]
    # Remove editorial parentheticals and bracketed Qur'an/surah citations.
    t = re.sub(r"\((?:[^()]*(?:ravilerden|Buhari'nin|Buhari\))[^()]*)\)", " ", t)
    t = re.sub(r"\[[^\]]{1,80}\]", " ", t)
    return t


def _english_person_matn(english_text: str) -> str:
    """Extract the main English narration after the `Narrated ...:` prefix."""
    if not re.match(r"\s*\(?Narr\w*\b", english_text):
        return ""
    colon = english_text.find(":")
    if not (0 <= colon < 300):
        return ""
    return english_text[colon + 1:]


def _match_latin_name(text: str, forms: list[str]) -> bool:
    for form in forms:
        if not form:
            continue
        pattern = (
            LATIN_LETTER_BOUNDARY_BEFORE
            + re.escape(form)
            + LATIN_LETTER_BOUNDARY_AFTER
        )
        if re.search(pattern, text):
            return True
    return False


def _match_arabic_name(text: str, forms: list[str]) -> bool:
    for form in forms:
        norm = normalize_ar_for_match(form)
        if not norm:
            continue
        pattern = r"(?<![\u0621-\u064A])" + re.escape(norm) + r"(?![\u0621-\u064A])"
        if re.search(pattern, text):
            return True
    return False


def link_book60_person_mentions(
    arabic: str,
    turkish: str,
    english: str,
    person_order: list[str],
    base_nodes: dict[str, dict],
) -> list[dict]:
    """
    Conservative Book 60 -> Quran `person` related_concept links.

    Only explicit prophet-name matches are admitted. Arabic matching is
    restricted to the matn slice and must be corroborated by at least one
    translation (Turkish or English) to avoid isnad narrator and lexical
    ambiguities (e.g. Arabic آدم as the colour 'dark/brown', Turkish 'salih'
    as an adjective, or a narrator named Musa/Yahya).
    """
    ar_text = _arabic_person_matn(arabic)
    tr_text = _turkish_person_matn(turkish)
    en_text = _english_person_matn(english)
    related: list[dict] = []
    lang_tr = {"ar": "Arapça", "tr": "Türkçe", "en": "İngilizce"}
    lang_en = {"ar": "Arabic", "tr": "Turkish", "en": "English"}
    for person_id in person_order:
        forms = PROPHET_PERSON_FORMS.get(person_id)
        if not forms or person_id not in base_nodes:
            continue
        ar_hit = _match_arabic_name(ar_text, forms["ar"])
        tr_hit = _match_latin_name(tr_text, forms["tr"])
        en_hit = _match_latin_name(en_text, forms["en"])
        if not (tr_hit or en_hit):
            continue
        langs = [lang for lang, hit in (("ar", ar_hit), ("tr", tr_hit), ("en", en_hit)) if hit]
        node = base_nodes[person_id]
        name_tr = str(node.get("nameTr", person_id))
        name_en = str(node.get("nameEn", person_id))
        related.append({
            "target": person_id,
            "noteTr": (
                f"Kitap 60 metninde {name_tr} adına açıkça rastlanması nedeniyle "
                f"mevcut Kur'an şahıs düğümüne otomatik ad eşleşmesiyle bağlandı "
                f"({', '.join(lang_tr[x] for x in langs)})."
            ),
            "noteEn": (
                f"Linked to the existing Qur'an person node by a conservative automated "
                f"name match because {name_en} is explicitly named in the Book 60 text "
                f"({', '.join(lang_en[x] for x in langs)})."
            ),
        })
    return related


def _match_latin_normalized(text: str, forms: list[str]) -> bool:
    norm = normalize_latin(text)
    if not norm:
        return False
    for form in forms:
        nf = normalize_latin(form)
        if not nf:
            continue
        pattern = (
            LATIN_LETTER_BOUNDARY_BEFORE
            + re.escape(nf)
            + LATIN_LETTER_BOUNDARY_AFTER
        )
        if re.search(pattern, norm):
            return True
    return False


def _concept_turkish_matn(turkish_text: str) -> str:
    t = _turkish_person_matn(turkish_text)
    return t if t else turkish_text


def _concept_english_matn(english_text: str) -> str:
    t = _english_person_matn(english_text)
    return t if t else english_text


def link_book_concept_mentions(
    book_no: int,
    arabic: str,
    turkish: str,
    english: str,
    concept_order: list[str],
    base_nodes: dict[str, dict],
) -> list[dict]:
    """
    Conservative Book 80 / Book 97 -> Quran `concept` related_concept links.

    Only explicit lexical concept terms are admitted. Arabic matching uses the
    normalized matn slice (isnad prefix excluded); translation matching is
    case/diacritic-folded. A translation match must be corroborated by the
    Arabic matn or by both translations; single-language or Arabic-only hits
    are rejected to keep the links conservative.
    """
    ar_text = _arabic_person_matn(arabic)
    tr_text = _concept_turkish_matn(turkish)
    en_text = _concept_english_matn(english)
    related: list[dict] = []
    lang_tr = {"ar": "Arapça", "tr": "Türkçe", "en": "İngilizce"}
    lang_en = {"ar": "Arabic", "tr": "Turkish", "en": "English"}
    for concept_id in concept_order:
        forms = CONCEPT_FORMS.get(concept_id)
        if not forms or concept_id not in base_nodes:
            continue
        ar_hit = _match_arabic_name(ar_text, forms["ar"])
        tr_hit = _match_latin_normalized(tr_text, forms["tr"])
        en_hit = _match_latin_normalized(en_text, forms["en"])
        if not (tr_hit or en_hit):
            continue
        if not (ar_hit or (tr_hit and en_hit)):
            continue
        langs = [
            lang for lang, hit in (("ar", ar_hit), ("tr", tr_hit), ("en", en_hit)) if hit
        ]
        node = base_nodes[concept_id]
        name_tr = str(node.get("nameTr", concept_id))
        name_en = str(node.get("nameEn", concept_id))
        related.append({
            "target": concept_id,
            "noteTr": (
                f"Kitap {book_no} metninde {name_tr} kavramına açıkça işaret edilmesi "
                f"nedeniyle mevcut Kur'an kavram düğümüne otomatik metin eşleşmesiyle "
                f"bağlandı ({', '.join(lang_tr[x] for x in langs)})."
            ),
            "noteEn": (
                f"Linked to the existing Qur'an concept node by a conservative automated "
                f"text match because {name_en} is explicitly indicated in the Book {book_no} "
                f"text ({', '.join(lang_en[x] for x in langs)})."
            ),
        })
    return related


def ingest(args: argparse.Namespace) -> int:
    manifest = load_json(MANIFEST_PATH)
    commit = manifest["source"]["commit"]
    seed = load_json(ROOT / manifest["seedFile"])
    seed_narrator_ids = {n["id"] for n in seed.get("narrators", [])}
    safe_seed_forms = seed_form_map(seed)

    editions = ensure_editions(manifest, args.force_download, args.offline)
    verses = load_json(VERSES_PATH)
    graph = load_json(BASE_GRAPH_PATH)
    matcher = VerseMatcher(verses, graph)
    chapters = load_chapters()
    book65_headings = chapters.get("headings", {})
    base_nodes = {n["id"]: n for n in graph["nodes"]}
    person_order = [n["id"] for n in graph["nodes"] if n.get("type") == "person"]
    concept_order = [n["id"] for n in graph["nodes"] if n.get("type") == "concept"]

    indexed: dict[str, dict[int, dict]] = {}
    for edition_name, rows in editions.items():
        m: dict[int, dict] = {}
        for row in rows:
            num = row.get("hadithnumber")
            ref = row.get("reference") or {}
            if isinstance(num, bool) or not isinstance(num, int):
                continue
            book_no = ref.get("book")
            if book_no not in BOOK_CONFIG:
                continue
            m[num] = row
        indexed[edition_name] = m

    # Collect the union of integer hadith numbers in the target books.
    all_nums: dict[int, dict] = {}
    for edition_name, m in indexed.items():
        for num, row in m.items():
            ref = row.get("reference") or {}
            book_no = ref.get("book")
            if isinstance(book_no, int):
                all_nums.setdefault(num, {"book": book_no})
                if all_nums[num]["book"] != book_no:
                    raise IngestError(f"book mismatch for hadith {num} in {edition_name}")
    if not all_nums:
        raise IngestError("no hadith rows found for the configured Bukhari books")

    by_book: dict[int, list[int]] = defaultdict(list)
    for num, meta in all_nums.items():
        by_book[int(meta["book"])].append(num)

    stats = {
        "rows": 0,
        "explicit_links": 0,
        "heuristic_links": 0,
        "upgraded_links": 0,
        "pruned_links": 0,
        "recovered_links": 0,
        "deduplicated_links": 0,
        "conflict_pruned_links": 0,
        "cross_surah_citations": 0,
        "same_surah_contexts": 0,
        "links": 0,
        "hadiths_with_links": 0,
        "person_links": 0,
        "concept_links": 0,
        "auto_narrators": 0,
        "parsed_names": 0,
        "unparsed_chains": 0,
        "muallaq": 0,
        "missing_tr": 0,
        "short_en": 0,
        "skipped_empty_arabic": 0,
        "total_chars": 0,
    }
    all_auto_narrators: dict[str, dict] = {}
    all_auto_narrator_forms: dict[str, set[str]] = defaultdict(set)

    OUT_DIR.mkdir(parents=True, exist_ok=True)
    book_results: dict[int, dict] = {}

    # Process the already-published Wave 1–2 books first in their original
    # sorted order, then Wave 3, then Wave 4. Narrator definitions are
    # snapshotted after each earlier wave so later books can never mutate the
    # byte-for-byte output of earlier waves.
    wave12_books = sorted(WAVE1_BOOKS | WAVE2_BOOKS)
    wave3_books = sorted(WAVE3_BOOKS)
    wave4_books = sorted(WAVE4_BOOKS)
    existing_books = wave12_books
    ordered_books = wave12_books + wave3_books + wave4_books
    existing_narrator_snapshot: dict[str, dict] | None = None
    wave3_narrator_snapshot: dict[str, dict] | None = None

    for book_idx, book_no in enumerate(ordered_books):
        cfg = BOOK_CONFIG[book_no]
        nums = sorted(by_book.get(book_no, []))
        book_narrators: dict[str, dict] = {}
        hadiths_out: list[dict] = []
        for num in nums:
            en_row = indexed.get("english", {}).get(num)
            tr_row = indexed.get("turkish", {}).get(num)
            ar_row = indexed.get("arabic", {}).get(num)
            if not (en_row and tr_row and ar_row):
                raise IngestError(f"hadith {num} is missing from one or more pinned editions")
            ref_en = en_row.get("reference") or {}
            ref_ar = ar_row.get("reference") or {}
            in_book_no = ref_en.get("hadith")
            if not isinstance(in_book_no, int):
                raise IngestError(f"hadith {num} has non-integer in-book number {in_book_no!r}")
            if ref_ar.get("book") != book_no or ref_en.get("book") != book_no:
                raise IngestError(f"reference book mismatch for hadith {num}")

            arabic = clean_common(ar_row.get("text", ""))
            raw_english = clean_english_text(en_row.get("text", ""))
            raw_turkish, heading_tr = clean_turkish_text(tr_row.get("text", ""))
            chapter_heading = heading_tr
            # Other editions may carry an Arabic chapter heading in the text.
            if not chapter_heading:
                m_head = re.search(r"(?:^|\s)(باب\s*:?\s*.+)$", arabic)
                if m_head:
                    chapter_heading = m_head.group(1).strip()
            if not arabic:
                # The pinned API has a few placeholder rows with no Arabic
                # source text (e.g. Bukhari 6075/6175 in Book 78). Never
                # fabricate Arabic text or emit an empty-text hadith node.
                stats["skipped_empty_arabic"] += 1
                continue
            if len(raw_turkish) < 40:
                stats["missing_tr"] += 1
            if len(raw_english) < 40:
                stats["short_en"] += 1

            explicit: dict[str, str] = {}
            explicit.update(matcher.extract_explicit(raw_english))
            explicit.update(matcher.extract_explicit(raw_turkish, is_turkish=True))
            explicit.update(matcher.extract_explicit(arabic))
            if chapter_heading:
                explicit.update(matcher.extract_explicit(chapter_heading))
                explicit.update(matcher.extract_explicit(chapter_heading, is_turkish=True))
            heuristic = matcher.extract_heuristic(arabic, chapter_heading)
            links = make_links(num, book_no, explicit, heuristic)
            heading_info = book65_headings.get(str(num)) if book_no == 65 else None
            links, refinement = refine_automated_links(
                {
                    "id": f"h:bukhari:{num}",
                    "bookNo": book_no,
                    "hadithNo": num,
                    "arabicText": arabic,
                    "turkishText": raw_turkish,
                    "englishText": raw_english,
                    "chapterHeading": chapter_heading,
                },
                links,
                heading_info,
                matcher,
                base_nodes,
                verses,
            )
            stats["upgraded_links"] += len(refinement["upgrades"])
            stats["pruned_links"] += len(refinement["pruned"])
            stats["recovered_links"] += len(refinement["recovered"])
            stats["deduplicated_links"] += int(refinement["deduplicated"])
            stats["conflict_pruned_links"] += len(refinement["conflictPruned"])
            stats["cross_surah_citations"] += len(refinement["crossSurahCitations"])
            stats["same_surah_contexts"] += len(refinement["sameSurahContexts"])
            if book_no == 60:
                related = link_book60_person_mentions(
                    arabic, raw_turkish, raw_english, person_order, base_nodes
                )
            elif book_no in (80, 97):
                related = link_book_concept_mentions(
                    book_no, arabic, raw_turkish, raw_english, concept_order, base_nodes
                )
            else:
                related = []

            # Narrators & chain
            parsed = parse_arabic_names(arabic)
            chain_ids: list[str] = []
            chain_forms: list[str] = []
            for display, match_form in parsed:
                seed_id = safe_seed_forms.get(display)
                if seed_id:
                    nid = seed_id
                    if nid not in seed_narrator_ids:
                        seed_id = None
                if not seed_id:
                    norm = normalize_ar_for_id(display)
                    # Reuse an auto narrator if the exact normalized name exists.
                    auto_id = None
                    for existing_id, existing in book_narrators.items():
                        if normalize_ar_for_id(existing["nameAr"]) == norm:
                            auto_id = existing_id
                            break
                    if auto_id is None:
                        auto_id = None
                        # Check previously processed books for the same normalized name.
                        for existing_id, existing in all_auto_narrators.items():
                            if normalize_ar_for_id(existing["nameAr"]) == norm:
                                auto_id = existing_id
                                break
                    if auto_id is None:
                        narrator = build_auto_narrator(display, match_form, seed_narrator_ids)
                        auto_id = narrator["id"]
                        if auto_id in all_auto_narrators:
                            # Hash collision: deterministically salt.
                            alt = f"{auto_id}_{len(all_auto_narrators)}"
                            narrator["id"] = alt
                            auto_id = alt
                        book_narrators[auto_id] = narrator
                        all_auto_narrators[auto_id] = narrator
                    nid = auto_id
                    # Ensure the observed match form is recorded for future checks.
                    existing = all_auto_narrators.get(nid)
                    if existing is not None and match_form not in existing["isnadMatchForms"]:
                        existing["isnadMatchForms"].append(match_form)
                if nid not in chain_ids:
                    chain_ids.append(nid)
                    chain_forms.append(match_form)

            stats["parsed_names"] += len(chain_ids)
            if not chain_ids:
                stats["unparsed_chains"] += 1
                placeholder_id = "n:auto_unparsed"
                if placeholder_id not in all_auto_narrators:
                    placeholder = {
                        "id": placeholder_id,
                        "nameTr": "Belirsiz râvi (otomatik çıkarım)",
                        "nameEn": "Unidentified narrator (automated extraction)",
                        "nameAr": "راوٍ غير محدَّد",
                        "generation": "other",
                        "reliability": "Unassessed (no narrator parsed)",
                        "reliabilityTr": "Değerlendirilmedi (râvi çözümlenemedi)",
                        "bioTr": "Kaynak Arapça metindeki isnad kalıbından güvenilir biçimde râvi adı çıkarılamamıştır; zincir boşluklu kabul edilir.",
                        "bioEn": "No narrator name could be extracted reliably from the Arabic isnad formula; the chain is treated as incomplete.",
                        "aliases": ["Unidentified narrator"],
                        "isnadMatchForms": [],
                        "unparsed": True,
                    }
                    book_narrators[placeholder_id] = placeholder
                    all_auto_narrators[placeholder_id] = placeholder
                chain_ids = [placeholder_id]

            # Textual order is newest -> oldest; chronological chain is the reverse.
            chronological = list(reversed(chain_ids))
            chronological_forms = list(reversed(chain_forms))
            if "n:bukhari" in chronological:
                chronological = [x for x in chronological if x != "n:bukhari"]
            if not chronological:
                # Safety net; parser above should normally provide a name.
                chronological = ["n:auto_unparsed"]
                chronological_forms = [""]
            chain_narrator_ids = chronological + ["n:bukhari"]
            gap_after = chain_narrator_ids[0]
            # Guard against duplicate ids (n:bukhari removed above; duplicates removed).
            chain_narrator_ids = list(dict.fromkeys(chain_narrator_ids))
            if chain_narrator_ids[-1] != "n:bukhari":
                chain_narrator_ids.append("n:bukhari")
            if len(chain_narrator_ids) < 2:
                chain_narrator_ids.insert(0, "n:auto_unparsed")
                gap_after = "n:auto_unparsed"
            if gap_after == "n:bukhari" or gap_after not in chain_narrator_ids:
                gap_after = chain_narrator_ids[-2]

            chain = {
                "id": f"isnad:bukhari:{num}",
                "narratorIds": chain_narrator_ids,
                "complete": False,
                "gapAfterNarratorId": gap_after,
                "noteTr": "Otomatik çıkarım: kaynak Arapça metindeki açık râvi adlarından derlenmiş eksik zincir; boşluk doldurulmamıştır.",
                "noteEn": "Automated extraction from explicit narrator names in the Arabic text; incomplete chain with the gap never filled speculatively.",
                "automated": True,
            }

            authenticity = "muallak" if is_muallaq_text(arabic) else "sahih"
            if authenticity == "muallak":
                stats["muallaq"] += 1

            missing_tr_note = (
                " Türkçe edisyon metni sabitlenmiş API kaydında boştur; metin uydurulmamıştır."
                if len(raw_turkish) < 40
                else ""
            )
            wave = (
                1
                if book_no in WAVE1_BOOKS
                else 2
                if book_no in WAVE2_BOOKS
                else 3
                if book_no in WAVE3_BOOKS
                else 4
            )
            source_edits = [
                f"Automated Wave {wave} ingestion from Fawaz Ahmed Hadith API (The Unlicense), commit "
                + commit[:7]
                + "; Turkish commentary/footnotes trimmed, embedded chapter headings separated, no asbab_nuzul inferred."
                + (" Turkish edition text is absent/short in the pinned API for this narration." if len(raw_turkish) < 40 else "")
                + (" English edition text is a short cross-reference note in the pinned API." if len(raw_english) < 40 else "")
            ]
            _ = missing_tr_note

            summary_en = derive_summary(raw_english, raw_turkish or arabic)
            summary_tr = derive_summary(raw_turkish, raw_english or arabic)
            if not summary_tr:
                summary_tr = derive_summary(arabic, raw_english)
            if not summary_en:
                summary_en = derive_summary(arabic, raw_turkish)
            if not summary_tr:
                summary_tr = f"Sahih al-Bukhari {num}"
            if not summary_en:
                summary_en = f"Sahih al-Bukhari {num}"

            topics = ["Sahih al-Bukhari", cfg["bookNameEn"], "hadith", "buhari"]
            for key in sorted(
                {l["target"].split(":")[1] for l in links},
                key=lambda x: int(x),
            )[:3]:
                surah_num = int(key)
                if 1 <= surah_num <= len(graph["surahs"]):
                    s_meta = graph["surahs"][surah_num - 1]
                    for field in ("nameTr", "nameEn"):
                        val = str(s_meta.get(field, "")).strip()
                        if val and val not in topics:
                            topics.append(val)
            if len(topics) < 2:
                topics.append("wave-1")

            record = {
                "id": f"h:bukhari:{num}",
                "bookNo": book_no,
                "bookNameTr": cfg["bookNameTr"],
                "bookNameEn": cfg["bookNameEn"],
                "hadithNo": num,
                "inBookNo": in_book_no,
                "authenticity": authenticity,
                "origin": "automated",
                "arabicText": arabic,
                "turkishText": raw_turkish,
                "englishText": raw_english,
                "summaryTr": summary_tr,
                "summaryEn": summary_en,
                "topics": topics,
                "aliases": [f"Bukhari {num}", f"Buhari {num}"],
                "sourceEdits": source_edits,
                "links": links,
                "related": related,
                "chains": [chain],
            }
            if chapter_heading:
                record["chapterHeading"] = chapter_heading
            hadiths_out.append(record)

            stats["rows"] += 1
            stats["links"] += len(links)
            if links:
                stats["hadiths_with_links"] += 1
            stats["explicit_links"] += sum(1 for l in links if l["verificationStatus"] == "cross_verified")
            stats["heuristic_links"] += sum(1 for l in links if l["verificationStatus"] == "machine_linked")
            if book_no == 60:
                stats["person_links"] += len(related)
            elif book_no in (80, 97):
                stats["concept_links"] += len(related)
            stats["total_chars"] += len(arabic) + len(raw_turkish) + len(raw_english)

        used_ids = {nid for h in hadiths_out for ch in h["chains"] for nid in ch["narratorIds"]}
        book_results[book_no] = {
            "cfg": cfg,
            "hadiths": hadiths_out,
            "used_ids": used_ids,
        }
        if book_idx + 1 == len(wave12_books):
            existing_narrator_snapshot = copy.deepcopy(all_auto_narrators)
        if book_idx + 1 == len(wave12_books) + len(wave3_books):
            wave3_narrator_snapshot = copy.deepcopy(all_auto_narrators)

    # Write self-contained book files after all books are processed so shared
    # auto-narrator definitions carry every observed Arabic match form.
    for book_no in sorted(book_results):
        result = book_results[book_no]
        cfg = result["cfg"]
        hadiths_out = result["hadiths"]
        used_ids = result["used_ids"]
        if book_no in wave12_books and existing_narrator_snapshot is not None:
            narrator_source = existing_narrator_snapshot
        elif book_no in wave3_books and wave3_narrator_snapshot is not None:
            narrator_source = wave3_narrator_snapshot
        else:
            narrator_source = all_auto_narrators
        narrator_list = [
            narrator_source[nid]
            for nid in sorted(used_ids)
            if nid in narrator_source
        ]
        output = {
            "schemaVersion": 1,
            "source": {
                "manifest": "scripts/hadith/manifest.json",
                "collection": "Sahih al-Bukhari",
                "sourceCommit": commit,
                "license": "The Unlicense (public-domain dedication)",
                "generatedBy": "scripts/ingest_bukhari_books.py",
            },
            "book": {
                "bookNo": book_no,
                "slug": cfg["slug"],
                "bookNameTr": cfg["bookNameTr"],
                "bookNameEn": cfg["bookNameEn"],
                "hadithCount": len(hadiths_out),
            },
            "narrators": narrator_list,
            "hadiths": hadiths_out,
        }
        out_path = OUT_DIR / f"{book_no:02d}-{cfg['slug']}.json"
        out_path.write_text(
            json.dumps(output, ensure_ascii=False, indent=2, sort_keys=False) + "\n",
            encoding="utf-8",
        )
        print(
            f"Wrote {out_path.relative_to(ROOT)}: {len(hadiths_out)} hadiths, "
            f"{len(narrator_list)} narrators, {sum(1 for h in hadiths_out if h['links'])} with Quran links"
        )

    stats["auto_narrators"] = len(all_auto_narrators)
    print("Ingestion summary:")
    print(f"  rows ingested (integer ids in configured Wave 1-4 books): {stats['rows']}")
    print(f"  rows with Quran links: {stats['hadiths_with_links']} / {stats['rows']}")
    print(f"  links: {stats['links']} (cross_verified: {stats['explicit_links']}, machine_linked: {stats['heuristic_links']})")
    print(
        f"  Phase 18 link audit refinement: upgraded={stats['upgraded_links']}, "
        f"pruned={stats['pruned_links']}, recovered={stats['recovered_links']}"
    )
    print(
        f"  Phase 21 audit flag cleanup: deduplicated={stats['deduplicated_links']}, "
        f"conflict_pruned={stats['conflict_pruned_links']}, "
        f"cross_surah_citation={stats['cross_surah_citations']}, "
        f"same_surah_context={stats['same_surah_contexts']}"
    )
    print(f"  Book 60 person related_concept links: {stats['person_links']}")
    print(f"  Book 80/97 concept related_concept links: {stats['concept_links']}")
    print(f"  auto narrators emitted: {stats['auto_narrators']}")
    print(f"  parsed narrator occurrences: {stats['parsed_names']}")
    print(f"  unparsed chains: {stats['unparsed_chains']}")
    print(f"  muallaq (chain explicitly omitted from Bukhari): {stats['muallaq']}")
    print(f"  missing/short Turkish rows: {stats['missing_tr']}, short English rows: {stats['short_en']}")
    print(f"  integer rows skipped (empty Arabic source text): {stats['skipped_empty_arabic']}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description="Ingest Sahih al-Bukhari Wave 1-4 books from the pinned API editions.")
    parser.add_argument("--force-download", action="store_true", help="Re-download the pinned editions even if cached.")
    parser.add_argument("--offline", action="store_true", help="Use cached raw editions only; fail if missing.")
    args = parser.parse_args()
    try:
        return ingest(args)
    except IngestError as exc:
        print(f"INGEST FAILED: {exc}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
