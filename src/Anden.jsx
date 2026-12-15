import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Top } from "./App.jsx";
import { get, set, addWord, waitingWords } from "./store.js";

// El Andén: easy Spanish news from Spanish in Levels and Planeta Fácil (server.py fetch_news), as the station's newspaper. On the home screen,
// in the story postcard's place, while there is one she hasn't opened; inside, the article whole: she taps a word and a
// little window says what it is (the server's dictionary, "words") and, on request, the whole sentence in German.
// From Spiele it opens on the Hemeroteca, all the articles there are; from the home screen on the newest one.

// red dot while the newest article is newer than the newest she has opened. Only on this phone: losing it on a new one
// costs one red dot.
const seen = () => get("paperSeen", "");
export const paperNew = papers => (papers.at(-1)?.day ?? "") > seen();
const markRead = p => { if (p.day > seen()) set("paperSeen", p.day); };

const dateline = day => {
  const s = new Date(day + "T12:00").toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });
  return s[0].toUpperCase() + s.slice(1);
};
const Strap = ({ day }) => <div className="an-strap"><span>{dateline(day)}</span><span>Noticias fáciles</span></div>;

// the home screen's newspaper: the older issues stacked under it, a gold clip
export function PaperFront({ paper, open }) {
  return (
    <button className="an-front" onClick={() => open(paper)} aria-label={`El Andén lesen: ${paper.title}`}>
      <span className="an-clip" aria-hidden="true" />
      <span className="an-mast">El Andén</span>
      <Strap day={paper.day} />
      <span className="an-sect">{paper.category}</span>
      <span className="an-head">{paper.title}</span>
      <span className="an-lead">{paper.sentences[0]?.es}</span>
      <span className="an-more hand">weiterlesen →</span>
      <i className="an-dot" aria-hidden="true" />
    </button>
  );
}

// ---------- reading ----------
const low = w => w.toLowerCase();
const bare = w => low(w).replace(/^(el|la|los|las) /, "");
// the glossary entry a sentence's k-th word starts (galaxia, agujeros negros): all its words, any ending
const glossAt = (paper, words, k) => paper.new.find(g => g.es.split(" ").every((p, j) =>
  words[k + j] && low(words[k + j]).startsWith(low(p).slice(0, Math.max(3, p.length - 1)))));
// the glossary entry a word is part of, if any
const glossOf = (paper, words, k) => {
  for (let i = k; i >= Math.max(0, k - 3); i--) {
    const g = glossAt(paper, words, i);
    if (g && i + g.es.split(" ").length > k) return g;
  }
};
const split = es => es.split(/(\p{L}+)/u); // odd places are words

function Sentence({ paper, i, lit, on }) {
  const parts = split(paper.sentences[i].es), words = parts.filter((_, k) => k % 2);
  const inGloss = new Set();
  words.forEach((_, k) => { const g = glossAt(paper, words, k); if (g) g.es.split(" ").forEach((_, j) => inGloss.add(k + j)); });
  return (
    <span className={`an-s ${lit ? "lit" : ""}`}>
      {parts.map((t, k) => k % 2 === 0 ? t : (
        <span key={k} className={`an-w ${inGloss.has((k - 1) / 2) ? "gl" : ""} ${on === (k - 1) / 2 ? "on" : ""}`} data-s={i} data-k={(k - 1) / 2}>{t}</span>
      ))}
    </span>
  );
}

// the article's sentences as the paper prints them: paragraphs, its headings, its lists; the first letter large
export function Body({ paper, tap }) {
  const out = [];
  let block = null, first = true;
  paper.sentences.forEach((s, i) => {
    const sent = <Sentence key={i} paper={paper} i={i} lit={tap?.s === i && tap.satz} on={tap?.s === i ? tap.k : null} />;
    if (s.h) { block = null; out.push(<h3 key={`h${i}`}>{sent}</h3>); return; }
    const kind = s.li ? "ul" : "p";
    if (!block || block.kind !== kind || (kind === "p" && s.p)) {
      block = { kind, items: [], first: kind === "p" && first };
      if (kind === "p") first = false;
      out.push(block);
    }
    block.items.push(kind === "ul" ? <li key={i}>{sent}</li> : <span key={i}>{sent} </span>);
  });
  return out.map((b, n) => b.kind === "ul" ? <ul key={`b${n}`}>{b.items}</ul> : b.kind === "p" ? <p key={`b${n}`} className={b.first ? "an-first" : ""}>{b.items}</p> : b);
}

// the little window by the word she tapped. The film (news/Numero0.jsx) shows it without "+ Meine Wörter", without "Ganzer
// Satz" until she is told about it (no satz), and clear of Adrián at the bottom (floor, px).
export function Pop({ paper, tap, deck, close, satz, at, add = true, floor = 0 }) {
  const ref = useRef();
  const [added, setAdded] = useState(false);
  const words = split(paper.sentences[tap.s].es).filter((_, k) => k % 2), w = words[tap.k];
  const e = paper.words?.[low(w)]; // [the word as a dictionary lists it, its German]
  const g = glossOf(paper, words, tap.k);
  const known = e && deck.some(d => low(d.es) === low(e[0]) || bare(d.es) === bare(e[0]));
  const waiting = e && (added || waitingWords().some(x => low(x.text) === low(e[0])));
  // below the word, or above when there's no room under it; inside the screen sideways
  useLayoutEffect(() => {
    const el = ref.current, r = tap.el.getBoundingClientRect(), box = at.current.getBoundingClientRect();
    const width = el.offsetWidth, h = el.offsetHeight, edge = 12;
    const left = Math.min(Math.max(edge, r.left + r.width / 2 - width / 2), innerWidth - width - edge);
    const below = r.bottom + h + 14 < innerHeight - floor || r.top - h - 14 < 0;
    el.classList.toggle("above", !below);
    el.style.left = `${left - box.left}px`;
    el.style.top = `${(below ? r.bottom + 10 : r.top - h - 10) - box.top}px`;
    el.style.setProperty("--arrow", `${r.left + r.width / 2 - left}px`);
  });
  return (
    <div ref={ref} className="an-pop" role="dialog" aria-label={w}>
      <div className="an-pop-head">
        <b>{w}</b>
        {e && bare(e[0]) !== low(w) && <span>von {e[0]}</span>}
        <button onClick={close} aria-label="Schließen">✕</button>
      </div>
      {e ? <p className="an-means">{e[1]}</p> : !g && <p className="an-means none">Nicht im Wörterbuch.</p>}
      {known && <p className="an-known">✓ Schon in deinen Karten</p>}
      {g && <div className="an-gnote"><small>Glosario: {g.es}</small>{g.de}: {g.text.de}</div>}
      {tap.satz && <div className="an-satz"><small>Der ganze Satz</small>{paper.sentences[tap.s].de}</div>}
      <div className="an-acts">
        {satz && !tap.satz && <button onClick={satz}>Ganzer Satz</button>}
        {add && e && !known && (waiting
          ? <button className="done" disabled>✓ Kommt morgen</button>
          : <button onClick={() => { addWord(e[0], new Date().toLocaleDateString("sv")); setAdded(true); }}>+ Meine Wörter</button>)}
      </div>
    </div>
  );
}

function Puzzle({ questions }) {
  const [chosen, setChosen] = useState({});
  return (
    <section className="an-puzzle">
      <h3>Pasatiempos</h3>
      <p className="an-hint">Drei Fragen zum Artikel</p>
      {questions.map((q, i) => (
        <div key={i} className="an-q">
          <p><b>{i + 1}</b>{q.es}</p>
          <small>{q.de}</small>
          <div className="an-opts">
            {q.options.map(o => (
              <button key={o} disabled={chosen[i] != null}
                className={chosen[i] == null ? "" : o === q.answer ? "ok" : o === chosen[i] ? "no" : ""}
                onClick={() => setChosen({ ...chosen, [i]: o })}>{o}</button>
            ))}
          </div>
        </div>
      ))}
    </section>
  );
}

// all the articles, the newest first and largest; "Neu" on those newer than the newest she had opened when she came in
function Hemeroteca({ papers, open }) {
  const [was] = useState(seen);
  return (
    <article className="an-paper">
      <div className="an-mast">El Andén</div>
      <Strap day={papers.at(-1).day} />
      <h2 className="an-index-title">Hemeroteca</h2>
      <p className="an-hint">Alle Artikel, die neuesten zuerst. Tipp auf einen, um ihn zu lesen.</p>
      <ol className="an-index">
        {[...papers].reverse().map(p => (
          <li key={p.url}>
            <button onClick={() => open(p)}>
              <small>{dateline(p.day)}{p.day > was && <i>Neu</i>}</small>
              <span className="an-sect">{p.category}</span>
              <b>{p.title}</b>
              <span>{p.de}</span>
            </button>
          </li>
        ))}
      </ol>
      <p className="an-credit">Die Artikel kommen von Spanish in Levels (Nivel 1, die leichtesten) und Planeta Fácil, hier mit Übersetzung.</p>
    </article>
  );
}

export default function Anden({ papers, first, deck, done }) {
  const [paper, setPaper] = useState(first ?? null); // null: the Hemeroteca
  const [tap, setTap] = useState(null); // { s: sentence, k: word in it, el, satz }
  const at = useRef();
  useEffect(() => { if (paper) markRead(paper); }, [paper]);
  const go = p => { setTap(null); setPaper(p); scrollTo(0, 0); };
  const all = <button className="an-all" onClick={() => go(null)}>Alle Artikel</button>;
  if (!paper) return <div className="screen an-read"><Top done={done} /><Hemeroteca papers={papers} open={go} /></div>;
  const click = ev => {
    const w = ev.target.closest(".an-w");
    if (w) {
      const s = +w.dataset.s, k = +w.dataset.k;
      setTap(tap?.s === s && tap.k === k ? null : { s, k, el: w });
    } else if (tap && !ev.target.closest(".an-pop")) setTap(null);
  };
  return (
    <div className="screen an-read" ref={at} onClick={click}>
      <Top done={done}>{papers.length > 1 && all}</Top>
      <article className="an-paper">
        <div className="an-mast">El Andén</div>
        <Strap day={paper.day} />
        <span className="an-sect">{paper.category}</span>
        <h1>{paper.title}</h1>
        <p className="an-dek">{paper.de}</p>
        <p className="an-hint">Tipp auf ein Wort: ein Fenster sagt dir, was es heißt, und auf Wunsch den ganzen Satz.</p>
        <div className="an-body"><Body paper={paper} tap={tap} /></div>
        {paper.new.length > 0 && <section className="an-gloss">
          <h3>Glosario</h3>
          <dl>{paper.new.map(g => <div key={g.es}><dt>{g.es}</dt><dd>{g.text.es}<span className="hand">{g.de}</span></dd></div>)}</dl>
        </section>}
        <Puzzle key={paper.url} questions={paper.questions} />
        {papers.length > 1 && <div className="an-more-papers">{all}</div>}
        <p className="an-credit">Dieser Artikel kommt von <a href={paper.url} target="_blank" rel="noreferrer">{paper.url.includes("spanishinlevels") ? "Spanish in Levels" : "Planeta Fácil"}</a>,
          hier mit Übersetzung.</p>
      </article>
      {tap && <Pop key={`${paper.url} ${tap.s} ${tap.k}`} paper={paper} tap={tap} deck={deck} at={at}
        close={() => setTap(null)} satz={() => setTap({ ...tap, satz: true })} />}
    </div>
  );
}
