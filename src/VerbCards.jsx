import { useEffect, useState } from "react";
import { Duo, Orn, Speak, Top, speak } from "./App.jsx";
import { ALL, VGOAL, cardFront, cardLine, fill, nextVerb, verbsDue } from "./verbs.js";
import { doneToday, schedule, today, wait } from "./srs.js";
import { play } from "./sound.js";
import { get, set } from "./store.js";

// Verbkarten: every form of every verb as a flashcard (verbs.js), apart from the word cards and with their own goal.
// German to Spanish only, she has to recall the form. Front: "wir haben". Back: "tenemos", the verb's whole present, and an example.
const load = () => get("verbCards", {});
export const verbCardsDue = () => verbsDue(load());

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

  const face = c => { const line = cardLine(c.v, c.p, day); return { ...c, front: cardFront(c.v, c.p), es: c.v.forms[c.p], example: fill(line, c.v.forms[c.p]), exampleDe: line.de[c.p] }; };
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

  return (
    <div className="screen ride-screen">
      {head}
      <Duo angela={mood} size={64} />
      <div className={`flip ${flipped ? "flipped" : ""}`} onClick={() => { if (!flipped) { setFlipped(true); setBack(f); speak(f.es); } }}>
        <div className="face front card">
          <small>Wie sagt man auf Spanisch…?</small>
          <h1>{f.front.de}</h1>
          {f.front.hint && <p className="pos">{f.front.hint}</p>}
          <Orn />
          <small>Tippen zum Umdrehen</small>
        </div>
        <div className="face back card">
          <h2>{b.es} <Speak text={b.es} /></h2>
          <Orn />
          <table className="vc-table">
            <caption><b>{b.v.id}</b> · {b.v.de}</caption>
            <tbody>
              {ALL.map((who, p) => (
                <tr key={who} className={p === b.p ? "on" : ""} onClick={e => { e.stopPropagation(); speak(b.v.forms[p]); }}>
                  <td>{who}</td><td>{b.v.forms[p]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="examples">
            <li><Speak text={b.example} /><div><b>{b.example}</b><span>{b.exampleDe}</span></div></li>
          </ul>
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
