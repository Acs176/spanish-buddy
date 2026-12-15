// The news film of El Andén: a bundle of newspapers lands on the platform, she unties it, and the issue that unfolds is
// number 0, with her on the front page. She learns to read it on the real page and with the real little window
// (Anden.jsx): tap a word, then the whole sentence. At the end it folds up and goes to its place on the home screen.
// home: the home screen, drawn under the film for the last two steps. start: the step to begin at (sketches/numero0.html?paso=3).
import { useEffect, useRef, useState } from "react";
import Angela from "../Angela.jsx";
import { Body, Pop } from "../Anden.jsx";
import { play } from "../sound.js";
import { Guide, Skip } from "./Guide.jsx";
import "./numero0.css";

const PAPER = {
  title: "Angela ya lee el periódico en español", de: "Angela liest jetzt Zeitung auf Spanisch", new: [],
  sentences: [
    { p: true, es: "Angela aprende español todos los días.", de: "Angela lernt jeden Tag Spanisch." },
    { es: "Hoy abre su primer periódico y entiende muchas palabras.", de: "Heute schlägt sie ihre erste Zeitung auf und versteht viele Wörter." },
    { p: true, es: "Adrián está muy orgulloso de ella.", de: "Adrián ist sehr stolz auf sie." },
  ],
  words: {
    angela: ["Angela", "die beste Leserin dieser Zeitung"], aprende: ["aprender", "lernen"], español: ["el español", "Spanisch"], todos: ["todo", "jeder, alle"],
    los: ["los", "die (Plural)"], días: ["el día", "Tag"], hoy: ["hoy", "heute"], abre: ["abrir", "öffnen, aufschlagen"], su: ["su", "sein, ihr"],
    primer: ["primero", "erster"], periódico: ["el periódico", "Zeitung"], y: ["y", "und"], entiende: ["entender", "verstehen"], muchas: ["mucho", "viel"],
    palabras: ["la palabra", "Wort"], adrián: ["Adrián", "dein Zeitungsjunge"], está: ["estar", "sein, sich befinden"], muy: ["muy", "sehr"],
    orgulloso: ["orgulloso", "stolz"], de: ["de", "von, aus"], ella: ["ella", "sie"],
  },
};

// mode: what the step shows; wait: what she has to do to go on; away: what he says instead when the paper has no place on
// the home screen today
const STEPS = [
  { mode: "floor", say: "¡Angela! Unser Bahnhof hat jetzt eine eigene Zeitung. Achtung, da kommt sie!", next: "Her damit" },
  { mode: "tied", wait: "cord", say: "Frisch aus der Druckerei! Mach mal die Schnur auf." },
  { mode: "page", say: "Das ist Nummer 0, nur für dich. Ab jetzt stehen hier echte Nachrichten aus Spanien, in einfachem Spanisch." },
  { mode: "page", wait: "word", say: "Du verstehst ein Wort nicht? Tipp einfach drauf!", done: "¡Eso es! Das klappt mit jedem Wort." },
  { mode: "page", wait: "satz", say: "Und wenn der ganze Satz zu schwer ist, tipp im Fenster auf „Ganzer Satz“.", done: "Siehst du? So kommst du durch jeden Artikel." },
  { mode: "home", say: "An Tagen ohne neues Wort von mir liegt sie hier, sobald es etwas Neues gibt.",
    away: "An Tagen ohne neues Wort von mir liegt sie hier auf der Startseite, sobald es etwas Neues gibt." },
  { mode: "home", spot: true, say: "Und alle Artikel findest du jederzeit unter Spiele. ¡Buena lectura, Angela! 💛", next: "¡Vamos!" },
];
const HINT = { cord: "👆 auf die Schleife", word: "👆 auf ein Wort", satz: "👆 auf „Ganzer Satz“" };
const GUIDE = 215; // the height Adrián takes at the bottom: the little window stays clear of it
const sleep = ms => new Promise(r => setTimeout(r, ms));

// the platform from above: the track, the edge, the yellow strip with its studs, the paving
const Platform = () => (
  <svg className="n0-floor" width="100%" height="100%" aria-hidden="true">
    <defs>
      <pattern id="n0-slab" width="136" height="136" patternUnits="userSpaceOnUse">
        <rect width="136" height="136" fill="#d8d0bf" />
        <rect width="67" height="67" fill="#dcd5c6" /><rect x="69" y="69" width="67" height="67" fill="#d3cab7" />
        <path d="M0 68h136M68 0v136M0 0h136M0 0v136" stroke="#b9ae98" strokeWidth="2" />
        <path d="M2 2h64M70 2h64M2 70h64M70 70h64" stroke="#ebe5d8" strokeWidth="1.5" />
        <g fill="#a99d85" opacity=".55">{[[12, 20], [39, 48], [55, 14], [88, 30], [120, 52], [104, 12], [20, 92], [48, 118], [82, 84], [112, 108], [126, 78], [30, 60]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.1" />)}</g>
      </pattern>
      <pattern id="n0-stud" width="17" height="17" patternUnits="userSpaceOnUse">
        <rect width="17" height="17" fill="#e0b050" /><circle cx="8.5" cy="9.5" r="5" fill="#b98a2f" /><circle cx="8.5" cy="8.3" r="4.8" fill="#eec572" />
      </pattern>
      <pattern id="n0-track" width="60" height="46" patternUnits="userSpaceOnUse">
        <rect width="60" height="46" fill="#5d544a" />
        <g fill="#7b7062">{[[6, 8], [20, 40], [33, 34], [50, 42], [12, 36], [44, 6], [56, 36], [28, 5]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3" />)}</g>
        <rect y="12" width="46" height="17" rx="1.5" fill="#7a5637" /><path d="M0 17h46M0 23h46" stroke="#664628" strokeWidth="1.5" />
        <rect x="18" width="9" height="46" fill="#8f9299" /><rect x="20" width="3" height="46" fill="#d5d8dc" />
      </pattern>
    </defs>
    <rect width="100%" height="100%" fill="url(#n0-slab)" />
    <rect width="46" height="100%" fill="url(#n0-track)" /><rect x="40" width="8" height="100%" fill="#3c352d" opacity=".55" />
    <rect x="46" width="14" height="100%" fill="#f2ede1" /><rect x="58" width="2" height="100%" fill="#b9ae98" />
    <svg x="66" width="34" height="100%"><rect width="34" height="100%" fill="url(#n0-stud)" /></svg>
  </svg>
);

// her picture on the front page, printed in the paper's ink: under the station's iron roof, number 0 in her hands
const Portrait = () => (
  <figure className="n0-photo">
    <div className="n0-print">
      <svg viewBox="0 0 376 168" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <rect width="376" height="168" fill="#cfd6e4" />
        <g fill="none" stroke="#6b7690">
          {[176, 150, 124].map((r, i) => <path key={r} d={`M${188 - r} 168A${r} ${r * .9} 0 0 1 ${188 + r} 168`} strokeWidth={i ? 2 : 5} />)}
          {[-75, -60, -45, -30, -15, 0, 15, 30, 45, 60, 75].map(a => {
            const s = Math.sin(a * Math.PI / 180), c = Math.cos(a * Math.PI / 180);
            return <path key={a} d={`M${188 + 124 * s} ${168 - 111 * c}L${188 + 176 * s} ${168 - 158 * c}`} strokeWidth="2" />;
          })}
        </g>
        {/* the station clock, and a carriage waiting behind her */}
        <g stroke="#39456a" strokeWidth="3"><path d="M72 58v-18" /><circle cx="72" cy="76" r="18" fill="#fff" /><path d="M72 76V65M72 76l8 5" strokeLinecap="round" /></g>
        <g stroke="#39456a" strokeWidth="3">
          <path d="M262 168v-58q0-12 12-12h110v70Z" fill="#8a96b3" />
          <rect x="276" y="110" width="30" height="24" rx="4" fill="#f4f6fa" /><rect x="316" y="110" width="30" height="24" rx="4" fill="#f4f6fa" /><rect x="356" y="110" width="30" height="24" rx="4" fill="#f4f6fa" />
          <path d="M262 146h120" />
        </g>
      </svg>
      <Angela mood="happy" size={212} />
      <svg className="n0-held" viewBox="0 0 150 60" aria-hidden="true">
        <g stroke="#26314f" strokeWidth="2.5" strokeLinejoin="round">
          <path d="M75 10 8 3v54l67 7Z" fill="#fff" /><path d="M75 10l67-7v54l-67 7Z" fill="#eef0f5" />
        </g>
        <text x="42" y="22" textAnchor="middle" transform="rotate(5.5 42 22)" fontFamily="Georgia, serif" fontStyle="italic" fontWeight="800" fontSize="13" fill="#26314f">El Andén</text>
        <g stroke="#6b7690" strokeWidth="2"><path d="M16 29l50 5M16 37l50 5M16 45l34 3.5M84 22l50-5M84 30l50-5M84 38l50-5M84 46l34-3.5" /></g>
        <g fill="#f2cba8" stroke="#3b2418" strokeWidth="2.5"><ellipse cx="8" cy="36" rx="6.5" ry="8" /><ellipse cx="142" cy="36" rx="6.5" ry="8" /></g>
      </svg>
    </div>
    <figcaption>Angela, en la estación, con el número 0.</figcaption>
  </figure>
);

const Page = ({ tap }) => (
  <article className="an-paper">
    <div className="an-mast">El Andén</div>
    <div className="an-strap"><span>Número 0</span><span>Edición especial</span></div>
    <h1>{PAPER.title}</h1>
    <p className="an-dek">{PAPER.de}</p>
    <Portrait />
    <div className="an-body"><Body paper={PAPER} tap={tap} /></div>
  </article>
);

// the page as a sheet of paper with a fold across its middle, to open and to close it
const Sheet = ({ top, bottom, at }) => (
  <div className="n0-sheet an-read" ref={at} aria-hidden="true">
    <div className="n0-half lower" ref={bottom}><div><Page /></div></div>
    <div className="n0-half upper" ref={top}><div><Page /></div></div>
  </div>
);

// twine: a dark edge, the fibre, its twist
const Cord = ({ d }) => <><path d={d} stroke="#7d5a30" strokeWidth="8" /><path d={d} stroke="#cda56c" strokeWidth="5.5" /><path d={d} stroke="#a37a45" strokeWidth="5.5" strokeDasharray="2 5" /></>;
function Twine({ w, h }) {
  const x = w * .62, y = h * .6;
  return (
    <svg className="n0-twine" width={w} height={h} viewBox={`0 0 ${w} ${h}`} fill="none" aria-hidden="true">
      <g className="up"><Cord d={`M${x} ${y}V-3`} /></g><g className="down"><Cord d={`M${x} ${y}V${h + 12}`} /></g>
      <g className="left"><Cord d={`M${x} ${y}H-3`} /></g><g className="right"><Cord d={`M${x} ${y}H${w + 3}`} /></g>
      <g className="bow" style={{ transformOrigin: `${x}px ${y}px` }} strokeLinecap="round">
        <Cord d={`M${x} ${y}c-14 22 -34 44 -48 62`} /><Cord d={`M${x} ${y}c14 24 26 42 46 56`} />
        <Cord d={`M${x} ${y}c-26 -52 -92 -54 -88 -14c3 30 58 28 88 14`} /><Cord d={`M${x} ${y}c26 -52 92 -54 88 -14c-3 30 -58 28 -88 14`} />
        <rect x={x - 11} y={y - 10} width="22" height="20" rx="8" fill="#cda56c" stroke="#7d5a30" strokeWidth="2.5" />
        <path d={`M${x - 4} ${y - 9}l-3 18M${x + 4} ${y - 9}l-3 18`} stroke="#a37a45" strokeWidth="2" />
      </g>
    </svg>
  );
}

const TIED = "translateY(13vh) scale(.68) rotate(-5deg)";

export default function Numero0({ done, home, start = 0 }) {
  const [i, setI] = useState(start);
  const [mode, setMode] = useState(STEPS[start].mode); // a step's mode, or "opening" and "folding" on the way to it
  const [ready, setReady] = useState(true);
  const [tapped, setTapped] = useState(false); // the step's tap is done
  const [tap, setTap] = useState(null);        // the word she tapped, as in Anden.jsx
  const [ring, setRing] = useState(null);
  const [away, setAway] = useState(false); // the paper has no place on the home screen today
  const film = useRef(), sheet = useRef(), top = useRef(), bottom = useRef(), at = useRef(), under = useRef(), alive = useRef(true);
  const step = STEPS[i], last = i === STEPS.length - 1;
  const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const t = ms => calm ? 1 : ms;
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  const go = k => { setTapped(false); setI(k); };

  // the bundle falls; the bow can be pulled once it lies still
  useEffect(() => {
    if (mode !== "tied") return;
    setReady(false);
    const thud = setTimeout(() => play("stamp"), t(430)), still = setTimeout(() => setReady(true), t(1000));
    return () => { clearTimeout(thud); clearTimeout(still); };
  }, [mode]);

  const untie = async () => {
    if (mode !== "tied" || !ready) return;
    setMode("opening"); play("whoosh");
    await sleep(t(550));
    if (!alive.current) return;
    const ease = "cubic-bezier(.4, 0, .15, 1)";
    sheet.current.animate([{ transform: TIED }, { transform: "none" }], { duration: t(900), easing: ease, fill: "forwards" });
    bottom.current.animate([{ transform: "perspective(1400px) rotateX(-178deg)" }, { transform: "perspective(1400px) rotateX(0)" }], { duration: t(800), delay: t(350), easing: ease, fill: "both" });
    await sleep(t(1200));
    if (!alive.current) return;
    setMode("page"); setReady(true); go(2);
  };

  // folded again, the paper flies to its place on the home screen and the first real issue is there; on a day when it has
  // no place (a word of the day is there), it goes into Spiele
  const fold = async () => {
    setTap(null); setReady(false); setMode("folding"); go(5);
    await sleep(60); // the sheet and the home screen are drawn
    if (!alive.current) return;
    const box = film.current.getBoundingClientRect(), front = under.current?.querySelector(".an-front");
    const to = (front ?? under.current?.querySelector(".tabs button:nth-child(3)"))?.getBoundingClientRect();
    const ease = "cubic-bezier(.45, 0, .2, 1)", half = top.current.offsetHeight;
    setAway(!front);
    if (front) front.style.visibility = "hidden";
    bottom.current.animate([{ transform: "perspective(1400px) rotateX(0)" }, { transform: "perspective(1400px) rotateX(-178deg)" }], { duration: t(600), easing: ease, fill: "forwards" });
    play("whoosh");
    await sleep(t(450));
    if (!alive.current) return;
    if (to) {
      const k = front ? front.offsetWidth / box.width : .16, h = front ? front.offsetHeight / k : half;
      const x = to.left + to.width / 2 - box.left - box.width / 2, y = to.top + to.height / 2 - box.top - h * k / 2;
      sheet.current.animate([{ transform: "none" }, { transform: `translate(${x}px, ${y}px) scale(${k}) rotate(${front ? -1.5 : 8}deg)` }], { duration: t(850), easing: ease, fill: "forwards" });
      top.current.animate([{ height: `${half}px` }, { height: `${h}px` }], { duration: t(850), easing: ease, fill: "forwards" });
    }
    await sleep(t(850));
    if (!alive.current) return;
    if (front) front.style.visibility = "";
    play("stamp");
    sheet.current.animate([{ opacity: 1 }, { opacity: 0 }], { duration: t(300), fill: "forwards" });
    await sleep(t(320));
    if (alive.current) { setMode("home"); setReady(true); }
  };

  // the last step: a ring on Spiele
  useEffect(() => {
    if (!step.spot || mode !== "home") return setRing(null);
    const b = under.current?.querySelector(".tabs button:nth-child(3)")?.getBoundingClientRect(), box = film.current.getBoundingClientRect();
    if (b) setRing({ left: b.left - box.left - 6, top: b.top - box.top - 6, width: b.width + 12, height: b.height + 12 });
  }, [i, mode]);

  const next = () => last ? done() : i === 4 ? fold() : (STEPS[i + 1].mode !== mode && setMode(STEPS[i + 1].mode), go(i + 1));

  // on the page, as in Anden.jsx; from the third step on
  const click = ev => {
    if (i < 3) return;
    const w = ev.target.closest(".an-w");
    if (w) {
      const s = +w.dataset.s, k = +w.dataset.k;
      setTap(tap?.s === s && tap.k === k ? null : { s, k, el: w });
      if (step.wait === "word" && !tapped) { setTapped(true); play("ding"); }
    } else if (tap && !ev.target.closest(".an-pop")) setTap(null);
  };
  const satz = () => { setTap({ ...tap, satz: true }); if (!tapped) { setTapped(true); play("ding"); } };

  const w = Math.min(innerWidth, 480), h = innerHeight / 2;
  const bundle = mode === "tied" || mode === "opening", hint = mode !== "opening" && step.wait && !tapped && (step.wait === "satz" && !tap ? HINT.word : HINT[step.wait]);
  return (
    <div ref={film} className={`film n0 ${mode} ${hint ? `wait-${step.wait}` : ""}`}>
      {(mode === "folding" || mode === "home") && <div className="n0-home" ref={under} inert="">{home}</div>}
      {(mode === "floor" || bundle) && <Platform />}
      {bundle && (
        <button className="n0-bundle" onClick={untie} aria-label="Die Schnur aufmachen">
          {[0, 45, 90, 135, 180, 225, 270, 315].map(a => <i key={a} className="n0-dust" style={{ "--a": `${a + 12}deg` }} />)}
          <div className="n0-stack" style={{ height: h, transform: TIED }} />
          <Sheet at={sheet} top={top} bottom={bottom} />
          <div className="n0-tie" style={{ height: h, transform: TIED }}><Twine w={w} h={h} /></div>
        </button>
      )}
      {mode === "page" && (
        <div className="n0-scroll">
          <div className="an-read n0-read" ref={at} onClick={click}>
            <Page tap={tap} />
            {tap && <Pop key={`${tap.s} ${tap.k}`} paper={PAPER} tap={tap} deck={[]} at={at} add={false} floor={GUIDE}
              close={() => setTap(null)} satz={i === 4 ? satz : null} />}
          </div>
        </div>
      )}
      {mode === "folding" && <Sheet at={sheet} top={top} bottom={bottom} />}
      {ring && <i className="n0-ring" style={ring} />}
      {/* the picture's ink: light and dark become paper and the app's blue */}
      <svg width="0" height="0" aria-hidden="true" style={{ position: "absolute" }}>
        <filter id="n0-ink" colorInterpolationFilters="sRGB">
          <feColorMatrix type="matrix" values=".3 .59 .11 0 0 .3 .59 .11 0 0 .3 .59 .11 0 0 0 0 0 1 0" />
          <feComponentTransfer><feFuncR type="table" tableValues=".1 .22 .52 .86 .98" /><feFuncG type="table" tableValues=".17 .3 .6 .88 .97" /><feFuncB type="table" tableValues=".35 .5 .74 .9 .94" /></feComponentTransfer>
        </filter>
      </svg>
      {mode !== "home" && mode !== "folding" && <Skip onClick={done} />}
      {mode !== "opening" && mode !== "folding" && (mode !== "tied" || ready) && (
        <Guide i={i} total={STEPS.length} say={tapped && step.done ? step.done : away && step.away ? step.away : step.say} center={mode === "floor"} label={step.next ?? "Weiter"}
          ready={ready} hint={hint} onNext={next} />
      )}
    </div>
  );
}
