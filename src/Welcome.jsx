import { useEffect, useLayoutEffect, useState } from "react";
import Mascot from "./Adrian.jsx";
import { get, set } from "./store.js";

// Announcements: a letter from Adrián in an envelope, then a tour with a spotlight on the home screen.
// Each shows once; the ids she has seen live in store.js "seen". To announce a new feature, add an entry at the end:
// Every entry opens with the envelope, except a quick one (quick: true): just its steps, for a small change. letter (optional) = paragraphs; without one, opening the envelope goes straight to the tour.
// steps (optional) = [CSS selector on the home screen (or a list of them: the spotlight takes them all in), or null for
// no spotlight, text].
// film (optional) = () => import("./news/Something.jsx"): a full-screen film in which Adrián shows what is new, over a scene
// of its own (src/news/Guide.jsx is the guide they share). It comes after the letter and before the steps; its module and
// three.js load only when it plays, and it gets done() to call at its end, or to skip it, and home, the home screen to show in it.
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
      "Du bedeutest mir so viel.",
    ],
    sign: "Un besitooo!",
    steps: [
      [".pc, .wotd", "Neu: An Tagen ohne Wort von mir liegt hier die Geschichte des Tages, als Postkarte: Tipp drauf, dann liest du sie. Danach liegt hier ein neues Wort aus deinem Stapel. 📖"],
      [".ticket", "Und das ist dein Tagesziel, als Zugticket: jeden Tag eine neue Strecke durch Spanien, höchstens 15 Karten. Tipp drauf und steig ein, mit jeder Karte fährt der Zug weiter. 🚂"],
      [".gear", "In den Einstellungen kannst du dir eine tägliche Erinnerung einschalten, zu deiner Uhrzeit. Sie kommt nur, wenn du an dem Tag noch nicht geübt hast. 🔔"],
    ],
  },
  {
    id: "pasaporte",
    say: "¡Angela, Post für dich!",
    greeting: "¡Hola, viajera!",
    letter: [
      "dein Zug fährt ab heute nicht mehr einfach so an: Jeden Tag, an dem er ankommt, bekommst du einen Stempel in deinen eigenen Reisepass. Mit einem echten Stempel, der ordentlich knallt. Mach den Ton an. 🔊",
      "Im Pass siehst du, wie viele Tage du schon in Folge dabei bist, deinen Kalender voller Stempel und wohin der Zug morgen fährt.",
      "Und weil du die Costa Blanca schon kennst, fährt er jetzt auch dorthin: Alicante, Altea, Calpe, Guadalest… Elf Orte, jeder mit seinem eigenen Stempel. Einer davon ist ganz besonders, du wirst ihn erkennen. 😉",
    ],
    sign: "¡Buen viaje!",
    steps: [
      [".ticket", "Wie immer: Tipp aufs Ticket und steig ein. Neu ist, was passiert, wenn der Zug ankommt: Dann stempelst du deinen Reisepass. 🚂"],
      [[".pp-peek", ".ticket"], "Hinter dem Ticket steckt jetzt dein Reisepass. Die Zahl sind deine Tage in Folge. Tipp drauf, dann öffnet er sich. Komm, wir schauen mal rein!"],
      [".pp-cover", "Das ist dein Reisepass: das Diario de Angela. Oben deine Tage in Folge, dein Rekord und wie viele Stempel du schon hast. Darunter deine Woche: Jeder Haken ist ein Tag, an dem der Zug angekommen ist.", { on: "passport" }],
      [".pp-pinned", "Dein Kalender: An jedem Tag, an dem du ankommst, landet hier der Stempel der Stadt. Tipp auf einen, dann siehst du, woher du kamst und um wie viel Uhr du angekommen bist.", { on: "passport" }],
      [".pp-tomorrow", "Und hier steht, wohin der Zug morgen fährt und ob dort ein neuer Stempel auf dich wartet.", { on: "passport" }],
      [".pp-dest", "Jetzt das Beste: deine Sammlung! Jedes Ziel des Zuges hat seinen eigenen Stempel. Die blassen fehlen dir noch: Du bekommst sie, wenn der Zug dort ankommt.", { on: "passport" }],
      [[".pp-visited", ".pp-scatter"], "Unter dem Schnitt: die Costa Blanca, elf Orte, an denen du schon warst. Der Zug fährt jetzt auch dorthin, und jede Ankunft dort bringt dir ihren Stempel. Schaffst du alle elf? 😉", { on: "passport" }],
      [".pp-sheet", "Einen Stempel, den du schon hast, kannst du antippen: Dann siehst du ihn ganz groß, was drauf ist, wann du ihn zum ersten Mal bekommen hast und wie oft.", { on: "passport", tap: ".pp-dest button" }],
      [null, "Mal sehen, wie viele Stempel du sammelst. Ich bin gespannt auf deine Serie! 💛", { on: "passport", tap: ".sheet-bg" }],
    ],
  },
  {
    id: "parada",
    say: "¡Angela, Post für dich!",
    film: () => import("./news/Parada.jsx"),
  },
  {
    id: "anden",
    say: "¡Angela, Post für dich!",
    film: () => import("./news/Numero0.jsx"),
  },
  {
    id: "verbform",
    quick: true,
    steps: [[".tabs button:nth-child(2)", "hola guapa, I added the change you wanted to the verbs. Simply the verb form now. Whatever you need, I'll always make sure you have it <3"]],
  },
];

const readSeen = () => get("seen", []);
// the oldest announcement she hasn't seen yet, or undefined
export const nextNews = () => { const seen = readSeen(); return NEWS.find(n => !seen.includes(n.id)); };
export const opening = n => n && { n, stage: n.quick ? "tour" : "letter" }; // how it starts, see App.jsx
export function markSeen(n) {
  const ids = n.id === NEWS[0].id ? NEWS.map(x => x.id) : [...new Set([...readSeen(), n.id])];
  set("seen", ids);
}

// a news film (NEWS[].film), loaded when it plays; Adrián waits on the paper meanwhile. If it doesn't load, it is skipped.
export function Film({ load, done, home }) {
  const [Scene, setScene] = useState(null);
  useEffect(() => {
    let on = true;
    load().then(m => on && setScene(() => m.default), () => on && done());
    return () => { on = false; };
  }, []);
  return Scene ? <Scene done={done} home={home} /> : <div className="screen center"><Mascot mood="happy" size={150} /></div>;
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

// steps: [what to point at, what Adrián says, { on, tap }]; null = no spotlight. on: the screen the step shows (App.jsx
// renders it, home if none); tap: what the step taps as it starts, to open something. i: the step, kept by App.jsx.
export function Tour({ steps, i, go, done }) {
  const [box, setBox] = useState(null);
  const [sel, text, { tap } = {}] = steps[i];
  const last = i === steps.length - 1;
  const next = () => (last ? done() : go(i + 1));

  useLayoutEffect(() => {
    if (tap) document.querySelector(tap)?.click();
    const els = () => [sel].flat().map(s => s && document.querySelector(s)).filter(Boolean);
    els()[0]?.scrollIntoView({ block: "center" });
    const measure = () => {
      const rs = els().map(e => e.getBoundingClientRect());
      if (!rs.length) return setBox(null);
      const top = Math.min(...rs.map(r => r.top)), left = Math.min(...rs.map(r => r.left));
      const bottom = Math.max(...rs.map(r => r.bottom)), right = Math.max(...rs.map(r => r.right));
      setBox({ top: top - 8, left: left - 8, width: right - left + 16, height: bottom - top + 16 });
    };
    measure();
    const later = setTimeout(measure, 450); // once a sheet the step opened has slid in
    addEventListener("resize", measure);
    return () => { clearTimeout(later); removeEventListener("resize", measure); };
  }, [i]);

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
            <small>{steps.length > 1 && `${i + 1} / ${steps.length}`}</small>
            {!last && <button className="btn ghost" onClick={done}>Überspringen</button>}
            <button className="btn primary" onClick={next}>{last ? "¡Vamos!" : "Weiter"}</button>
          </div>
        </div>
      </div>
    </div>
  );
}
