import { useEffect, useState } from "react";
import { Duo, Face, Orn, Speak, Top, speak } from "./App.jsx";
import { ALL, cardExamples, cardFront, nextVerb, verbsWaiting } from "./verbs.js";
import { schedule, today } from "./srs.js";
import { play } from "./sound.js";
import { get, logVerbAnswer, set } from "./store.js";

// Verbkarten: every verb as one flashcard (verbs.js), apart from the word cards. An offer, not a task: all verbs are there
// at any time, and nothing on the screen counts what is left (a dot on the tab, no number; no bar, no days under the buttons).
// German to Spanish only, she has to recall the forms. Front: "haben". Back: "tener", its whole present, and small below it an example for each form.
const load = () => get("verbCards", {});
export const verbCardsWaiting = () => verbsWaiting(load());

export default function VerbCards({ done }) {
  const [cards, setCards] = useState(load);
  const [it, setIt] = useState(() => nextVerb(load())); // the card on screen stays put while you look at it
  const [passed, setPassed] = useState([]); // this round's verbs she is through with: any answer but Nochmal
  const [flipped, setFlipped] = useState(false);
  const [back, setBack] = useState(null); // keeps the old card on the back while it turns, so the next answer isn't spoiled
  const [mood, setMood] = useState("idle");
  const [day] = useState(today);
  useEffect(() => { if (!it) play("done"); }, [it]);

  if (!it) return (
    <div className="screen center">
      <Top done={done} />
      <Duo adrian="happy" angela="happy" say="¡Olé! Das waren alle Verben." />
      <button className="btn primary" onClick={done}>Weiter</button>
    </div>
  );

  const face = c => ({ ...c, front: cardFront(c.v), examples: cardExamples(c.v, day) });
  const f = face(it), b = back ?? f;
  const answer = rating => {
    const next = { ...cards, [it.key]: schedule(cards[it.key], rating) }, through = rating > 1 ? [...passed, it.key] : passed;
    set("verbCards", next);
    logVerbAnswer({ verb: it.v.id, rating });
    setCards(next);
    if (rating !== 2) play(rating === 1 ? "wrong" : "right");
    setMood(["", "sad", "idle", "happy", "happy"][rating]);
    setFlipped(false);
    setPassed(through);
    setIt(nextVerb(next, through));
    setTimeout(() => setMood("idle"), 700);
  };

  return (
    <div className="screen ride-screen">
      <Top done={done} />
      <Duo angela={mood} size={64} />
      <div className={`flip ${flipped ? "flipped" : ""}`} onClick={() => { if (!flipped) { setFlipped(true); setBack(f); speak(f.v.id); } }}>
        <Face side="front" id={f.key}>
          <small>Kannst du alle Formen auf Spanisch?</small>
          <h1>{f.front.de}</h1>
          {f.front.hint && <p className="pos">{f.front.hint}</p>}
          <Orn />
          <small>Tippen zum Umdrehen</small>
        </Face>
        <Face side="back" id={b.key}>
          <h2>{b.v.id} <Speak text={b.v.id} /></h2>
          <Orn />
          <table className="vc-table">
            <caption>{b.v.de}</caption>
            <tbody>
              {ALL.map((who, p) => (
                <tr key={who} onClick={e => { e.stopPropagation(); speak(b.v.forms[p]); }}>
                  <td>{who}</td><td>{b.v.forms[p]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <ul className="examples vc-examples">
            {b.examples.map(e => <li key={e.es}><Speak text={e.es} /><div><b>{e.es}</b><span>{e.de}</span></div></li>)}
          </ul>
        </Face>
      </div>
      {flipped && (
        <div className="row grades">
          {[["Nochmal", "bad"], ["Schwer", "hard"], ["Gut", "good"], ["Leicht", "easy"]].map(([label, cls], i) => (
            <button key={cls} className={`btn ${cls}`} onClick={() => answer(i + 1)}>{label}</button>
          ))}
        </div>
      )}
    </div>
  );
}
