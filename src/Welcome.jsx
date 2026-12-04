import { useLayoutEffect, useState } from "react";
import Mascot from "./Adrian.jsx";
import { get, set } from "./store.js";

// Announcements: a letter from Adrián in an envelope, then a tour with a spotlight on the home screen.
// Each shows once; the ids she has seen live in store.js "seen". To announce a new feature, add an entry at the end:
// Every entry opens with the envelope. letter (optional) = paragraphs; without one, opening the envelope goes straight to the tour.
// steps (optional) = [CSS selector on the home screen, or null for no spotlight, text].
// The first entry is the first-run welcome; finishing it marks every entry seen, since the welcome tour covers the app.
export const NEWS = [
  {
    id: "welcome",
    say: "¡Hola, Angela! Post für dich!",
    greeting: "¡Hola, Angela!",
    letter: [
      "jeden Tag schicke ich dir la palabra española del día. Ab heute landen sie alle hier, in deiner eigenen kleinen App.",
      "Hier kannst du die Wörter wiederholen, üben und hören, und wenn die spanische Grammatik mal wieder keinen Sinn ergibt, schicke ich dir eine Postkarte, die es erklärt.",
      "Ich habe sie nur für dich gebaut. ¡Disfrútala!",
    ],
    button: "Zeig mir die App",
    steps: [
      [".wotd", "Hier erscheint jeden Tag das Wort, das ich dir schicke. Tipp auf den Lautsprecher, dann hörst du, wie man es sagt. Und wenn ich's mal vergesse, guck ich traurig: dann darfst du mich erinnern. 😉"],
      [".progress", "Das ist dein Azulejo: Mit jedem Wort, das du lernst, bekommt er ein neues Muster. Tipp drauf, dann siehst du alle in der Sala de trofeos. Daneben steht, wie viele Karten heute dran sind."],
      [".tabs button:nth-child(1)", "Karteikarten: Hier wiederholst du die Wörter. Dreh die Karte um und sag ehrlich, wie gut du es wusstest. Die App merkt sich, wann jedes Wort wiederkommen soll."],
      [".tabs button:nth-child(2)", "Spiele: Hier wohnen Üben, mit Lückensätzen, Hören und Schreiben, und ¿Quién?, mein Verbenspiel. Wörter, die dir schwerfallen, kommen öfter dran."],
      [".tabs button:nth-child(3)", "Alle Wörter: deine ganze Sammlung, mit allen Beispielsätzen zum Anhören."],
      [".mailbox", "Und das ist dein Briefkasten. Hier kommen meine Postkarten an, wenn ich dir ein Grammatik-Rätsel erkläre."],
      [".gear", "Darunter sind die Einstellungen. Dort speicherst du ab und zu ein Backup, damit dein Fortschritt nie verloren geht, und kannst diese Tour nochmal ansehen."],
      [null, "¡Eso es todo! Viel Spaß, Angela. Ich freu mich auf jedes Wort, das du lernst. 💛"],
    ],
  },
  {
    id: "settings",
    steps: [[".gear", "Neu: die Einstellungen! Hier speicherst du dein Backup und kannst die Tour nochmal ansehen."]],
  },
  {
    id: "deck",
    say: "¡Angela, Post für dich!",
    greeting: "¡Hola amiga!",
    letter: [
      "I miss you a lot, but soon you'll be in my arms again. I've made a couple changes to your app. You know me, I put a lot of care on certain things (especially when it comes to you).",
      "You know I sometimes send you more than one palabra del día, now you will be able to see multiple palabras del día for one day.",
      "I'm still kinda struggling with the script that updates the palabritas, because it only runs when my computer is on. But no worries I'll find a way ;)",
      "Arrive safely in Berlin and have a nice day! Don't forget your stretches and mental preparation for Wednesday. Oh girl you're gonna need them. Thursday you might wake up with a little bit of sore muscles ;)",
    ],
    sign: "Un besote,",
    // ".deck, .wotd": the whole stack on a day with several words, else the single card
    steps: [
      [".deck, .wotd", "Neu: Ich schicke dir die Wörter ja meistens abends. Deshalb ist das Wort von gestern jetzt dein Wort des Tages. 😉"],
      [".deck, .wotd", "Und wenn ich dir mal mehrere Wörter auf einmal schicke, liegen sie hier als Kartenstapel. Wisch die oberste Karte zur Seite, dann kommt die nächste."],
    ],
  },
  {
    id: "verbs",
    say: "¡Angela, Post für dich!",
    letter: [
      "du kennst jetzt schon so viele Wörter. Damit du richtige Sätze bauen kannst, fehlen dir nur noch die Verben, und dafür habe ich uns ein kleines Spiel gebaut: ¿Quién?",
      "Du bist yo, ich bin tú. Hör gut auf die Endung: tengo hambre, dann hast du Hunger. Tienes hambre, dann habe ich Hunger.",
      "Jede Form, die du richtig bildest, malt ein Blütenblatt auf die Kachel des Verbs. Über Nacht trocknet es, und am nächsten Tag brennst du es selbst im Ofen. Ja, mit Feuer.",
    ],
    steps: [[".tabs button:nth-child(2)", "Tipp auf Spiele: Dort findest du Üben und jetzt auch ¿Quién?, mit ser, estar, tener und ir. Jede fertige Kachel bringt dir das nächste Verb. 😉"]],
  },
  {
    id: "story",
    steps: [[".tabs button:nth-child(2)", "Neu unter Spiele: jeden Tag eine kleine Geschichte, nur aus Wörtern, die du schon kennst, und drei neuen. Du wirst staunen, wie viel du verstehst. 📖"]],
  },
  {
    id: "mosaic",
    say: "¡Angela, Post für dich!",
    letter: [
      "erinnerst du dich an das kleine Blümchen auf der Kachel? Das ist jetzt ein echter Azulejo, und er wächst mit dir: Bei jedem Meilenstein bekommt er ein neues Muster, bis 1000 Wörter. Ab 100 fängt er sogar an zu leuchten.",
      "Wenn du einen neuen Meilenstein erreichst, liegt er erst umgedreht vor dir. Tipp ihn an und mach den Ton an. 🔊",
      "Alle deine Azulejos stehen in der Sala de trofeos, in einer Vitrine, nur für dich.",
      "Und jede Verbform, die du in ¿Quién? beherrschst, zählt jetzt auch als gelerntes Wort.",
    ],
    steps: [
      [".trophy-door", "Das ist dein Azulejo. Tipp drauf, dann öffnet sich die Sala de trofeos mit allen, die du schon gesammelt hast."],
      [".tabs button:nth-child(2)", "Und wenn hier ein roter Punkt ist, wartet in einem Spiel etwas Neues auf dich: eine neue Geschichte oder Kacheln, die in den Ofen wollen."],
    ],
  },
  {
    id: "daily",
    say: "¡Angela, Post für dich!",
    greeting: "Hi my love,",
    letter: [
      "It makes me quite happy to see you learning my language, to see each other making efforts for one another and I hope one soon day we will be able to speak with our families without issues.",
      "I have updated your app with a couple small things with the purpose of making it more fun for you to use it :)",
      "Du bedeutest mich so sehr.",
    ],
    sign: "Un besitooo!",
    steps: [
      [".pc, .wotd", "Neu: An Tagen ohne Wort von mir liegt hier die Geschichte des Tages, als Postkarte: Tipp drauf, dann liest du sie. Danach liegt hier ein neues Wort aus deinem Stapel. 📖"],
      [".ticket", "Und das ist dein Tagesziel, als Zugticket: jeden Tag eine neue Strecke durch Spanien, höchstens 15 Karten. Tipp drauf und steig ein, mit jeder Karte fährt der Zug weiter. 🚂"],
      [".gear", "In den Einstellungen kannst du dir eine tägliche Erinnerung einschalten, zu deiner Uhrzeit. Sie kommt nur, wenn du an dem Tag noch nicht geübt hast. 🔔"],
    ],
  },
];

const readSeen = () => get("seen", []);
// the oldest announcement she hasn't seen yet, or undefined
export const nextNews = () => { const seen = readSeen(); return NEWS.find(n => !seen.includes(n.id)); };
export function markSeen(n) {
  const ids = n.id === NEWS[0].id ? NEWS.map(x => x.id) : [...new Set([...readSeen(), n.id])];
  set("seen", ids);
}

export function Welcome({ news, done }) {
  const [stage, setStage] = useState("closed"); // closed → opening → open
  const open = () => {
    if (stage !== "closed") return;
    setStage("opening");
    setTimeout(() => (news.letter ? setStage("open") : done()), 1300); // flap, then the letter slides out, then it unfolds
  };

  if (stage === "open") return (
    <div className="screen center welcome">
      <article className="paper letter rise" style={{ "--tilt": "-2deg" }}>
        <span className="pstamp" style={{ "--stamp": "var(--red)" }} aria-hidden="true"><b>¡Hola!</b><small>2026</small></span>
        <p className="greet">{news.greeting ?? "Liebe Angela,"}</p>
        {news.letter.map(p => <p key={p}>{p}</p>)}
        <p className="sign">{news.sign ?? "Un beso,"}<br />Adrián</p>
      </article>
      <button className="btn primary" onClick={done}>{news.button ?? (news.steps ? "Zeig's mir" : "¡Gracias!")}</button>
    </div>
  );

  return (
    <div className="screen center welcome">
      <Mascot mood="happy" size={120} say={news.say ?? "¡Post für dich!"} />
      <button className={`envelope ${stage}`} onClick={open} aria-label="Brief öffnen">
        <i className="env-back" />
        <i className="env-letter" />
        <i className="env-front" />
        <i className="env-flap" />
        <i className="env-seal" aria-hidden="true">♥</i>
        {[0, 1, 2].map(n => <i key={n} className="heart" style={{ "--n": n }} aria-hidden="true">♥</i>)}
      </button>
      <p className="tap">Tippen zum Öffnen</p>
    </div>
  );
}

// steps: [what to point at, what Adrián says]; null = no spotlight
export function Tour({ steps, done }) {
  const [i, setI] = useState(0);
  const [box, setBox] = useState(null);
  const [sel, text] = steps[i];
  const last = i === steps.length - 1;
  const next = () => (last ? done() : setI(i + 1));

  useLayoutEffect(() => {
    const el = sel && document.querySelector(sel);
    el?.scrollIntoView({ block: "center" });
    const measure = () => {
      const r = el?.getBoundingClientRect();
      setBox(r ? { top: r.top - 8, left: r.left - 8, width: r.width + 16, height: r.height + 16 } : null);
    };
    measure();
    addEventListener("resize", measure);
    return () => removeEventListener("resize", measure);
  }, [sel]);

  // the speech bubble goes on the side of the spotlight with more room
  const below = box && box.top + box.height / 2 < innerHeight / 2;
  const at = !box ? { top: "50%", transform: "translateY(-50%)" } : below ? { top: box.top + box.height + 14 } : { bottom: innerHeight - box.top + 14 };
  return (
    <div className="tour" onClick={next} role="dialog" aria-label="Einführung">
      <div className="spot" style={box ?? { top: innerHeight / 2, left: innerWidth / 2, width: 0, height: 0 }} />
      <div className="tip" style={at} onClick={e => e.stopPropagation()}>
        <Mascot mood="happy" size={56} />
        <div>
          <p>{text}</p>
          <div className="tip-row">
            <small>{i + 1} / {steps.length}</small>
            {!last && <button className="btn ghost" onClick={done}>Überspringen</button>}
            <button className="btn primary" onClick={next}>{last ? "¡Vamos!" : "Weiter"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
