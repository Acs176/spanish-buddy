"""Spanish in Levels (spanishinlevels.com): world news written again for learners, one or two a day, not at weekends. Each
is in the RSS feed three times, once a level; only level 1 (the 1000 most common words, some 120 words long) is kept.

    articles(feed_xml) -> the same as planetafacil.articles, newest first; no glossary
"""
import re
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime
from planetafacil import CONTENT, plain, sentences

FEED = "https://www.spanishinlevels.com/feed/"
LEVEL = re.compile(r"\s*[–-]\s*nivel 1$", re.I)
NOT_TEXT = re.compile(r"\d\d-\d\d-\d{4}\b|Puedes ver el vídeo|The post ")  # its date, its link to the video, WordPress's credit


def articles(feed):
    out = []
    for item in ET.fromstring(feed.strip()).iter("item"):
        title = plain(item.findtext("title") or "")
        if not LEVEL.search(title):
            continue
        paragraphs = [plain(p) for p in re.findall(r"<p\b[^>]*>(.*?)</p>", item.findtext(CONTENT) or "", re.S)]
        sents = [{"es": s, "p": True} if i == 0 else {"es": s}
                 for p in paragraphs if p and not NOT_TEXT.match(p) for i, s in enumerate(sentences(p))]
        if sents:
            out.append({"url": item.findtext("link"), "day": parsedate_to_datetime(item.findtext("pubDate")).date().isoformat(),
                        "title": LEVEL.sub("", title), "category": "Nivel 1", "sentences": sents, "glossary": []})
    return out
