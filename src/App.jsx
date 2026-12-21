import { useEffect, useMemo, useRef, useState } from "react";
import Mascot from "./Adrian.jsx";
import Angela from "./Angela.jsx";
import Postcards, { hasUnread } from "./Postcards.jsx";
import Verbs, { kilnReady, verbCount } from "./Verbs.jsx";
import VerbCards, { verbCardsWaiting } from "./VerbCards.jsx";
import Stories, { storyNew } from "./Story.jsx";
import Anden, { paperNew, PaperFront } from "./Anden.jsx";
import Posesivos from "./Posesivos.jsx";
import Mosaic, { MILESTONES, reached, unseen, Unlock, Trophies } from "./Mosaic.jsx";
import { Welcome, Film, Tour, NEWS, nextNews, opening, markSeen } from "./Welcome.jsx";
import { play, soundOn, setSound } from "./sound.js";
import { startMusic, stopMusic, musicOn, setMusic, rasgueo } from "./music.js";
import { schedule, pickNext, dueCount, wait, stage, fromLeitner, check, difficulty, pickHard, miss, knownCard, GOAL, doneToday, nextNew, today, LAGE, lageNext } from "./srs.js";
import Basics from "./Basics.jsx";
import { Ticket, routeFor, trip } from "./Ticket.jsx";
import { Arrival, Passport, PassportPeek } from "./Passport.jsx";
import { stampDay, loadDiary } from "./diary.js";
import { Halt, Report } from "./Trip.jsx";
import { get, set, logAnswer, addWord, waitingWords, auth, call, connect, pending, onPending, flush, restored, cachedData, fetchData, backupText } from "./store.js";

// ---------- helpers ----------
const shuffle = a => [...a].sort(() => Math.random() - 0.5); // ponytail: biased shuffle, fine for 4 options
const pick = (arr, n, not) => shuffle(arr.filter(x => x !== not)).slice(0, n);

// progress: { word-id: card }, scheduled by srs.js. The old Leitner "progress" key is converted once.
// Everything here is saved through store.js: on the phone, and on the server once there is a connection.
const load = () => get("cards") || fromLeitner(get("progress", {}));
const save = p => set("cards", p);
// Üben mistakes per word id, see miss() in srs.js
// basic words she said she doesn't know yet (Basics.jsx): they join the deck as normal new cards
const loadUnknown = () => get("basicsNew", []);
const loadMisses = () => get("misses", {});

// backup = all of her keys as one line of text, so new keys are included without touching this
async function backup() {
  const text = backupText();
  try { await navigator.share({ title: "Spanisch-Backup", text }); }
  catch (e) {
    if (e.name === "AbortError") return; // closed the share sheet
    await navigator.clipboard.writeText(text);
    alert("Backup kopiert. Speicher es z. B. in Notizen.");
  }
}
function restore() {
  const text = prompt("Backup hier einfügen:");
  if (!text) return;
  try {
    const data = JSON.parse(text);
    JSON.parse(data.cards); // throws unless there is progress in it
    if (!confirm("Aktuellen Fortschritt durch das Backup ersetzen?")) return;
    Object.entries(data).forEach(([k, v]) => localStorage.setItem(k, v));
    restored(); // the restored progress is the newest: it goes to the server too
    location.reload();
  } catch { alert("Das ist kein gültiges Backup."); }
}

// notifications: she turns them on here and the subscription goes to the server (POST /api/subscriptions), which
// pushes "Morgen lernst du…" when a new word arrives. KEY's private half is in the server's /etc/spanish-buddy.env.
const KEY = "BJvxbb3jG83tIPDC6MRVbuTyoieXgScH6VezXfCxOD_3hDDc6cxM9hQ4CQdwwv-bNX9jHuqmENYP5l0_doDR9-Q";
// iOS only allows subscribe() straight from a tap, with no await before it: so the worker is looked up ahead of time.
let worker;
navigator.serviceWorker?.ready.then(r => worker = r);
const KEY_BYTES = Uint8Array.from(atob(KEY.replace(/-/g, "+").replace(/_/g, "/")), c => c.charCodeAt(0));
function subscribe() {
  if (!worker || !("PushManager" in window)) return Promise.reject(new Error("Das geht nur in der App auf dem Home-Bildschirm. Öffne sie von dort und versuch es nochmal."));
  return worker.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: KEY_BYTES }) // same key: returns the existing one
    .then(sub => call("/subscriptions", { method: "POST", body: JSON.stringify(sub) }), e => {
      throw Notification.permission === "denied" ? new Error("Ohne Erlaubnis keine Nachrichten. Du kannst sie in den iPhone-Einstellungen bei „Adrián“ erlauben.") : e;
    });
}

// text -> mp3: Adrián's own voice (on Pages, "audio/…"), or else Azure's (on the server, a full URL); both come in
// the map from /api/data. A text without one stays silent: no browser voice.
let audio = {}, playing;
export const hasVoice = text => !!audio[text];

export function speak(text) {
  playing?.pause();
  const src = audio[text];
  if (!src) return;
  playing = new Audio(/^https?:/.test(src) ? src : import.meta.env.BASE_URL + src);
  playing.crossOrigin = "anonymous"; // the server's are on another host: a cors request, so the offline cache can keep them
  playing.play().catch(() => {});
  return playing;
}

export const Speak = ({ text }) => hasVoice(text) && (
  <button className="speak" onClick={e => { e.stopPropagation(); speak(text); }} aria-label="Anhören">
    <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6.5 9H3.5v6h3L11 19Z" fill="currentColor" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>
  </button>
);

function greeting(now) {
  const h = now.getHours();
  return h < 13 ? "¡Buenos días!" : h < 21 ? "¡Buenas tardes!" : "¡Buenas noches!";
}

// re-renders every minute so the date and greeting follow the clock (also after the PWA sat in the background)
function useNow() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => { const t = setInterval(() => setNow(new Date()), 6e4); return () => clearInterval(t); }, []);
  return now;
}

const localDay = d => d.toLocaleDateString("sv"); // "sv" formats as YYYY-MM-DD, in local time

// ---------- app ----------
export default function App() {
  const [words, setWords] = useState(null);
  const [stories, setStories] = useState([]);
  const [progress, setProgress] = useState(load);
  // in development, ?screen=arrival (or passport…) opens that screen straight away
  const [screen, setScreen] = useState(() => import.meta.env.DEV && new URLSearchParams(location.search).get("screen") || "home");
  const [unknownBasics, setUnknown] = useState(loadUnknown);
  const [sweep, setSweep] = useState("auto"); // the Kennst-du-die-schon screen: auto (when there are basics to sort), on, off
  const [splashing, setSplashing] = useState(true);
  const [papers, setPapers] = useState([]); // El Andén's articles, oldest first (Anden.jsx)
  const [paper, setPaper] = useState(null); // the one opened from the home screen
  // an announcement she hasn't seen (Welcome.jsx): the envelope (and its letter, if any) first, then its tour over the home screen
  const [news, setNews] = useState(() => opening(nextNews()));
  // ponytail: mock splash, a fixed 2 s. Drop the timer once there is real loading to wait for.
  useEffect(() => { const t = setTimeout(() => setSplashing(false), 2000); return () => clearTimeout(t); }, []);
  // asks the browser not to clear our storage when the phone runs low on space
  useEffect(() => { navigator.storage?.persist?.(); }, []);

  // the copy from last time right away (offline too), then the server's when it answers
  useEffect(() => {
    const show = d => { audio = d.audio ?? {}; setStories(d.stories ?? []); setPapers(d.news ?? []); setWords(d.words); };
    const cached = cachedData();
    if (cached) show(cached);
    fetchData().then(show, () => cached || setWords([]));
  }, []);

  const review = (id, card) => setProgress(prev => {
    const next = { ...prev, [id]: card };
    save(next);
    return next;
  });

  if (!words || splashing) return (
    <div className="screen center splash">
      <Mascot mood="idle" size={150} say="¡Un momento!" />
      <div className="loadbar" role="progressbar" aria-label="Laden"><i /></div>
    </div>
  );
  if (!words.length) return <div className="screen center"><Mascot mood="sad" say="Keine Wörter gefunden… Internet an?" /></div>;

  const seen = () => { markSeen(news.n); setNews(opening(nextNews())); };
  const afterFilm = () => news.n.steps ? setNews({ ...news, stage: "tour" }) : seen();
  if (news?.stage === "letter") return <Welcome key={news.n.id} news={news.n} done={() => news.n.film ? setNews({ ...news, stage: "film" }) : afterFilm()} />;

  // basic words wait outside the deck until she has said whether she knows them
  const deck = words.filter(w => !w.basic || progress[w.id] || unknownBasics.includes(w.id));
  const unsorted = words.filter(w => !deck.includes(w));
  if (sweep === "on" || (sweep === "auto" && unsorted.length && !news && screen === "home")) return (
    <Basics words={unsorted} done={() => setSweep("off")}
      known={ids => { setSweep("on"); setProgress(prev => {
        const next = { ...prev };
        for (const id of ids) { next[id] = knownCard(); next[id + ":p"] = knownCard(); }
        save(next);
        return next;
      }); }}
      unknown={ids => { setSweep("on"); setUnknown(prev => { const next = [...prev, ...ids]; set("basicsNew", next); return next; }); }} />
  );

  const home = () => setScreen("home");
  const replay = () => { setScreen("home"); setNews({ n: NEWS[0], stage: "letter" }); };
  const arrive = () => setScreen("arrival");
  const homeScreen = calm => <Home words={deck} progress={progress} go={setScreen} stories={stories} papers={papers} calm={calm}
    read={p => { setPaper(p); setScreen("paper"); window.scrollTo(0, 0); }} />;
  if (news?.stage === "film") return <Film key={news.n.id} load={news.n.film} done={afterFilm} home={homeScreen(true)} />;
  // the tour, over the screen its step is on
  if (news?.stage === "tour") {
    const at = news.at ?? 0, on = news.n.steps[at][2]?.on;
    return <>
      {on === "passport" ? <Passport done={home} /> : homeScreen(true)}
      <Tour key={news.n.id} steps={news.n.steps} i={at} go={i => setNews({ ...news, at: i })} done={() => { scrollTo(0, 0); seen(); }} />
    </>;
  }
  if (screen === "cards") return <TopicWall words={deck} progress={progress} review={review} done={home} arrive={arrive} />;
  if (screen === "ride") return <Flashcards words={deck} all={deck} progress={progress} review={review} done={home} arrive={arrive} />;
  if (screen === "arrival") return <Arrival day={today()} done={home} passport={() => setScreen("passport")} />;
  if (screen === "passport") return <Passport done={home} />;
  if (screen === "practice") return <Practice words={deck} progress={progress} done={home} />;
  if (screen === "post") return <Postcards done={home} />;
  if (screen === "verbs") return <Verbs done={home} />;
  if (screen === "verbcards") return <VerbCards done={home} />;
  if (screen === "posesivos") return <Posesivos words={deck} done={home} />;
  if (screen === "story") return <Stories stories={stories} done={home} />;
  if (screen === "paper") return <Anden papers={papers} first={paper} deck={deck} done={() => { setPaper(null); home(); }} />;
  if (screen === "settings") return <Settings done={home} replay={replay} />;
  if (screen === "trophies") return <Trophies learned={countLearned(deck, progress).learned} done={home} />;
  if (screen === "list") return <WordList words={deck} progress={progress} done={home} />;
  return homeScreen(false);
}

// ---------- home ----------
// words graduated out of the learning steps, plus the verb forms she has (¿Quién? or Verbkarten, see verbWords)
const countLearned = (words, progress) => ({ learned: words.filter(w => progress[w.id]?.st === "review").length + verbCount() });
export const Orn = () => (
  <div className="orn" aria-hidden="true">
    <i />
    <svg viewBox="0 0 24 24" width="20" height="20">
      <g fill="#2f4f9d">{[0, 90, 180, 270].map(r => <ellipse key={r} cx="12" cy="6.5" rx="3" ry="5.5" transform={`rotate(${r} 12 12)`} />)}</g>
      <circle cx="12" cy="12" r="2.6" fill="#c4572f" /><circle cx="12" cy="12" r=".9" fill="#e0b050" />
    </svg>
    <i />
  </div>
);
const Entry = ({ w }) => (
  <div className="entry">
    <p><i>{POS[w.type] || w.type}</i> <b>1.</b> {w.de}</p>
    <p className="note"><i>Hinweis.</i> {w.tip}</p>
  </div>
);
// five little azulejo flowers instead of stars: one per Leitner box reached
const Bloom = ({ n }) => (
  <span className="bloom" role="img" aria-label={`Stufe ${n} von 5`}>
    {[0, 1, 2, 3, 4].map(i => (
      <svg key={i} viewBox="0 0 24 24" width="15" height="15" aria-hidden="true">
        <g fill={i < n ? "#2f4f9d" : "#dfe5f1"}>{[0, 90, 180, 270].map(r => <ellipse key={r} cx="12" cy="6.5" rx="3.4" ry="5.5" transform={`rotate(${r} 12 12)`} />)}</g>
        <circle cx="12" cy="12" r="2.8" fill={i < n ? "#c4572f" : "#c9d2e6"} />
      </svg>
    ))}
  </span>
);
const Seal = ({ top = "Wort", bottom = "des Tages" }) => <div className="seal" aria-label={`${top} ${bottom}`}><span>{top}<br />{bottom}</span></div>;
const Stamp = ({ now }) => (
  <time className="stamp" dateTime={localDay(now)}>
    <span>{now.toLocaleDateString("de-DE", { month: "short" })}</span>
    <b>{now.getDate()}</b>
  </time>
);
const WordFace = ({ w }) => <><h1>{w.es} <Speak text={w.es} /></h1><Orn /><Entry w={w} /></>;
// several words on one day: a stack of cards; swipe the top one off and it slides to the bottom of the stack
function Deck({ words, now }) {
  const [order, setOrder] = useState(() => words.map(w => w.id));
  const [dx, setDx] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [swiped, setSwiped] = useState(false); // the nudge hint plays only until the first swipe
  const drag = useRef(null);
  const down = e => { drag.current = { x: e.clientX, moved: false }; };
  const move = e => {
    const d = drag.current;
    if (!d) return;
    // capture only once it's clearly a swipe, so a plain tap still reaches the speaker button
    if (!d.moved && Math.abs(e.clientX - d.x) > 6) { d.moved = true; setDragging(true); e.currentTarget.setPointerCapture(e.pointerId); }
    if (d.moved) setDx(e.clientX - d.x);
  };
  const up = () => {
    drag.current = null;
    setDragging(false);
    if (Math.abs(dx) < 70) return setDx(0); // not far enough: spring back
    setSwiped(true);
    setDx(Math.sign(dx) * window.innerWidth); // fly off the side…
    setTimeout(() => { setOrder(o => [...o.slice(1), o[0]]); setDx(0); }, 260); // …then tuck under the stack
  };
  return (
    <div className="deck">
      {words.map(w => {
        const k = order.indexOf(w.id);
        const style = k === 0
          ? { transform: `translateX(${dx}px) rotate(${dx / 16}deg)`, transition: dragging ? "none" : undefined }
          : { transform: `translateX(${Math.min(k, 2) * 12}px) scale(${1 - Math.min(k, 2) * .06})`, opacity: k > 2 ? 0 : 1 };
        return (
          <section key={w.id} className={`card wotd ${k === 0 ? "uppermost" : ""} ${k === 0 && !swiped ? "nudge" : ""}`} style={{ ...style, zIndex: words.length - k }}
            aria-hidden={k > 0} onPointerDown={k === 0 ? down : undefined} onPointerMove={k === 0 ? move : undefined}
            onPointerUp={k === 0 ? up : undefined} onPointerCancel={k === 0 ? up : undefined}>
            {k === 0 && <><Seal /><Stamp now={now} /></>}
            <WordFace w={w} />
          </section>
        );
      })}
    </div>
  );
}
const POS = { adjective: "Adjektiv", adverb: "Adverb", expression: "Ausdruck", noun: "Nomen", verb: "Verb", other: "Wort" };
// the sheet behind the Spiele tab: screen, name, what it is, icon
const GAMES = [
  ["practice", "Üben", "Lücken, Hören, Schreiben", <><path d="M12 1.5 14.4 14H9.6Z" fill="#2f4f9d" /><path d="M6.5 14h11v2.2h-11Z" fill="#e0b050" /><path d="M11 16.2h2V21h-2Z" fill="#2f4f9d" stroke="none" /><circle cx="12" cy="22" r="1.4" fill="#c4572f" stroke="none" /></>],
  // an open book, a red ribbon bookmark
  ["story", "Geschichten", "Jeden Tag eine neue", <><path d="M12 6C9.5 4.3 6.5 4 3 4.5v14c3.5-.5 6.5-.2 9 1.5 2.5-1.7 5.5-2 9-1.5v-14C17.5 4 14.5 4.3 12 6Z" fill="#fffdf8" /><path d="M12 6v14" /><path d="M15.5 4.6v6l1.5-1.3 1.5 1.3V4.5" fill="#c4572f" stroke="none" /><path d="M5.5 8.5c1.8-.2 3.5 0 4.5.6M5.5 11.5c1.8-.2 3.5 0 4.5.6" stroke="#e0b050" /></>],
  // a folded newspaper, its masthead and a red section band
  ["paper", "El Andén", "Nachrichten auf Spanisch", <><path d="M4 4.5h13.5v15H5.5A1.5 1.5 0 0 1 4 18Z" fill="#fffdf8" /><path d="M17.5 8H20v10a1.5 1.5 0 0 1-3 0" fill="#fffdf8" /><path d="M6.5 7.5h8.5" strokeWidth="2.2" /><path d="M6.5 10.5h5" stroke="#c4572f" strokeWidth="2.2" /><path d="M6.5 13.5h8.5M6.5 16.5h8.5" stroke="#a9b9de" /></>],
  ["verbs", "¿Quién?", "Verben: wer macht was?", <><g fill="#2f4f9d" stroke="none">{[0, 60, 120, 180, 240, 300].map(r => <ellipse key={r} cx="12" cy="6.5" rx="2.6" ry="4.6" transform={`rotate(${r} 12 12)`} />)}</g><circle cx="12" cy="12" r="2.4" fill="#e0b050" stroke="none" /><circle cx="12" cy="12" r="1" fill="#c4572f" stroke="none" /></>],
  // a key falling, two raindrops beside it
  ["posesivos", "¿De quién es?", "mi, tu, su… mío, tuyo…", <><circle cx="9" cy="9" r="4.5" fill="#e0b050" /><circle cx="9" cy="9" r="1.5" fill="#fffdf8" /><path d="M12.2 12.2 20 20M16.5 16.5l-2 2M18.5 18.5l-1.5 1.5" /><path d="M19 3.5c-1 1.5-1.5 2.3-1.5 3a1.5 1.5 0 0 0 3 0c0-.7-.5-1.5-1.5-3ZM5 15.5c-.8 1.2-1.2 1.9-1.2 2.4a1.2 1.2 0 0 0 2.4 0c0-.5-.4-1.2-1.2-2.4Z" fill="#2f4f9d" stroke="none" /></>],
];
export function Home({ words, progress, go, stories, papers, calm, read }) {
  const now = useNow();
  useEffect(() => { startMusic("casual"); return stopMusic; }, []);
  const [games, setGames] = useState(false);
  const fresh = { story: storyNew(stories), paper: paperNew(papers), verbs: kilnReady() }; // something new inside: a red dot on the game and on Spiele
  // words usually arrive late in the evening, so a word received on day D is the word of the day on D+1
  const yesterday = new Date(now); yesterday.setDate(now.getDate() - 1); // setDate, not now - DAY: DST days aren't 24h
  const wotds = words.filter(w => w.added === localDay(yesterday)); // a message can teach several
  const wotd = wotds[0];
  // no word from Adrián today: the card is never empty. El Andén while there is news she hasn't opened, then the next
  // word waiting in her deck, and only when both are done a quiet line.
  const paper = !wotd && fresh.paper ? papers.at(-1) : null;
  const next = !wotd && !paper ? nextNew(words, progress) : null;
  const due = dueCount(words, progress);
  const { learned } = countLearned(words, progress);
  const toNext = (MILESTONES[reached(learned)] ?? learned) - learned;
  const from = MILESTONES[reached(learned) - 1] ?? 0, to = MILESTONES[reached(learned)];
  const toPattern = to ? (learned - from) / (to - from) : 1; // how far along to the next pattern, 0..1
  const [unlock, setUnlock] = useState(() => unseen(learned)); // a new milestone on the tile: its unlock screen, once
  const [talking, setTalking] = useState(false);
  const poke = () => {
    const a = speak("Adrián");
    setTalking(true);
    if (a) a.onended = a.onpause = () => playing === a && setTalking(false); // a re-poke pauses the old clip, keep talking
    else setTimeout(() => setTalking(false), 800);
  };
  return (
    <div className="screen home">
      <button className="mailbox" onClick={() => go("post")} aria-label={`Postkarten${hasUnread() ? ", neue Post" : ""}`}>
        {/* an airmail envelope with a wax seal, like the postcards inside */}
        <svg viewBox="0 0 24 24" width="34" height="34" fill="none" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="2" y="5" width="20" height="14" rx="1.8" fill="#fffdf8" stroke="#2f4f9d" strokeWidth="1.6" />
          <rect x="3.9" y="6.9" width="16.2" height="10.2" rx=".6" stroke="#c4572f" strokeWidth="1.3" strokeDasharray="2 2" />
          <rect x="3.9" y="6.9" width="16.2" height="10.2" rx=".6" stroke="#2f4f9d" strokeWidth="1.3" strokeDasharray="2 2" strokeDashoffset="2" />
          <path d="M2.8 6 12 12.6 21.2 6" stroke="#2f4f9d" strokeWidth="1.6" />
          <circle cx="12" cy="12.6" r="2.6" fill="#c4572f" />
          <circle cx="12" cy="12.6" r="1" fill="#e0b050" />
        </svg>
        {hasUnread() && <i />}
      </button>
      <button className="gear" onClick={() => go("settings")} aria-label="Einstellungen">
        {/* an azulejo-blue cog with the tile's gold and red centre */}
        <svg viewBox="0 0 24 24" width="30" height="30" aria-hidden="true">
          <g fill="#2f4f9d">
            {[0, 45, 90, 135, 180, 225, 270, 315].map(r => <rect key={r} x="10.2" y="1.6" width="3.6" height="5" rx="1.1" transform={`rotate(${r} 12 12)`} />)}
            <circle cx="12" cy="12" r="7.2" />
          </g>
          <circle cx="12" cy="12" r="3.4" fill="#e0b050" />
          <circle cx="12" cy="12" r="1.3" fill="#c4572f" />
        </svg>
      </button>
      <Mascot mood={talking ? "talk" : "idle"} size={104} say={greeting(now)} onPoke={poke} />
      {wotds.length > 1 ? <Deck words={wotds} now={now} />
        : wotd ? <section className="card wotd"><Seal /><Stamp now={now} /><WordFace w={wotd} /></section>
        : paper ? <PaperFront paper={paper} open={read} />
        : next ? <section className="card wotd"><Seal top="Neu" bottom="für dich" /><Stamp now={now} /><WordFace w={next} /></section>
        : <section className="card wotd empty">
          <Stamp now={now} />
          <h1>¡Todo al día!</h1>
          <Orn />
          <p className="entry">Alle deine Wörter sind schon in den Karteikarten. Das nächste kommt bald von Adrián. 💛</p>
        </section>}
      <div className="progress">
        {/* the tile, and under it a hairline of the way to its next pattern: words learned / words for the next one */}
        <button className="trophy-door" onClick={() => go("trophies")}
          aria-label={`Trophäenraum öffnen. ${learned} Wörter gelernt${toNext > 0 ? `, noch ${toNext} bis zum nächsten Muster` : ""}`}>
          <Mosaic learned={learned} size={104} />
          <span className="door-next" style={{ "--p": toPattern }} aria-hidden="true">
            <i />
            <span><b>{learned}</b>{to && <small>/{to}</small>}</span>
          </span>
        </button>
        {/* today's goal as a train ticket, never the whole backlog: srs.js holds the rest back for the coming days */}
        {/* her passport is tucked behind it, her streak in gold on its corner */}
        <div className="ticketwrap">
          <PassportPeek open={() => go("passport")} />
          <Ticket route={routeFor()} t={trip(words, progress)} onClick={() => go("ride")} />
        </div>
      </div>
      <nav className="tabs">
        {[
          // baraja española: a fanned deck, espadas, copas
          ["cards", "Karteikarten", <><rect x="6.5" y="4" width="11" height="16" rx="1.6" transform="rotate(-15 12 21)" fill="#dfe5f1" /><rect x="6.5" y="4" width="11" height="16" rx="1.6" transform="rotate(15 12 21)" fill="#f4d9cd" /><rect x="6.5" y="4" width="11" height="16" rx="1.6" fill="#fffdf8" /><circle cx="12" cy="12" r="3.4" fill="#e0b050" /><circle cx="12" cy="12" r="1.2" fill="#c4572f" stroke="none" /></>, due],
          // a verb's present on a card: the people, and their endings in red
          ["verbcards", "Verben", <><rect x="4.5" y="3" width="15" height="18" rx="1.6" fill="#fffdf8" /><path d="M8 8h4.5M8 12h4.5M8 16h4.5" /><path d="M14.5 8h2M14.5 12h2M14.5 16h2" stroke="#c4572f" strokeWidth="2.2" /></>],
          // a die, opens the sheet of games
          ["games", "Spiele", <><rect x="4" y="4" width="16" height="16" rx="3" fill="#fffdf8" /><g fill="#c4572f" stroke="none"><circle cx="8.5" cy="8.5" r="1.6" /><circle cx="15.5" cy="15.5" r="1.6" /></g><circle cx="12" cy="12" r="1.6" fill="#e0b050" stroke="none" /><g fill="#2f4f9d" stroke="none"><circle cx="15.5" cy="8.5" r="1.6" /><circle cx="8.5" cy="15.5" r="1.6" /></g></>],
          ["list", "Alle Wörter", <><path d="M5.5 3h13c0 7-2.4 10.5-6.5 10.5S5.5 10 5.5 3Z" fill="#e0b050" /><path d="M12 13.5V19M8 21h8" /></>],
        ].map(([id, label, icon, n]) => (
          <button key={id} onClick={() => id === "games" ? setGames(true) : go(id)} aria-haspopup={id === "games" ? "dialog" : undefined}>
            <svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
            <span>{label}</span>
            {n > 0 && <i>{n}</i>}
            {(id === "games" ? Object.values(fresh).some(Boolean) : id === "verbcards" && verbCardsWaiting()) && <i className="dot" />}
          </button>
        ))}
      </nav>
      {unlock > 0 && !calm && <Unlock key={unlock} k={unlock} learned={learned} done={() => setUnlock(unseen(learned))} />}
      <div className={`sheet-bg ${games ? "open" : ""}`} onClick={() => setGames(false)} />
      <div className={`sheet ${games ? "open" : ""}`} role="dialog" aria-label="Spiele">
        <i className="grip" aria-hidden="true" />
        <h2 className="title">Spiele</h2>
        <div className="games">
          {GAMES.filter(([id]) => (id !== "story" || stories.length) && (id !== "paper" || papers.length)).map(([id, label, sub, icon]) => (
            <button key={id} onClick={() => go(id)}>
              <svg viewBox="0 0 24 24" width="48" height="48" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{icon}</svg>
              <b>{label}</b>
              <small>{sub}</small>
              {fresh[id] && <i className="dot" />}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

// Adrián guides (prompts, greetings), Angela is the learner and reacts to her answers
export const Duo = ({ adrian = "idle", angela = "idle", say, size = 84 }) => (
  <div className="duo"><Mascot mood={adrian} size={size} say={say} /><Angela mood={angela} size={size} /></div>
);

// children: the screen's own buttons, at the other end from the close one
export const Top = ({ done, progress, children }) => (
  <header className="top">
    <button className="close" onClick={done} aria-label="Schließen">
      <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
    </button>
    {progress != null && <div className="bar"><i style={{ width: `${progress * 100}%` }} /></div>}
    {children}
  </header>
);

// ---------- flashcards ----------
// one side of a flashcard. The content scrolls inside the frame, so the frame stays put; id: a new card starts at the top
export const Face = ({ side, id, children }) => (
  <div className={`face ${side} card`}><div key={id} className="scroll">{children}</div></div>
);

// today's ticket above the cards (Ticket.jsx): its train moves on with every card that counts towards the goal.
// all: her whole deck, so a topic's round shows the same train as "Alles mischen".
// folded: while she reads the back of a card the ticket folds into the strip next to the close button, to leave it the room
function RidePanel({ all, cards, folded }) {
  const t = trip(all, cards);
  const most = useRef(0);
  most.current = Math.max(most.current, t.arrived ? 1 : t.pos); // within a round the train never rolls back
  return <Ticket route={routeFor()} t={t} pos={most.current} wide folded={folded} />;
}

// The ride goes in two legs (Lagen, srs.js lageNext): a leg is over when every card in it is back on another day, so a
// card answered Nochmal comes back until she knows it. The first leg ends at the halfway stop (Trip.jsx Halt), LAGE cards
// into the day; the second runs to the end of the line, the goal, where the stamp is. Then the punched ticket (Report).
function Flashcards({ words, all, progress, review, done, arrive }) {
  const [it, setIt] = useState(() => pickNext(words, progress)); // the card on screen stays put while you look at it
  const [answered, setAnswered] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [back, setBack] = useState(null); // the word on the back: it keeps the old one while the card turns back, so the next answer isn't spoiled
  const [mood, setMood] = useState("idle");
  const [start] = useState(() => ({ at: Date.now(), first: Math.max(0, LAGE - doneToday(progress)) })); // first: the halfway stop, in cards
  const [leg, setLeg] = useState(() => start.first ? 1 : 2); // already past the halfway stop today: one leg to the end
  const [lage, setLage] = useState([]); // the keys of the cards in this leg
  const [log, setLog] = useState([]);   // every answer: { w, key, r, before, after }
  const [phase, setPhase] = useState("ride"); // ride, halt, report
  const route = routeFor();
  // after the ticket: the day's stamp goes in her passport (Passport.jsx), once a day, if the train arrived
  const finish = () => {
    const t = trip(all ?? words, progress);
    if (t.arrived && arrive && stampDay(today(), route, t.done)) return arrive();
    done();
  };
  // the same place in both layouts below, so the train keeps going when the last card is done
  const head = <><Top done={done} /><RidePanel all={all ?? words} cards={progress} folded={flipped} /></>;

  if (phase === "halt") return <Halt route={route} log={log} left={trip(all ?? words, progress).left}
    go={() => { setIt(pickNext(words, progress)); setPhase("ride"); }} leave={() => setPhase("report")} />;
  if (phase === "report") {
    const arrived = trip(all ?? words, progress).arrived; // not arrived: she got off at the halfway stop
    return <Report log={log} start={start.at} route={route} arrived={arrived} stamp={arrived && !loadDiary()[today()]} next={finish} />;
  }

  if (!it) return (
    <div className="screen center">
      {head}
      <Duo adrian="happy" angela="happy" say={!answered ? "Heute ist nichts mehr fällig. ¡Hasta mañana!" : doneToday(progress) >= GOAL ? "¡Tagesziel geschafft! ¡Hasta mañana!" : "¡Genial! Alles wiederholt!"} />
      <button className="btn primary" onClick={done}>Weiter</button>
    </div>
  );

  const w = it.w, b = back ?? w, now = Date.now(), card = progress[it.key];
  const answer = rating => {
    const next = schedule(card, rating, now);
    review(it.key, next);
    logAnswer({ word: w.id, mode: "cards", dir: it.dir === "prod" ? "p" : "r", rating });
    if (rating !== 2) play(rating === 1 ? "wrong" : "right");
    setMood(["", "sad", "idle", "happy", "happy"][rating]);
    setFlipped(false);
    setAnswered(n => n + 1);
    setTimeout(() => setMood("idle"), 700);
    setLog(l => [...l, { w, key: it.key, r: rating, before: card, after: next }]);
    const cards = { ...progress, [it.key]: next };
    const keys = lage.includes(it.key) ? lage : [...lage, it.key];
    const nx = lageNext(words, cards, keys, leg === 1 ? start.first : Infinity, now);
    if (nx) { setLage(keys); setIt(nx); return; }
    // the leg is over: every card in it is back another day
    setLage([]);
    if (leg === 1 && pickNext(words, cards, now)) { setLeg(2); setPhase("halt"); return; }
    setIt(null); setPhase("report");
  };

  return (
    <div className="screen ride-screen">
      {head}
      <Duo angela={mood} size={64} />
      <div className={`flip ${flipped ? "flipped" : ""}`} onClick={() => { setFlipped(true); setBack(w); if (!flipped) speak(w.es); }}>
        <Face side="front" id={it.key}>
          {it.dir === "prod" ? <>
            <small>Wie sagt man auf Spanisch…?</small>
            <h1 className="german">{w.de}</h1>
            <p className="pos">{POS[w.type] || w.type}</p>
          </> : <h1>{w.es}</h1>}
          <Orn />
          <small>Tippen zum Umdrehen</small>
        </Face>
        <Face side="back" id={b.id}>
          <h2>{b.es} <Speak text={b.es} /></h2>
          <Orn />
          <Entry w={b} />
          <ul className="examples">
            {b.examples.map(e => <li key={e.es}><Speak text={e.es} /><div><b>{e.es}</b><span>{e.de}</span></div></li>)}
          </ul>
        </Face>
      </div>
      {flipped && (
        <div className="row grades">
          {[["Nochmal", "bad"], ["Schwer", "hard"], ["Gut", "good"], ["Leicht", "easy"]].map(([label, cls], i) => (
            <button key={cls} className={`btn ${cls}`} onClick={() => answer(i + 1)}>
              {label}<small>{wait(schedule(card, i + 1, now), now)}</small>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- topics ----------
// a fixed map of everyday Spanish, A1–B1; topics with no words yet show as empty tiles still waiting for their glaze
export const TOPICS = [
  ["tiempo", "El tiempo", "Zeit", <><circle cx="12" cy="12" r="8.5" fill="#fffdf8" /><path d="M12 7v5l3.5 2" /><circle cx="12" cy="12" r="1.3" fill="#c4572f" stroke="none" /></>],
  ["comida", "La comida", "Essen und Trinken", <><path d="M3.5 11h17a8.5 8.5 0 0 1-17 0Z" fill="#e0b050" /><path d="M9 3.5c-1 1.5 1 2.5 0 4.5M14.5 3.5c-1 1.5 1 2.5 0 4.5" /></>],
  ["lugares", "Los lugares", "Orte und Wege", <><path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11Z" fill="#f4d9cd" /><circle cx="12" cy="10" r="2.4" fill="#c4572f" stroke="none" /></>],
  ["casa", "La casa", "Zuhause", <><path d="M5 10.5V20h14v-9.5" fill="#fffdf8" /><path d="M10 20v-5.5h4V20" fill="#e0b050" /><path d="M3 11.5 12 4l9 7.5" stroke="#c4572f" /></>],
  ["hablar", "Hablar", "Gespräch", <><path d="M4 5h16v10h-9l-4.5 4v-4H4Z" fill="#dfe5f1" /><g fill="#2f4f9d" stroke="none"><circle cx="8.5" cy="10" r="1.1" /><circle cx="12" cy="10" r="1.1" /><circle cx="15.5" cy="10" r="1.1" /></g></>],
  ["preguntas", "Las preguntas", "Fragewörter", <><circle cx="12" cy="12" r="8.5" fill="#f4d9cd" /><path d="M9.5 9.5a2.6 2.6 0 1 1 3.8 2.3c-.9.5-1.3 1-1.3 2" /><circle cx="12" cy="16.8" r="1" fill="#2f4f9d" stroke="none" /></>],
  ["pequenas", "Palabras pequeñas", "Kleine Wörter", <><rect x="3.5" y="9" width="7.5" height="7.5" rx="1.2" fill="#dfe5f1" /><rect x="13" y="9" width="7.5" height="7.5" rx="1.2" fill="#e0b050" /><circle cx="12" cy="12.75" r="1" fill="#c4572f" stroke="none" /></>],
  ["sentimientos", "Sentimientos", "Gefühle", <path d="M12 20s-7.5-4.5-7.5-10A4 4 0 0 1 12 7.5 4 4 0 0 1 19.5 10c0 5.5-7.5 10-7.5 10Z" fill="#f4d9cd" />],
  ["gente", "La gente", "Menschen", <><path d="M3 20a5.5 5.5 0 0 1 11 0Z" fill="#dfe5f1" /><circle cx="8.5" cy="8.5" r="3" fill="#fffdf8" /><path d="M14 20a4 4 0 0 1 7 0Z" fill="#f4d9cd" /><circle cx="17.5" cy="10" r="2.3" fill="#fffdf8" /></>],
  ["viajar", "Viajar", "Reisen", <><rect x="4" y="8" width="16" height="12" rx="2" fill="#e0b050" /><path d="M9 8V5.5h6V8M8 8v12M16 8v12" /></>],
  ["ocio", "Ocio y deporte", "Freizeit", <><path d="M2.5 20 9 9l3.5 5 2.5-4 6.5 10Z" fill="#dfe5f1" /><path d="M7.3 12 9 9l1.8 2.6" stroke="#c4572f" /><circle cx="18" cy="5.5" r="2" fill="#e0b050" stroke="none" /></>],
  ["compras", "De compras", "Einkaufen", <><path d="M5 8h14l-1 12H6Z" fill="#f4d9cd" /><path d="M9 8a3 3 0 0 1 6 0" /></>],
];
const Icon = ({ children, size = 24 }) => (
  <svg viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);

// the Karteikarten tab: all due cards at once, or one tile = one topic; the glaze rises as its words are learned
function TopicWall({ words, progress, review, done, arrive }) {
  const [topic, setTopic] = useState(null);
  if (topic) return <Flashcards words={topic === "all" ? words : words.filter(w => w.topic === topic)} all={words} progress={progress} review={review} done={() => setTopic(null)} arrive={arrive} />;
  const due = dueCount(words, progress);
  return (
    <div className="screen">
      <Top done={done} />
      <h2 className="title">Karteikarten</h2>
      <Orn />
      <button className="btn primary" onClick={() => setTopic("all")}>Alles mischen · {due} für heute</button>
      <div className="wall">
        {TOPICS.map(([id, es, de, icon]) => {
          const ws = words.filter(w => w.topic === id);
          const learned = ws.filter(w => progress[w.id]?.st === "review").length;
          const n = ws.length && dueCount(ws, progress);
          return (
            <button key={id} className="tile" disabled={!ws.length} onClick={() => n ? setTopic(id) : rasgueo()}
              style={{ "--glaze": ws.length ? `${learned / ws.length * 100}%` : "0%" }}>
              <Icon size={40}>{icon}</Icon>
              <b>{es}</b>
              <small>{ws.length ? `${learned} / ${ws.length}` : de}</small>
              {n > 0 && <i>{n}</i>}
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ---------- practice ----------
// sections of Üben, by word type; one shows up once it has enough words for 4 answer options
const SECTIONS = { all: "Alle", verb: "Verben", adjective: "Adjektive", adverb: "Adverbien", noun: "Nomen", expression: "Ausdrücke" };
const sectionsOf = words => Object.keys(SECTIONS).filter(t => t === "all" || words.filter(w => w.type === t).length >= 4);

// 10 words, the ones she finds hardest more often; wrong options come from the same pool, so same word type in a section
function makeQuestions(words, weight) {
  return shuffle(pickHard(words, weight, 10)).map((w, i) => {
    const others = words.filter(o => o !== w);
    const kind = ["cloze", "meaning", hasVoice(w.es) ? "listen" : "meaning", "write"][i % 4]; // a word just in may have no voice yet
    if (kind === "cloze") return {
      kind, w, prompt: "Ergänze den Satz", sentence: w.cloze.es, hint: w.cloze.de,
      answer: w.cloze.answer, options: shuffle([w.cloze.answer, ...w.cloze.distractors ?? w.distractors]),
    };
    if (kind === "meaning") return {
      kind, w, prompt: "Was bedeutet…", big: w.es,
      answer: w.de, options: shuffle([w.de, ...pick(others, 3).map(o => o.de)]),
    };
    if (kind === "write") return { kind, w, prompt: "Schreib es auf Spanisch", big: w.de, answer: w.es, options: [] };
    return {
      kind, w, prompt: "Was hörst du?",
      answer: w.es, options: shuffle([w.es, ...pick(others, 3).map(o => o.es)]),
    };
  });
}

function Practice({ words, progress, done }) {
  const [misses, setMisses] = useState(loadMisses);
  const [section, setSection] = useState("all");
  const questions = (s, m = misses) =>
    makeQuestions(s === "all" ? words : words.filter(w => w.type === s), w => difficulty(w.id, progress, m));
  const [qs, setQs] = useState(() => questions("all"));
  const [i, setI] = useState(0);
  const [chosen, setChosen] = useState(null);
  const [typed, setTyped] = useState("");
  const [res, setRes] = useState(null); // typed answers: "ok" | "accent" | "no"
  const [score, setScore] = useState(0);
  const q = qs[i];

  useEffect(() => { if (q?.kind === "listen") speak(q.answer); }, [q]);
  useEffect(() => { if (!q) play("done"); }, [q]);

  const restart = s => { setSection(s); setQs(questions(s)); setI(0); setScore(0); };
  const sections = sectionsOf(words);
  const chips = sections.length > 1 && (
    <div className="chips" role="group" aria-label="Bereich">
      {sections.map(s => <button key={s} aria-pressed={s === section} onClick={() => restart(s)}>{SECTIONS[s]}</button>)}
    </div>
  );

  if (!q) return (
    <div className="screen center">
      <Top done={done} />
      <Duo adrian={score >= 7 ? "happy" : "idle"} angela={score >= 7 ? "happy" : "idle"} say={`${score} von ${qs.length} richtig! ${score >= 7 ? "¡Olé!" : "¡Ánimo!"}`} />
      {chips}
      <button className="btn primary" onClick={() => restart(section)}>Nochmal üben</button>
      <button className="btn ghost" onClick={done}>Fertig</button>
    </div>
  );

  const write = q.kind === "write";
  const answered = write ? res : chosen;
  const ok = write ? res && res !== "no" : chosen === q.answer; // a missing accent still counts, with a note
  const mark = right => {
    play(right ? "right" : "wrong");
    if (right) setScore(s => s + 1);
    const m = miss(misses, q.w.id, right);
    setMisses(m);
    set("misses", m);
    logAnswer({ word: q.w.id, mode: "practice", kind: q.kind, correct: right });
  };
  const submit = e => {
    e.preventDefault();
    if (res || !typed.trim()) return;
    const r = check(typed, q.answer);
    setRes(r);
    mark(r !== "no");
    speak(q.w.es);
  };
  const choose = o => {
    if (chosen) return;
    setChosen(o);
    mark(o === q.answer);
    speak(q.kind === "cloze" ? q.sentence.replace("___", q.answer) : q.w.es);
  };
  const next = () => { setChosen(null); setTyped(""); setRes(null); setI(i + 1); };

  return (
    <div className="screen">
      <Top done={done} progress={i / qs.length} />
      {i === 0 && !answered && chips}
      <Duo angela={!answered ? "idle" : ok ? "happy" : "sad"} say={q.prompt} />
      <section className="card question">
        {q.kind === "cloze" && <><h2>{q.sentence.split("___").reduce((a, b) => <>{a}<span className="blank">{chosen ? q.answer : "____"}</span>{b}</>)}</h2><small>{q.hint}</small></>}
        {q.kind === "meaning" && <h1>{q.big} <Speak text={q.big} /></h1>}
        {write && <><h1 className="german">{q.big}</h1><small>{POS[q.w.type] || q.w.type}</small></>}
        {q.kind === "listen" && <button className="big-speak" onClick={() => speak(q.answer)} aria-label="Anhören">
          <svg viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M11 5 6.5 9H3.5v6h3L11 19Z" fill="currentColor" /><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13" /></svg>
        </button>}
      </section>
      {write ? (
        <form className="typed" onSubmit={submit}>
          <input value={typed} onChange={e => setTyped(e.target.value)} disabled={!!res} autoFocus lang="es"
            autoCapitalize="off" autoCorrect="off" spellCheck={false} aria-label="Antwort" placeholder="Auf Spanisch schreiben…"
            className={res ? (ok ? "right" : "wrong") : ""} />
          {!res && <>
            <div className="accents">
              {[..."áéíóúñü¿¡"].map(ch => <button type="button" key={ch} onClick={() => setTyped(t => t + ch)}>{ch}</button>)}
            </div>
            <button className="btn primary" disabled={!typed.trim()}>Prüfen</button>
          </>}
        </form>
      ) : (
        <div className="options">
          {q.options.map(o => (
            <button key={o} onClick={() => choose(o)}
              className={`opt ${chosen && o === q.answer ? "right" : ""} ${chosen === o && !ok ? "wrong" : ""}`}>{o}</button>
          ))}
        </div>
      )}
      {answered && (
        <div className={`feedback ${ok ? "good" : "bad"}`}>
          <b>{res === "accent" ? "¡Casi! Mit Akzent:" : ok ? "¡Muy bien!" : "Fast! Richtig ist:"}</b>
          {(res === "accent" || !ok) && <span>{q.answer}</span>}
          <button className="btn" onClick={next}>Weiter</button>
        </div>
      )}
    </div>
  );
}

// ---------- word list ----------
function WordList({ words, progress, done }) {
  const [open, setOpen] = useState(null);
  const [topic, setTopic] = useState(null);
  const list = useMemo(() => words.filter(w => !topic || w.topic === topic).reverse(), [words, topic]);
  // "Alle" first, then only the topics that have words; the short name drops the article: El tiempo -> Tiempo
  const strip = [[null, "Alle", <><rect x="4" y="4" width="7" height="7" rx="1" fill="#dfe5f1" /><rect x="13" y="4" width="7" height="7" rx="1" fill="#e0b050" /><rect x="4" y="13" width="7" height="7" rx="1" fill="#f4d9cd" /><rect x="13" y="13" width="7" height="7" rx="1" fill="#fffdf8" /></>],
    ...TOPICS.filter(([id]) => words.some(w => w.topic === id)).map(([id, es, , icon]) => [id, es.replace(/^(El|La|Los|Las) /, "").replace(/^./, c => c.toUpperCase()), icon])];
  return (
    <div className="screen">
      <Top done={done} />
      <h2 className="title">Alle Wörter</h2>
      <AddWord />
      <div className="strip">
        {strip.map(([id, name, icon]) => (
          <button key={id ?? "all"} aria-pressed={topic === id} onClick={() => setTopic(id)}>
            <Icon size={26}>{icon}</Icon>
            <b>{name}</b>
          </button>
        ))}
      </div>
      <Orn />
      {list.map(w => (
        <section key={w.id} className="card item" onClick={() => setOpen(open === w.id ? null : w.id)}>
          <div className="item-head">
            <div><b>{w.es}</b><span className="de">{w.de}</span></div>
            <Bloom n={stage(progress[w.id])} />
            <Speak text={w.es} />
          </div>
          {open === w.id && <>
            <Orn />
            <Entry w={w} />
            <ul className="examples">
              {w.examples.map(e => <li key={e.es}><Speak text={e.es} /><div><b>{e.es}</b><span>{e.de}</span></div></li>)}
            </ul>
          </>}
        </section>
      ))}
    </div>
  );
}

// ---------- settings ----------
// "Bei Adrián gespeichert": the code connects this phone to the server (store.js). Hers syncs her progress and her words;
// with Adrián's own code only his words go up (his practice stays on his device) and he sees WhatsApp's words too.
function Sync() {
  const [who, setWho] = useState(() => auth()?.role);
  const [n, setN] = useState(pending);
  useEffect(() => onPending(setN), []);
  useEffect(() => { flush(); }, []);
  const enter = async () => {
    const code = prompt("Der Code von Adrián:");
    if (!code?.trim()) return;
    try { setWho(await connect(code)); location.reload(); } // starts over: her progress goes up, the server's comes down
    catch (e) { alert(e.status === 401 ? "Dieser Code stimmt nicht." : "Keine Verbindung. Versuch es mit Internet nochmal."); }
  };
  if (who === "admin") return <section className="card setting"><h3>Adrián-Modus</h3><p>Mit deinem Code: Wörter hinzufügen (unter „Alle Wörter“), auch die von WhatsApp siehst du dort. Dein eigenes Üben bleibt auf diesem Gerät.</p></section>;
  return (
    <section className="card setting">
      <h3>Bei Adrián gespeichert</h3>
      {who === "learner"
        ? <p>{n ? `✓ Verbunden. ${n} ${n === 1 ? "Änderung wartet" : "Änderungen warten"} aufs Internet, dann geht alles von allein zu Adrián.` : "✓ Verbunden. Alles ist bei Adrián gesichert, auch für ein neues Handy."}</p>
        : <p>Im Moment ist dein Fortschritt nur auf diesem Handy. Mit dem Code von Adrián wird er bei ihm gesichert. Was du ohne Internet lernst, kommt später von allein nach.</p>}
      {who !== "learner" && <button className="btn primary" onClick={enter}>Code eingeben</button>}
    </section>
  );
}

// a new word, typed by Angela or Adrián: it goes into the outbox (store.js) and the server makes the card. Offline it waits.
// Below: the last ones typed and how far they got (Adrián also sees WhatsApp's, which come from the Mac's send.py).
function AddWord() {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [items, setItems] = useState([]);
  const [waiting, setWaiting] = useState(waitingWords);
  const refresh = () => { setWaiting(waitingWords()); if (auth()) call("/inbox").then(r => setItems(r.items), () => {}); };
  useEffect(() => {
    if (!open) return;
    refresh();
    const t = setInterval(refresh, 8000); // Claude takes about half a minute
    const off = onPending(refresh);
    return () => { clearInterval(t); off(); };
  }, [open]);
  const submit = e => {
    e.preventDefault();
    if (!text.trim()) return;
    addWord(text, localDay(new Date()));
    flush();
    setText("");
    refresh();
  };
  const state = i => i.status === "new" ? "⏳ Adrián schreibt die Karte…" : i.status === "failed" ? "⚠️ Das hat nicht geklappt" : i.words ? `✓ ${i.words}` : "✓ Hast du schon";
  if (!open) return <button className="btn ghost addword-open" onClick={() => setOpen(true)}>＋ Neues Wort</button>;
  return (
    <section className="card setting addword">
      <h3>Neues Wort</h3>
      <p>Ein spanisches Wort oder ein Ausdruck, gern auch mehrere. Adrián macht daraus eine Karte, mit Beispielen und allem.</p>
      <form className="typed" onSubmit={submit}>
        <textarea value={text} onChange={e => setText(e.target.value)} rows={2} lang="es" aria-label="Neues Wort"
          autoCapitalize="off" placeholder="z. B. el ascensor" autoFocus />
        <button className="btn primary" disabled={!text.trim()}>Hinzufügen</button>
      </form>
      <ul className="inbox">
        {waiting.map(w => <li key={w.id}><b>{w.text}</b><small>📶 wartet aufs Internet</small></li>)}
        {items.filter(i => !waiting.some(w => w.id === i.client_id)).map(i => (
          <li key={i.id}><b>{i.text.split("\n").find(l => l.trim())?.slice(0, 60)}</b><small>{state(i)}{auth()?.role === "admin" && i.status === "failed" ? ` (${i.error})` : ""}</small></li>
        ))}
      </ul>
      {!auth() && <p><small>Gib in den Einstellungen den Code von Adrián ein, dann geht es los.</small></p>}
      <button className="btn ghost" onClick={() => setOpen(false)}>Schließen</button>
    </section>
  );
}

// her daily reminder: the server sends it at her hour (POST /api/reminder, remind() in server.py), with the day's story,
// only on days she hasn't practised yet. Turning it on also subscribes, so new words from Adrián notify her too.
// The hour is kept on this phone as well ("reminder", not synced) so the screen shows it offline.
const HOURS = Array.from({ length: 16 }, (_, i) => i + 7); // 7:00 to 22:00
const alertError = e => alert(e.name === "Error" || e.status ? e.message : "Das hat nicht geklappt: " + e.message); // ours are plain Errors, the browser's DOMExceptions
function Reminder() {
  const [hour, setHour] = useState(() => get("reminder", null)); // null: off
  const [pick, setPick] = useState(hour ?? 19);
  const save = h => call("/reminder", { method: "POST", body: JSON.stringify({ hour: h }) }).then(r => { set("reminder", r.hour); setHour(r.hour); }, alertError);
  useEffect(() => { call("/reminder").then(r => { set("reminder", r.hour); setHour(r.hour); if (r.hour != null) setPick(r.hour); }, () => {}); }, []);
  // iOS only subscribes straight from a tap, so subscribe() comes first, with nothing awaited before it
  const on = () => subscribe().then(() => save(pick), alertError);
  const at = h => `${h}:00 Uhr`;
  return (
    <section className="card setting">
      <h3>Tägliche Erinnerung</h3>
      <p>Einmal am Tag, zu deiner Uhrzeit: die neue Geschichte und deine Karten für heute. Nur an Tagen, an denen du noch nicht geübt hast. Und wenn Adrián dir ein neues Wort schickt, sagt dir die App auch Bescheid.</p>
      <div className="row">
        <select value={hour ?? pick} aria-label="Uhrzeit" onChange={e => { const h = +e.target.value; setPick(h); if (hour != null) save(h); }}>
          {HOURS.map(h => <option key={h} value={h}>{at(h)}</option>)}
        </select>
        {hour == null
          ? <button className="btn" onClick={on}>🔔 Einschalten</button>
          : <button className="btn" onClick={() => save(null)}>Ausschalten</button>}
      </div>
      {hour != null && <p>✓ Jeden Tag um {at(hour)}.</p>}
    </section>
  );
}

function Settings({ done, replay }) {
  const [sound, setOn] = useState(soundOn);
  const toggle = () => { setSound(!sound); setOn(!sound); if (!sound) play("right"); };
  const [music, setM] = useState(musicOn);
  const learner = auth()?.role === "learner";
  return (
    <div className="screen">
      <Top done={done} />
      <h2 className="title">Einstellungen</h2>
      <Orn />
      <Sync />
      <section className="card setting">
        <h3>Tour durch die App</h3>
        <p>Adriáns Brief und die Tour vom ersten Mal, noch einmal von vorn.</p>
        <button className="btn" onClick={replay}>Tour ansehen</button>
      </section>
      <section className="card setting">
        <h3>Töne</h3>
        <p>Ein kleiner Klang bei richtigen und falschen Antworten und am Ende einer Lektion.</p>
        <button className="btn" onClick={toggle} aria-pressed={sound}>{sound ? "🔈 An" : "🔇 Aus"}</button>
      </section>
      <section className="card setting">
        <h3>Musik</h3>
        <p>Leise Gitarre auf dem Startbildschirm und an der ¿Quién?-Wand.</p>
        <button className="btn" onClick={() => { setMusic(!music); setM(!music); }} aria-pressed={music}>{music ? "🎸 An" : "🔇 Aus"}</button>
      </section>
      {learner && <Reminder />}
      <section className="card setting">
        <h3>Backup</h3>
        <p>Eine Kopie deines Fortschritts als Text, z. B. für Notizen. Mit „Laden“ holst du sie zurück.</p>
        <div className="row">
          <button className="btn" onClick={backup}>Sichern</button>
          <button className="btn" onClick={restore}>Laden</button>
        </div>
      </section>
    </div>
  );
}
