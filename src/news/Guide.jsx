// What every news film shares (Welcome.jsx loads one from NEWS[].film): Adrián at the bottom of the screen, or in its
// middle to open and close, saying one step at a time what is new. Each film brings its own scene and its own steps; this
// is only the guide and the Überspringen in the corner. Styles: .film-* in styles.css.
import { useEffect, useState } from "react";
import Mascot from "../Adrian.jsx";

// the text arrives letter by letter while Adrián talks; all() shows the rest at once
export function useTyped(text) {
  const [n, setN] = useState(0);
  useEffect(() => {
    setN(0);
    const id = setInterval(() => setN(k => { if (k >= text.length) { clearInterval(id); return k; } return k + 1; }), 26);
    return () => clearInterval(id);
  }, [text]);
  return [text.slice(0, n), n >= text.length, () => setN(text.length)];
}

// i of total: the step. ready: its own motion is over, so the button can go on. hint: instead of the button, what she
// has to tap in the scene to go on. The first press of the button finishes the sentence, the second goes on.
export function Guide({ i, total, say, center, label = "Weiter", ready = true, hint, onNext }) {
  const [shown, typed, all] = useTyped(say);
  return (
    <div className={`film-guide ${center ? "center" : ""}`}>
      <div className="film-adrian" key={center ? "c" : "b"}><Mascot mood={typed ? "happy" : "talk"} size={center ? 150 : 84} /></div>
      <div className="film-bubble" key={i} onClick={all}>
        <p>{shown}<span className="film-rest">{say.slice(shown.length)}</span></p>
        <div className="film-row">
          <span className="film-dots" aria-label={`Schritt ${i + 1} von ${total}`}>{Array.from({ length: total }, (_, k) => <i key={k} className={k === i ? "on" : k < i ? "past" : ""} />)}</span>
          {hint ? <span className="film-hint">{hint}</span>
            : <button className="btn primary" disabled={!ready} onClick={e => { e.stopPropagation(); typed ? onNext() : all(); }}>{label}</button>}
        </div>
      </div>
    </div>
  );
}

export const Skip = ({ onClick }) => <button className="film-skip" onClick={onClick}>Überspringen</button>;
