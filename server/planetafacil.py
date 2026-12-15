"""Las noticias: Planeta Fácil (planetafacil.plenainclusion.org), Plena inclusión's daily news in lectura fácil, from
Spain. Its RSS feed has each article whole: short sentences broken over lines, subheadings, lists, and a Glosario.

    articles(feed_xml) -> [{"url", "day", "title", "category", "sentences", "glossary", "source"}], newest first

sentences: [{"es", "p": True opens a paragraph, "h": True a subheading, "li": True a list item}]; glossary: [{"es", "text"}]
(the word and Planeta Fácil's own explanation, in Spanish); source: the original news it summarizes, if it links one.
"""
import html, re
import xml.etree.ElementTree as ET
from email.utils import parsedate_to_datetime

FEED = "https://planetafacil.plenainclusion.org/feed/"
# its correspondents' own pieces (a poem, a meeting they went to): not news; and what has no section yet: it waits for one
SKIP = {"Sociedad", "Sin categoría"}
CONTENT = "{http://purl.org/rss/1.0/modules/content/}encoded"


def plain(s):
    """an HTML fragment as one line of text: lectura fácil breaks its sentences over lines (<br>), joined again here"""
    s = re.sub(r"<br\s*/?>", " ", s)
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", "", s))).replace(" ,", ",").replace(" .", ".").strip()


def sentences(text):
    """a paragraph cut after . ! ? or … (not after a number: '2.000', 'el 1.') before what may open a Spanish
    sentence. "EE. UU." is not cut."""
    return [s for s in re.split(r"(?<=[^0-9][.!?…])(?<!\bEE\.)\s+(?=[A-ZÁÉÍÓÚÑ¿¡«\"0-9])", text) if s]


def article(body):
    """one article's HTML: its sentences, its glossary and the original news it summarizes"""
    out, glossary, source, mode = [], [], None, "text"
    for tag, inner in re.findall(r"<(h[2-4]|p|li)\b[^>]*>(.*?)</\1>", body, re.S):
        text = plain(inner)
        if not text:
            continue
        head = text.rstrip(":").strip().lower()
        if head == "glosario":
            mode = "glossary"
        elif head == "más información" or "se publicó primero en" in text:
            mode = "end"
        elif mode == "end":
            source = source or next((u for u in re.findall(r'href="([^"]+)"', inner) if "planetafacil" not in u), None)
        elif mode == "glossary" and tag[0] != "h":  # "<strong>Satélite:</strong> explanation", as a list or as paragraphs
            term = re.match(r"\s*<strong>(.*?)</strong>(.*)", inner, re.S)
            if term and plain(term.group(2)).lstrip(":.").strip():
                glossary.append({"es": plain(term.group(1)).rstrip(":.").strip(), "text": plain(term.group(2)).lstrip(":.").strip()})
        elif mode == "text":
            if tag[0] == "h":
                out.append({"es": text, "h": True})
            else:
                out.extend({"es": s, "li" if tag == "li" else "p": True} if i == 0 else {"es": s} for i, s in enumerate(sentences(text)))
    return out, glossary, source


def articles(feed):
    out = []
    for item in ET.fromstring(feed.strip()).iter("item"):
        cats = [c.text or "" for c in item.findall("category")]
        if not cats or SKIP & set(cats):
            continue
        sents, glossary, source = article(item.findtext(CONTENT) or "")
        if not sents:
            continue
        out.append({"url": item.findtext("link"), "day": parsedate_to_datetime(item.findtext("pubDate")).date().isoformat(),
                    "title": plain(item.findtext("title") or ""), "category": cats[0], "sentences": sents,
                    "glossary": glossary, **({"source": source} if source else {})})
    return out
