#!/usr/bin/env python3
"""One-off: the Spanish-German dictionary behind the word she taps in El Andén (server.py glossed()), made from WikDict
(Wiktionary data, CC BY-SA, https://download.wikdict.com/dictionaries/sqlite/2/, es-de.sqlite3 and de-es.sqlite3):

    python3 -I build_dict.py es-de.sqlite3 de-es.sqlite3 dict.sqlite3

WikDict has no Spanish inflected forms, so the dictionary only knows words as a dictionary lists them ("galaxia",
"encontrar"); Claude gives each article's forms their dictionary word (NEWS in server.py). The result keeps one row per
word: its German, the best few meanings across all its senses, and el/la for nouns. Spanish-German alone misses a lot
("señal": only "Fingerzeig"), so German-Spanish read backwards adds its meanings ("Zeichen", "Signal"); all are ranked
by WikDict's own judgement of each translation (is_good, then score). The small words she taps most,
which Wiktionary translates badly out of context ("que": "als"), come from WORDS below instead.
deploy.sh copies dict.sqlite3 next to the database."""
import os, sqlite3, sys

MEANINGS = 4  # most meanings kept per word

# what Wiktionary gets wrong or leaves out for the small words of any article
WORDS = {
    "el": "der, das (Artikel)", "la": "die (Artikel); sie, ihn", "los": "die (Artikel, Plural); sie", "las": "die (Artikel, Plural); sie",
    "lo": "das (vor Adjektiv); es, ihn", "un": "ein", "una": "eine", "unos": "einige; etwa", "unas": "einige; etwa",
    "de": "von; aus", "del": "von dem (de + el)", "a": "nach; zu; an", "al": "zum, zur (a + el)", "en": "in; an; auf",
    "con": "mit", "sin": "ohne", "por": "durch; für; wegen", "para": "für; um zu", "sobre": "über; auf", "entre": "zwischen; unter",
    "hasta": "bis; sogar", "desde": "seit; von … aus", "hacia": "nach, in Richtung", "contra": "gegen", "según": "laut, gemäß",
    "y": "und", "e": "und (vor i-)", "o": "oder", "u": "oder (vor o-)", "pero": "aber", "porque": "weil", "si": "wenn, ob",
    "que": "dass; der, die, das (Relativpronomen); als", "qué": "was; welche", "quién": "wer", "quien": "wer; der, die",
    "cómo": "wie", "como": "wie; als", "dónde": "wo", "donde": "wo", "cuándo": "wann", "cuando": "wenn, als",
    "cuánto": "wie viel", "cuántos": "wie viele", "cuál": "welcher", "cual": "welcher",
    "no": "nicht; nein", "sí": "ja", "muy": "sehr", "más": "mehr; am meisten", "menos": "weniger", "también": "auch",
    "tampoco": "auch nicht", "ya": "schon; jetzt", "todavía": "noch", "aún": "noch", "solo": "nur; allein", "sólo": "nur",
    "se": "sich; man", "me": "mich, mir", "te": "dich, dir", "le": "ihm, ihr", "les": "ihnen", "nos": "uns", "os": "euch",
    "su": "sein, ihr", "sus": "seine, ihre", "mi": "mein", "tu": "dein", "nuestro": "unser", "nuestra": "unsere",
    "este": "dieser", "esta": "diese", "estos": "diese", "estas": "diese", "ese": "jener", "esa": "jene", "esto": "dies", "eso": "das",
    "ser": "sein", "estar": "sein, sich befinden", "haber": "haben (Hilfsverb); hay: es gibt", "hay": "es gibt",
    "tener": "haben", "hacer": "machen, tun", "poder": "können", "ir": "gehen, fahren", "decir": "sagen",
    "otro": "anderer", "mucho": "viel", "poco": "wenig", "todo": "alles; ganz", "cada": "jeder", "mismo": "derselbe; selbst",
    "cerca": "in der Nähe, nah", "alrededor": "um … herum, rund um", "durante": "während", "antes": "vorher, früher",
    "después": "danach, später", "ahora": "jetzt", "hoy": "heute", "ayer": "gestern", "mañana": "morgen; der Morgen",
}

es_de, de_es, out = sys.argv[1:4]
if os.path.exists(out):
    os.remove(out)
meanings, articles = {}, {}  # word -> {German: (is_good, score, importance)}; word -> el/la


def add(word, german, rank):
    m = meanings.setdefault(word, {})
    m[german] = max(m.get(german, rank), rank)


s = sqlite3.connect(f"file:{es_de}?mode=ro", uri=True)
# every sense of a word: "cerca" is "Zaun" (a noun) and "nah" (an adverb)
for word, lexentry, trans, *rank in s.execute("SELECT written_rep, lexentry, trans_list, is_good, score, importance FROM translation "
                                              "WHERE trans_list IS NOT NULL ORDER BY importance DESC"):
    for t in trans.split(" | "):
        add(word, t, tuple(x or 0 for x in rank))
    if word not in articles and lexentry and "sustantivo_" in lexentry:  # spa/galaxia__sustantivo_femenino__1: el/la
        articles[word] = "la" if "sustantivo_femenino" in lexentry else "el" if "sustantivo_masculino" in lexentry else None
s = sqlite3.connect(f"file:{de_es}?mode=ro", uri=True)
for german, trans, *rank in s.execute("SELECT written_rep, trans_list, is_good, score, importance FROM translation WHERE trans_list IS NOT NULL"):
    for word in trans.split(" | "):
        add(word, german, tuple(x or 0 for x in rank))
words = {w: ([g for g, _ in sorted(m.items(), key=lambda x: x[1], reverse=True)[:MEANINGS]], articles.get(w)) for w, m in meanings.items()}
o = sqlite3.connect(out)
# small: one of WORDS, which is taken as written ("los"), whatever Claude says it comes from ("el")
o.execute("CREATE TABLE entry (word TEXT PRIMARY KEY, de TEXT NOT NULL, article TEXT, small INTEGER NOT NULL DEFAULT 0) WITHOUT ROWID")
o.executemany("INSERT INTO entry VALUES (?, ?, ?, 0)", [(w, ", ".join(m), a) for w, (m, a) in words.items() if m and w not in WORDS])
o.executemany("INSERT INTO entry VALUES (?, ?, NULL, 1)", WORDS.items())
o.commit()
o.execute("VACUUM")
print("entries", o.execute("SELECT count(*) FROM entry").fetchone()[0],
      "nouns", o.execute("SELECT count(*) FROM entry WHERE article IS NOT NULL").fetchone()[0])
