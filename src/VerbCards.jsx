import { useEffect, useState } from "react";
import { Duo, Orn, Speak, Top, speak } from "./App.jsx";
import { ALL, VGOAL, cardLine, fill, nextVerb, verbsDue } from "./verbs.js";
import { doneToday, schedule, today, wait } from "./srs.js";
import { play } from "./sound.js";
import { get, set } from "./store.js";

// Verbkarten: every form of every verb as a flashcard (verbs.js), apart from the word cards and with their own goal.
// Front: who, the German sentence, the Spanish one with a gap. Back: the sentence, and the verb's whole present.
const load = () => get("verbCards", {});
export const verbCardsDue = () => verbsDue(load());
const cap = s => s[0].toUpperCase() + s.slice(1); // the form opening the sentence, as fill() writes it
const NAMES = ["Angela", "Adrián", "Mr. Lock 'em up", "Angela und Adrián", "Adriáns Familie", "Adriáns Eltern"];

export default function VerbCards({ done }) {
  const [cards, setCards] = useState(load);
  const [it, setIt] = useState(() => nextVerb(load())); // the card on screen stays put while you look at it
  const [answered, setAnswered] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [back, setBack] = useState(null); // keeps the old card on the back while it turns, so the next answer isn't spoiled
  const [mood, setMood] = useState("idle");
  const [day] = useState(today);
  useEffect(() => { if (!it && answered) play("done"); }, [it, answered]);
  const head = <Top done={done} progress={Math.min(1, doneToday(cards, day) / VGOAL)} />;

  if (!it) return (
    <div className="screen center">
      {head}
      <Duo adrian="happy" angela="happy" say={!answered ? "Heute sind alle Verben geübt. ¡Hasta mañana!" : "¡Verbos hechos! ¡Hasta mañana!"} />
      <button className="btn primary" onClick={done}>Weiter</button>
    </div>
  );

  const face = c => { const line = cardLine(c.v, c.p, day); return { ...c, line, sentence: fill(line, c.v.forms[c.p]), de: line.de[c.p] }; };
  const f = face(it), b = back ?? f, now = Date.now(), card = cards[it.key];
  const answer = rating => {
    const next = { ...cards, [it.key]: schedule(card, rating, now) };
    set("verbCards", next);
    setCards(next);
    if (rating !== 2) play(rating === 1 ? "wrong" : "right");
    setMood(["", "sad", "idle", "happy", "happy"][rating]);
    setFlipped(false);
    setAnswered(n => n + 1);
    setIt(nextVerb(next, now));
    setTimeout(() => setMood("idle"), 700);
  };
  const [pre, post] = f.line.es.split("___");

  return (
    <div className="screen ride-screen verbcards">
      {head}
      <Duo angela={mood} size={64} />
      <div className={`flip ${flipped ? "flipped" : ""}`} onClick={() => { if (!flipped) { setFlipped(true); setBack(f); speak(f.sentence); } }}>
        <div className="face front card">
          <small>{f.v.id} · {f.v.de}</small>
          <p className="vc-who"><b>{ALL[f.p]}</b> {NAMES[f.p]}</p>
          <h2 className="vc-gap">{pre}<span className="blank">____</span>{post}</h2>
          <p className="vc-de">{f.de}</p>
          <Orn />
          <small>Tippen zum Umdrehen</small>
        </div>
        <div className="face back card">
          <h2>{b.line.es.split("___").reduce((x, y) => <>{x}<span className="blank">{/^¿?$/.test(x) ? cap(b.v.forms[b.p]) : b.v.forms[b.p]}</span>{y}</>)} <Speak text={b.sentence} /></h2>
          <p className="vc-de">{b.de}</p>
          <Orn />
          <table className="vc-table" aria-label={`${b.v.id}, Präsens`}>
            <tbody>
              {ALL.map((who, p) => (
                <tr key={who} className={p === b.p ? "on" : ""} onClick={e => { e.stopPropagation(); speak(b.v.forms[p]); }}>
                  <td>{who}</td><td>{b.v.forms[p]}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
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
