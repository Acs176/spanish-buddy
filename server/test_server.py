# run: python3 server/test_server.py   (a fake "claude" with fixed JSON, a throwaway database, no notifications)
import json, os, sys, tempfile, threading, urllib.error, urllib.request

tmp = tempfile.mkdtemp()
fake = os.path.join(tmp, "claude")
with open(fake, "w") as f:
    f.write("""#!/usr/bin/env python3
import json, sys
p = sys.argv[-1]
card = lambda es, de: {"es": es, "de": de, "en": "x", "type": "noun", "topic": "tiempo", "tip": "t",
    "examples": [{"es": "a", "de": "b"}] * 3, "cloze": {"es": "Es ___.", "answer": es, "de": "c"}, "distractors": ["x", "y", "z"]}
if "daily reading story" in p:
    print(json.dumps({"title": "En la roca", "de": "Am Fels", "sentences": [{"es": "Hola.", "de": "Hallo."}], "new": [{"es": "roca", "de": "Fels"}],
          "questions": [{"es": "¿Dónde?", "de": "Wo?", "answer": "roca", "options": ["roca", "mar", "casa"]}] * 3}))
elif "You prepare a news article" in p and "boom" not in p:
    import re
    n, g = (int(re.search(rf"exactly (\d+) {w}", p).group(1)) for w in ("German sentences", "glossary words"))
    print(json.dumps({"de": "Titel", "sentences": [f"Satz {i}" for i in range(n)], "glossary": [{"es": "x", "de": "das Wort", "text": "Erklärung"}] * g,
          "questions": [{"es": "¿Qué?", "de": "Was?", "answer": "sí", "options": ["sí", "no", "nada"]}] * 3,
          "lemmas": {"Estrellas": "estrella", "encontraron": "encontrar", "galaxia": "la galaxia", "que": "qué", "agujeros": "el agujero"}}))
elif "boom" in p:
    sys.exit(1)
else:
    msg = p.split("<<<")[1]
    print("Sure:", json.dumps([card("la semana", "die Woche")] + ([card("el mes", "der Monat")] if "mes" in msg else [])))
""")
os.chmod(fake, 0o755)
os.environ.update(DICT_DB=os.path.join(tmp, "dict.sqlite3"), SB_DB=os.path.join(tmp, "t.db"), SB_TOKEN="her", SB_ADMIN_TOKEN="him", CLAUDE=fake)
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import server  # noqa: E402

notify = server.notify  # the real one; the inbox tests below swap it for a stub
server.init()
srv = server.ThreadingHTTPServer(("127.0.0.1", 0), server.Handler)
PORT = srv.server_address[1]
threading.Thread(target=srv.serve_forever, daemon=True).start()
server.threading = type("T", (), {"Thread": lambda *a, **kw: type("N", (), {"start": lambda self: None})()})  # process the inbox by hand below


def call(method, path, body=None, token="her", origin=None):
    h = {"Content-Type": "application/json", **({"Authorization": f"Bearer {token}"} if token else {}), **({"Origin": origin} if origin else {})}
    req = urllib.request.Request(f"http://127.0.0.1:{PORT}{path}", method=method, headers=h,
                                 data=json.dumps(body).encode() if body is not None else None)
    try:
        with urllib.request.urlopen(req) as r:
            return r.status, (json.load(r) if r.status != 204 else None), r.headers
    except urllib.error.HTTPError as e:
        return e.code, json.load(e), e.headers


# import the old words.json
old = {"lastMsg": 500, "audio": {"hoy": "audio/1.mp3"}, "words": [
    {"id": "hoy", "es": "hoy", "de": "heute", "en": "today", "type": "adverb", "added": "2026-09-30", "tip": "t", "topic": "tiempo",
     "examples": [{"es": "Hoy sí.", "de": "Heute ja."}], "cloze": {"es": "___ no.", "answer": "Hoy", "de": "d"}, "distractors": ["a", "b", "c"]},
    {"id": "yo", "es": "yo", "de": "ich", "type": "other", "basic": True, "examples": [], "cloze": {"es": "___ soy.", "answer": "Yo", "de": "d"}, "distractors": []}],
    "stories": [{"day": "2026-11-01", "title": t, "de": "D", "sentences": [], "new": [{"es": "n", "de": "n"}], "questions": []} for t in ("T1", "T2")]}
json.dump(old, open(os.path.join(tmp, "w.json"), "w"))
open(os.path.join(tmp, "subs.txt"), "w").write('{"endpoint": "https://push.example/1", "keys": {}}\n')
server.import_old(os.path.join(tmp, "w.json"), os.path.join(tmp, "subs.txt"))
server.import_old(os.path.join(tmp, "w.json"))  # again: nothing doubled
s, d, _ = call("GET", "/api/data", token=None)
assert s == 200 and [w["id"] for w in d["words"]] == ["hoy", "yo"] and d["audio"] == {"hoy": "audio/1.mp3"}, d
assert d["words"][1]["basic"] is True and "added" not in d["words"][1] and [x["title"] for x in d["stories"]] == ["T1", "T2"]
assert d["words"] == [{k: v for k, v in w.items() if k != "basic" or v} for w in old["words"]], "round trip changes nothing"

# auth: public data, roles kept apart
assert call("GET", "/api/progress", token="nope")[0] == 401
assert call("GET", "/api/whoami", token="him")[1] == {"role": "admin"}
assert call("GET", "/api/progress", token="him")[0] == 404  # Adrián's own practice never lands in her progress
assert call("POST", "/api/words", {"text": "x"}, token="her")[0] == 404

# CORS: the Pages origin may call, others get no header
s, _, h = call("OPTIONS", "/api/sync", token=None, origin="https://acs176.github.io")
assert s == 204 and h["Access-Control-Allow-Origin"] == "https://acs176.github.io" and "Authorization" in h["Access-Control-Allow-Headers"]
assert call("GET", "/api/data", token=None, origin="https://evil.example")[2].get("Access-Control-Allow-Origin") is None

# progress: empty until the phone uploads
assert call("GET", "/api/progress")[1]["empty"] is True
card = {"st": "review", "step": 0, "ivl": 4, "ease": 2.5, "lapses": 0, "due": 20400, "seen": 0, "last": 20396}
ops = [
    {"k": "cards", "id": "hoy", "v": card, "at": 0},
    {"k": "cards", "id": "hoy:p", "v": {"st": "learn", "step": 1, "ease": 2.5, "lapses": 0, "due": 1.7e12, "seen": 20396}, "at": 0},
    {"k": "misses", "id": "hoy", "v": 2, "at": 0},
    {"k": "verbs", "id": "ser:0", "v": {"n": 3, "day": 20390, "fired": 3}, "at": 0},
    {"k": "verbCards", "id": "tener:4", "v": card, "at": 0},
    {"k": "mosaicDates", "id": "10", "v": "2026-11-02", "at": 0},
    {"k": "diary", "id": "20792", "v": {"from": "Bilbao", "to": "Barcelona", "cards": 15, "at": 1.7e12}, "at": 0},
    {"k": "read", "id": "pc1", "at": 0}, {"k": "posSeen", "id": "llaves", "at": 0}, {"k": "seen", "id": "welcome", "at": 0},
    {"k": "basicsNew", "id": "yo", "at": 0},
    {"k": "sound", "v": "off", "at": 0}, {"k": "mosaic", "v": "1", "at": 0}, {"k": "storySeen", "v": "2026-11-01", "at": 0},
    {"k": "answer", "v": {"id": "a1", "word": "hoy", "mode": "cards", "dir": "r", "rating": 3}, "at": 5},
    {"k": "answer", "v": {"id": "a2", "word": "hoy", "mode": "practice", "kind": "write", "correct": False}, "at": 6},
    {"k": "verbAnswer", "v": {"id": "v1", "verb": "tener", "rating": 1}, "at": 7},
    # these can never apply and must not block the queue
    {"k": "cards", "id": "ghost", "v": card, "at": 1},                                   # no such word
    {"k": "answer", "v": {"id": "a3", "word": "hoy", "mode": "cards"}, "at": 7},         # no rating
    {"k": "cards", "id": "hoy", "v": {**card, "st": "lost"}, "at": 9},                   # bad state
    {"k": "nope", "v": 1, "at": 1}, {"k": "misses", "id": "hoy", "v": "2", "at": 1},
    {"k": "verbCards", "id": "tener:4", "v": {**card, "st": "lost"}, "at": 9},          # bad state
    {"k": "diary", "id": "20793", "v": {"cards": 15}, "at": 1},                          # no route
    {"k": "verbAnswer", "v": {"id": "v2", "verb": "tener", "rating": 5}, "at": 8},      # no such rating
    {"k": "verbAnswer", "v": {"id": "v3", "verb": "tener"}, "at": 8}, {"k": "verbAnswer", "v": {"id": "v4", "rating": 3}, "at": 8},
]
s, r, _ = call("POST", "/api/sync", {"ops": ops})
assert s == 200 and [x["i"] for x in r["rejected"]] == list(range(17, 27)) and r["applied"] == 17, r
s, p, _ = call("GET", "/api/progress")
assert p["empty"] is False and p["cards"]["hoy"] == card and p["cards"]["hoy:p"]["due"] == 1.7e12 and "ivl" not in p["cards"]["hoy:p"]
assert p["misses"] == {"hoy": 2} and p["verbs"] == {"ser:0": {"n": 3, "day": 20390, "fired": 3}} and p["mosaicDates"] == {"10": "2026-11-02"}
assert p["read"] == ["pc1"] and p["posSeen"] == ["llaves"] and p["seen"] == ["welcome"] and p["basicsNew"] == ["yo"]
assert p["sound"] == "off" and p["mosaic"] == "1" and p["storySeen"] == "2026-11-01"
assert p["verbCards"] == {"tener:4": card}
assert p["diary"] == {"20792": {"from": "Bilbao", "to": "Barcelona", "cards": 15, "at": 1.7e12}}

# newest write wins, whatever order it arrives in; resending is harmless
newer = {**card, "ivl": 10, "due": 20406}
call("POST", "/api/sync", {"ops": [{"k": "cards", "id": "hoy", "v": newer, "at": 100}, {"k": "misses", "id": "hoy", "v": 0, "at": 100}]})
call("POST", "/api/sync", {"ops": [{"k": "cards", "id": "hoy", "v": card, "at": 50}, {"k": "misses", "id": "hoy", "v": 4, "at": 0}]})
call("POST", "/api/sync", {"ops": ops[12:17]})
p = call("GET", "/api/progress")[1]
assert p["cards"]["hoy"] == newer and p["misses"] == {"hoy": 0}, p
with server.db() as con:
    assert con.execute("SELECT count(*) FROM answers").fetchone()[0] == 2
    assert con.execute("SELECT correct FROM answers WHERE id = 'a2'").fetchone()[0] == 0
    assert [tuple(r) for r in con.execute("SELECT * FROM verb_answers")] == [("v1", 7, "tener", 1)]
assert call("POST", "/api/sync", {"ops": "x"})[0] == 400

# words: the form, WhatsApp (deduplicated by message id), and a word already there skips Claude
assert call("GET", "/api/whatsapp/last", token="him")[1] == {"last": 500}
assert call("POST", "/api/words", {"text": "La palabra española del día: la semana y el mes", "day": "2026-11-25", "msg_id": 501}, token="him")[0] == 202
assert call("POST", "/api/words", {"text": "same message again", "msg_id": 501}, token="him")[1] == {"duplicate": True}
assert call("POST", "/api/words", {"text": "la semana", "day": "2026-11-25"}, token="him")[0] == 202  # typed in the form too
assert call("POST", "/api/words", {"text": "boom"}, token="him")[0] == 202
assert call("POST", "/api/words", {"text": "  "}, token="him")[0] == 400
sent = []
server.notify = lambda new: sent.append([w["es"] for w in new])
new = server.process_inbox()
assert [w["es"] for w in new] == ["la semana", "el mes"] and sent == [["la semana", "el mes"]], new
d = call("GET", "/api/data", token=None)[1]
assert [w["id"] for w in d["words"]] == ["hoy", "yo", "la-semana", "el-mes"] and d["words"][2]["added"] == "2026-11-25"
items = call("GET", "/api/inbox", token="him")[1]["items"]
assert [(i["status"], i["error"]) for i in items[:2]] == [("new", items[0]["error"]), ("done", "already known")] and "exit 1" in items[0]["error"]
assert items[2]["words"] == "la semana, el mes" and call("GET", "/api/whatsapp/last", token="him")[1] == {"last": 501}
server.process_inbox(); server.process_inbox()
assert call("GET", "/api/inbox", token="him")[1]["items"][0]["status"] == "failed"  # gives up after 3 tries

# words typed in the app: through the same outbox as progress, so offline is fine; both codes may, a resend counts once
server.notify = lambda new: sent.append([w["es"] for w in new])
started = []
server.threading = type("T", (), {"Thread": lambda target, **kw: type("N", (), {"start": lambda self: started.append(1)})()})
w = {"k": "word", "v": {"id": "w1", "text": "el mes", "day": "2026-11-26"}, "at": 10}
assert call("POST", "/api/sync", {"ops": [w, w]})[1]["applied"] == 2 and started == [1]
assert call("POST", "/api/sync", {"ops": [w]})[1]["applied"] == 1 and started == [1]  # already there: nothing new to process
r = call("POST", "/api/sync", {"ops": [{"k": "word", "v": {"id": "w2", "text": "la semana"}, "at": 11}, {"k": "misses", "id": "hoy", "v": 9, "at": 999}]}, token="him")[1]
assert r["applied"] == 1 and [x["i"] for x in r["rejected"]] == [1], r  # Adrián's code: his words yes, progress no
assert call("POST", "/api/sync", {"ops": [{"k": "word", "v": {"id": "w3", "text": " "}, "at": 1}]})[1]["rejected"]
mine = call("GET", "/api/inbox")[1]["items"]
assert [i["client_id"] for i in mine] == ["w2", "w1"], mine  # Angela sees what was typed in the app, never raw WhatsApp
assert any(i["client_id"] is None for i in call("GET", "/api/inbox", token="him")[1]["items"])
server.process_inbox()
assert [i["status"] for i in call("GET", "/api/inbox")[1]["items"]] == ["done", "done"]

# story: once a day
assert server.write_story("2026-11-25") == "En la roca" and server.write_story("2026-11-25") is None
assert call("GET", "/api/data", token=None)[1]["stories"][-1]["title"] == "En la roca"
# two waiting unopened (she last opened one from the 1st): no more until she opens one
assert server.write_story("2026-11-26") and server.write_story("2026-11-27") is None
assert call("POST", "/api/sync", {"ops": [{"k": "storySeen", "v": "2026-11-26", "at": 50}]})[1]["applied"] == 1
assert server.write_story("2026-11-27")

# push subscriptions from the app
assert call("POST", "/api/subscriptions", {"endpoint": "https://push.example/2", "keys": {"p256dh": "k", "auth": "a"}})[0] == 200
assert call("POST", "/api/subscriptions", {"endpoint": "http://nope"})[0] == 400
with server.db() as con:
    assert con.execute("SELECT count(*) FROM subscriptions").fetchone()[0] == 2

# the daily reminder: her hour from the app, once a day, a different little message each day, never once she has studied
from datetime import datetime  # noqa: E402
assert call("GET", "/api/reminder")[1] == {"hour": None}
for bad in (24, -1, "19", True, 7.5):
    assert call("POST", "/api/reminder", {"hour": bad})[0] == 400, bad
assert call("POST", "/api/reminder", {"hour": 19}, token="him")[0] == 404  # hers only
pushed = []
server.push = pushed.append
assert server.remind(datetime(2026, 11, 25, 19)) is None and pushed == []  # no hour set: nothing
assert call("POST", "/api/reminder", {"hour": 19})[:2] == (200, {"hour": 19})
assert call("GET", "/api/reminder")[1] == {"hour": 19}
assert server.remind(datetime(2026, 11, 25, 18, 0, 1)) is None  # not her hour yet
r = server.remind(datetime(2026, 11, 25, 19, 0, 1))
assert (r["title"], r["body"]) in server.REMINDERS and pushed == [{**r, "tag": "reminder"}], pushed
assert server.remind(datetime(2026, 11, 25, 19, 30)) is None and len(pushed) == 1  # once a day
# the next day she practised in the morning: no reminder
morning = int(datetime(2026, 11, 26, 9).timestamp() * 1000)
call("POST", "/api/sync", {"ops": [{"k": "answer", "v": {"id": "a9", "word": "hoy", "mode": "practice", "kind": "write", "correct": True}, "at": morning}]})
assert server.remind(datetime(2026, 11, 26, 19)) is None and len(pushed) == 1
# day after day a different one: none comes back until all of them have been sent
days = [server.remind(datetime(2026, 11, 27 + i, 19)) if i < 4 else server.remind(datetime(2026, 12, i - 3, 19)) for i in range(len(server.REMINDERS))]
assert len({d["title"] for d in days}) == len(server.REMINDERS) and pushed[-1]["tag"] == "reminder"
assert server.remind(datetime(2026, 12, 9, 19))["title"] == days[0]["title"]  # then round again
# turned off
assert call("POST", "/api/reminder", {"hour": None})[1] == {"hour": None}
sent = len(pushed)
assert server.remind(datetime(2026, 12, 10, 19)) is None and len(pushed) == sent
# new words still say "Morgen lernst du…", with their own tag, so a reminder never replaces them on the phone
notify([{"es": "el mes", "de": "der Monat"}])
assert pushed[-1] == {"title": "Morgen lernst du…", "body": "el mes · der Monat", "tag": "word"}, pushed
notify([])
assert len(pushed) == sent + 1

# voice: a fake tts.py writes the files; Adrián's own recording wins, the stories get none, a failure is tried again
fake_tts = os.path.join(tmp, "tts")
with open(fake_tts, "w") as f:
    f.write("""#!/usr/bin/env python3
import json, os, sys
jobs = json.load(sys.stdin)
open(sys.argv[2] + ".log", "a").write(json.dumps(jobs) + "\\n")
for text, name, voice in jobs:
    if text != "Es mi móvil." or os.path.exists(sys.argv[2] + ".fixed"):
        open(os.path.join(sys.argv[2], name), "wb").write(b"mp3")
""")
os.chmod(fake_tts, 0o755)
rec = os.path.join(tmp, "rec")
json.dump({"words": ["el móvil", "hoy"], "sentences": ["Es mi móvil."]}, open(os.path.join(tmp, "texts.json"), "w"))
server.TEXTS, server.AUDIO_DIR, server.TTS_PYTHON = os.path.join(tmp, "texts.json"), rec, fake_tts
server.voice_all()
a = call("GET", "/api/data", token=None)[1]["audio"]
url = lambda t, kind: server.AUDIO_URL + server.audio_name(t, server.VOICES[kind])
assert a["hoy"] == "audio/1.mp3" and a["el móvil"] == url("el móvil", "word") and a["Hoy sí."] == url("Hoy sí.", "sentence"), a
assert a["Hoy no."] == url("Hoy no.", "sentence") and "Es mi móvil." not in a  # the cloze, whole; the failed one is silent
assert not {"Hola.", "roca"} & set(a), "no stories"
log = lambda: [json.loads(x) for x in open(rec + ".log")]
assert "hoy" not in [t for t, _, _ in log()[0]]
open(rec + ".fixed", "w").close()
server.voice_all()  # only the one that failed
assert [t for t, _, _ in log()[1]] == ["Es mi móvil."] and "Es mi móvil." in call("GET", "/api/data", token=None)[1]["audio"]
server.voice_all()
assert len(log()) == 2, "nothing left to record"

# news: Planeta Fácil's feed, read and translated; their correspondents' pieces (Sociedad) left out; a failure tried again
item = lambda slug, day, cat, title, body: f"""<item><title>{title}</title><link>https://planetafacil.plenainclusion.org/{slug}/</link>
<pubDate>{day} 08:00:00 +0000</pubDate><category><![CDATA[{cat}]]></category><content:encoded><![CDATA[{body}]]></content:encoded></item>"""
galaxy = """<p class="wp-block-paragraph">La Agencia Espacial Europea ha presentado<br>el mapa de nuestra <strong>galaxia</strong>.<br>Tiene 2.000 millones de estrellas.</p>
<h2 class="wp-block-heading">¿Qué han encontrado?</h2>
<ul class="wp-block-list"><li>Encontraron <strong>agujeros negros</strong><br>que antes no conocían.</li></ul>
<h2 class="wp-block-heading"><strong>Glosario</strong></h2>
<ul class="wp-block-list"><li><strong>Galaxia:</strong> <br>Conjunto de muchísimas estrellas.</li></ul>
<p class="wp-block-paragraph"><strong>Agujero negro.</strong> <br>Zona del espacio <br>que atrae la luz.</p>
<p class="wp-block-paragraph"><strong>Más información</strong></p>
<p class="wp-block-paragraph">Enlace a la noticia original<br><a href="https://www.rtve.es/noticias/gaia.shtml">Millones de estrellas</a></p>
<p>La entrada <a href="https://planetafacil.plenainclusion.org/galaxia/">Galaxia</a> se publicó primero en <a href="https://planetafacil.plenainclusion.org">Planeta Fácil</a>.</p>"""
feed = f"""<?xml version="1.0" encoding="UTF-8"?><rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>
{item("poema", "Fri, 11 Dec 2026", "Sociedad", "Un poema", "<p>Un poema.</p>")}
{item("boom", "Thu, 10 Dec 2026", "Cultura", "boom", "<p>Falla.</p>")}
{item("galaxia", "Wed, 09 Dec 2026", "Noticias del mundo", "El mapa de la galaxia", galaxy)}
</channel></rss>"""
server.fetch = lambda url: feed if "planetafacil" in url else "down"  # the other site down: these come all the same
assert server.fetch_news() == ["El mapa de la galaxia"]
n = call("GET", "/api/data", token=None)[1]["news"]
assert [x["title"] for x in n] == ["El mapa de la galaxia"] and n[0]["day"] == "2026-12-09" and n[0]["category"] == "Noticias del mundo", n
assert [(s["es"], {k for k in s if k not in ("es", "de")}) for s in n[0]["sentences"]] == [
    ("La Agencia Espacial Europea ha presentado el mapa de nuestra galaxia.", {"p"}), ("Tiene 2.000 millones de estrellas.", set()),
    ("¿Qué han encontrado?", {"h"}), ("Encontraron agujeros negros que antes no conocían.", {"li"})], n[0]["sentences"]
assert [s["de"] for s in n[0]["sentences"]] == ["Satz 0", "Satz 1", "Satz 2", "Satz 3"] and n[0]["de"] == "Titel"
assert n[0]["new"] == [{"es": "Galaxia", "de": "das Wort", "text": {"es": "Conjunto de muchísimas estrellas.", "de": "Erklärung"}},
                       {"es": "Agujero negro", "de": "das Wort", "text": {"es": "Zona del espacio que atrae la luz.", "de": "Erklärung"}}], n[0]["new"]
assert n[0]["source"] == "https://www.rtve.es/noticias/gaia.shtml" and len(n[0]["questions"]) == 3
assert "lemmas" not in n[0] and n[0]["words"] == {}  # no dictionary yet: no words
# the word she taps: a form gets its dictionary word (Claude's lemma), with el/la, and its German; unknown ones are left out
import sqlite3  # noqa: E402
with sqlite3.connect(server.DICT) as d:
    d.execute("CREATE TABLE entry (word TEXT PRIMARY KEY, de TEXT NOT NULL, article TEXT, small INTEGER NOT NULL DEFAULT 0)")
    d.executemany("INSERT INTO entry VALUES (?, ?, ?, ?)", [("estrella", "Stern", "la", 0), ("encontrar", "finden", None, 0), ("galaxia", "Galaxie", "la", 0),
                                                            ("mapa", "Karte", "el", 0), ("agujero", "Loch", None, 0), ("que", "dass", None, 1), ("el", "der", None, 1), ("de", "von", None, 1)])
w = call("GET", "/api/data", token=None)[1]["news"][0]["words"]
assert w == {"mapa": ["el mapa", "Karte"], "galaxia": ["la galaxia", "Galaxie"], "estrellas": ["la estrella", "Stern"],
             "encontraron": ["encontrar", "finden"], "que": ["que", "dass"], "el": ["el", "der"], "de": ["de", "von"],
             "agujeros": ["el agujero", "Loch"]}, w  # the article from Claude when the dictionary has none
assert server.fetch_news() == [] and server.fetch_news() == []  # the one that fails: up to TRIES, then left alone
with server.db() as con:
    assert con.execute("SELECT tries, data FROM news WHERE url LIKE '%boom%'").fetchone()[:] == (server.TRIES, None)
# Spanish in Levels: only level 1, without its date and credits; the last of its day, so the home screen's
level = lambda n: f"""<item><title>Cierran pizzerías en EE. UU. – nivel {n}</title><link>https://www.spanishinlevels.com/products/pizza-level-{n}/</link>
<pubDate>Wed, 09 Dec 2026 06:00:00 +0000</pubDate><category><![CDATA[Noticias]]></category><content:encoded><![CDATA[<p>09-12-2026 07:00</p>
<p>En EE. UU. cierran muchas pizzerías. La gente gasta menos.</p>
<p>Puedes ver el vídeo original en la sección de Nivel 3.</p>
<p>The post <a href="https://www.spanishinlevels.com/x/">Cierran</a> appeared first on Spanish news.</p>]]></content:encoded></item>"""
levels = f"""<rss version="2.0" xmlns:content="http://purl.org/rss/1.0/modules/content/"><channel>{level(1)}{level(2)}{level(3)}</channel></rss>"""
server.fetch = lambda url: levels if "spanishinlevels" in url else feed
assert server.fetch_news() == ["Cierran pizzerías en EE. UU."]
n = call("GET", "/api/data", token=None)[1]["news"]
assert [x["title"] for x in n] == ["El mapa de la galaxia", "Cierran pizzerías en EE. UU."] and n[1]["category"] == "Nivel 1", n
assert [(s["es"], s.get("p")) for s in n[1]["sentences"]] == [("En EE. UU. cierran muchas pizzerías.", True), ("La gente gasta menos.", None)], n[1]["sentences"]
print("ok")
