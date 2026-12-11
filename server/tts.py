#!/usr/bin/env python3
"""Speaks texts into mp3 files, in the language of each voice. Each job names its voice as "engine:voice":
    edge:de-DE-ChristophNeural                  Edge's read-aloud voices (edge-tts, no key)
    azure:de-DE-Florian:DragonHDLatestNeural    Azure Speech (AZURE_SPEECH_KEY, AZURE_SPEECH_REGION)
    azure:sv-SE-SofieNeural
Runs with the Python that has edge-tts installed (the server uses its own venv, see server.py voice_all; the same file as die kladde):

    tts-python tts.py <outdir>   < [["text", "name.mp3", "engine:voice"], ...]  (JSON on stdin)

A text that fails is skipped (the app stays silent on it) and tried again on the next run.
"""
import asyncio, json, os, sys, time, urllib.error, urllib.request
from xml.sax.saxutils import escape, quoteattr

FORMAT = "audio-24khz-48kbitrate-mono-mp3"  # what Edge sends too, so both voices sound alike in size and quality


def edge(text, voice, dest):
    import edge_tts
    asyncio.run(edge_tts.Communicate(text, voice).save(dest))


def azure(text, voice, dest):
    region = os.environ.get("AZURE_SPEECH_REGION", "swedencentral")
    lang = "-".join(voice.split("-")[:2])  # the voice's own language: "sv-SE-SofieNeural" -> "sv-SE"
    ssml = f'<speak version="1.0" xml:lang="{lang}"><voice name={quoteattr(voice)}>{escape(text)}</voice></speak>'
    req = urllib.request.Request(f"https://{region}.tts.speech.microsoft.com/cognitiveservices/v1", ssml.encode(), {
        "Ocp-Apim-Subscription-Key": os.environ["AZURE_SPEECH_KEY"], "Content-Type": "application/ssml+xml",
        "X-Microsoft-OutputFormat": FORMAT, "User-Agent": "spanish-buddy"})
    for wait in (0, 60, 60):  # the free tier allows a few requests a minute: on 429 wait and try again
        time.sleep(wait)
        try:
            with urllib.request.urlopen(req, timeout=60) as r:
                audio = r.read()
            break
        except urllib.error.HTTPError as e:
            if e.code != 429:
                raise RuntimeError(f"azure {e.code}: {e.read()[:200]!r}") from None
    else:
        raise RuntimeError("azure: still rate limited")
    with open(dest, "wb") as f:
        f.write(audio)


ENGINES = {"edge": edge, "azure": azure}

out = sys.argv[1]
failed = 0
for text, name, spec in json.load(sys.stdin):
    engine, voice = spec.split(":", 1)
    dest = os.path.join(out, name)
    try:
        ENGINES[engine](text, voice, dest + ".tmp")
        if not os.path.getsize(dest + ".tmp"):
            raise RuntimeError("no audio")
        os.replace(dest + ".tmp", dest)  # a half-written file is never served
        print(name, flush=True)
    except Exception as e:
        failed += 1
        sys.stderr.write(f"{spec} {text[:40]!r}: {e}\n")
        if os.path.exists(dest + ".tmp"):
            os.remove(dest + ".tmp")
sys.exit(1 if failed else 0)
