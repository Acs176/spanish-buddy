import { useState } from "react";
import { Speak, Top, Orn, speak } from "./App.jsx";
import { Quiz } from "./Postcards.jsx";
import { get, set } from "./store.js";
import Scene, { sceneFor } from "./Scenes.jsx";

// all stories from sync.py, newest first; one is written each day. built from her words plus 3 new ones, which are marked; tap a sentence to hear it and see the German
const bare = es => es.replace(/^(el|la|los|las|un|una)\s+/i, ""); // "el café" is "un café" in the text
const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// red dot on a story newer than the newest one she has opened, and on the game while there is one
// ponytail: one "newest opened" day, not a list; opening the newest also clears older unread ones
const seen = () => get("storySeen", "");
export const storyNew = stories => {
  // first time: only the newest story counts as new, not the whole archive
  if (stories.length && !seen()) set("storySeen", stories.at(-2)?.day ?? " ");
  return (stories.at(-1)?.day ?? "") > seen();
};

export const markRead = st => { if (st.day > seen()) set("storySeen", st.day); };

// the story of the day on the home screen, as a postcard: a picture from its words on the front, its first sentence
// handwritten on the back, a stamp with its day. The whole card is the way in: it floats a little, a handwritten
// "weiterlesen" points on, and a tap lifts and turns it over before the story opens.
// the first sentence whole, so nothing reads as cut off; a long one stops at a word, with "…"
const cut = (s, max = 60) => s.length <= max ? s : s.slice(0, s.lastIndexOf(" ", max)) + " …";

export function StoryCard({ story, read }) {
  const [going, setGoing] = useState(false);
  const day = new Date(story.day + "T12:00");
  const stamp = `${day.getDate()} ${day.toLocaleDateString("es-ES", { month: "short" }).replace(".", "").toUpperCase()}`;
  const open = () => {
    if (going) return;
    setGoing(true);
    setTimeout(() => read(story), matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 450);
  };
  return (
    <button className={`pc ${going ? "going" : ""}`} onClick={open} aria-label={`Geschichte des Tages lesen: ${story.title}`}>
      <span className="pc-front">
        <Scene name={sceneFor(story)} label="" />
        <span className={`pc-title hand ${story.title.length > 20 ? "long" : ""}`}>{story.title}</span>
      </span>
      <span className="pc-back">
        <span className="pc-lines hand">
          {cut(story.sentences[0]?.es ?? "")}
          <span className="pc-more">weiterlesen<svg viewBox="0 0 34 14" width="34" height="14" aria-hidden="true"><path d="M2 8c8-3 17-3 28-1m-6-5 7 5-7 5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg></span>
        </span>
        <span className="pc-post" aria-hidden="true">
          <span className="pc-stamp"><svg viewBox="0 0 24 16" width="28" height="18"><path d="M1 15 8 5l4 5 3-3 8 8Z" fill="#e0b050" /></svg><b>{stamp}</b></span>
          <svg viewBox="0 0 70 30" width="70" height="30"><circle cx="18" cy="15" r="12" fill="none" stroke="currentColor" strokeWidth="1.2" /><path d="M34 8q8-5 16 0t16 0M34 15q8-5 16 0t16 0M34 22q8-5 16 0t16 0" fill="none" stroke="currentColor" strokeWidth="1.2" /></svg>
        </span>
      </span>
    </button>
  );
}

// first: a story opened straight from the home screen; closing it goes back there, not to the list
export default function Stories({ stories, done, first }) {
  const [open, setOpen] = useState(first ?? null);
  if (open) return <Story story={open} done={first ? done : () => setOpen(null)} />;
  const date = day => new Date(day + "T12:00").toLocaleDateString("de-DE", { day: "numeric", month: "long" });
  return (
    <div className="screen">
      <Top done={done} />
      <h2 className="title">Geschichten</h2>
      <p className="sub">Jeden Tag eine neue, von Adrián</p>
      {[...stories].reverse().map(st => (
        <button key={st.day + st.title} className="card item story-item" onClick={() => {
          setOpen(st); window.scrollTo(0, 0);
          markRead(st);
        }}>
          <b>{st.title}</b>
          {st.day > seen() && <i className="dot" />}
          <span className="de">{st.de}</span>
          <small>{date(st.day)} · neu: {st.new.map(n => n.es).join(", ")}</small>
        </button>
      ))}
    </div>
  );
}

function Story({ story, done }) {
  const [open, setOpen] = useState([]);
  const re = new RegExp(`(${story.new.map(n => esc(bare(n.es))).join("|")})`, "gi");
  const mark = es => es.split(re).map((part, i) => i % 2 ? <mark key={i}>{part}</mark> : part); // odd parts are the captured words
  const tap = i => { speak(story.sentences[i].es); setOpen(o => o.includes(i) ? o.filter(x => x !== i) : [...o, i]); };
  return (
    <div className="screen post">
      <Top done={done} />
      <h2 className="title">{story.title}</h2>
      <p className="sub">{story.de}</p>
      <p className="sub small">Nur {story.new.length} neue Wörter, alles andere kennst du schon. 💛</p>
      <section className="paper story" style={{ "--tilt": "-.6deg" }}>
        {story.sentences.map((s, i) => (
          <button key={i} onClick={() => tap(i)} aria-expanded={open.includes(i)}>
            {mark(s.es)}{open.includes(i) && <span>{s.de}</span>}
          </button>
        ))}
        <small>Tipp auf einen Satz: Du hörst ihn und siehst ihn auf Deutsch.</small>
      </section>
      <section className="paper" style={{ "--tilt": ".8deg" }}>
        <h3 className="hand">Neue Wörter</h3>
        <ul className="examples">
          {story.new.map(n => <li key={n.es}><Speak text={n.es} /><div><b>{n.es}</b><span>{n.de}</span></div></li>)}
        </ul>
      </section>
      <Orn />
      <Quiz key={story.day} quiz={story.questions} style={{ "--tilt": "-.8deg" }} retry="¡Casi! Lies die Geschichte nochmal und versuch's gleich wieder." />
    </div>
  );
}
