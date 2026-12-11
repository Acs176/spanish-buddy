// The news film of the halfway stop and the fiestas: Adrián takes Angela along the day's route on a model-railway
// diorama (ruta3d.js), into the bar at the stop (BarScene.js, in its guided mode) and to the fiestas at the end of the
// line (Trip.jsx Report). Shown once, from NEWS in Welcome.jsx; loaded only then, with three.js.
// start: the step to begin at (sketches/novedades.html?paso=5, to work on one step).
import { useEffect, useRef, useState } from "react";
import { speak } from "../App.jsx";
import { Report } from "../Trip.jsx";
import { SIGHTS } from "../sights.js";
import { routeFor, stampDay } from "../Ticket.jsx";
import { barMusic, play } from "../sound.js";
import { today } from "../srs.js";
import { Guide, Skip } from "./Guide.jsx";
import { routeScene } from "./ruta3d.js";

const route = routeFor(), [A, , M, , E] = route;
const [sight, word, de] = SIGHTS[M] ?? ["Zehn Minuten Aufenthalt: die Beine vertreten, einen café con leche am Bahnhof.", "el andén", "der Bahnsteig"];

// what Adrián says at each step, and what the step does: the scene it shows, the camera, what she has to tap to go on
const STEPS = [
  { scene: "intro", say: "¡Hola, Angela! Dein Zug hat etwas Neues gelernt. Komm mit, ich zeig's dir!", next: "Zeig mal" },
  { scene: "route", view: "wide", say: `Das ist deine Strecke für heute: 15 Karten, von ${A} bis ${E}.` },
  { scene: "route", view: "train", run: [0, .5, 6.5], say: `Neu: Nach 10 Karten hält der Zug auf halber Strecke, in ${M}.` },
  { scene: "route", view: "polop", say: "Zehn Minuten Pause. Und wo verbringt man die in Spanien? ¡En el bar de la estación! ☕", next: "Rein da" },
  { scene: "bar", focus: null, say: "Hier ist alles echt: Was auf der Theke liegt, kannst du antippen." },
  { scene: "bar", focus: "napkin", say: "Auf der Serviette steht meine Notiz: was es im Ort zu sehen gibt." },
  { scene: "bar", focus: "receipt", say: "Der Kassenbon zeigt, wie deine erste Etappe gelaufen ist." },
  { scene: "bar", focus: "flag", wait: "listen", say: "Das Fähnchen auf der Tapa ist das Wort des Ortes. Tipp mal drauf!", done: "¡Eso es! So klingt es." },
  { scene: "bar", focus: "key", say: "Keine Lust mehr heute? Nimm den Schlüssel der Fonda: Du bleibst im Ort, ohne Stempel. Der Zug wartet auf dich." },
  { scene: "bar", focus: "ticket", wait: "go", say: "Und mit der Fahrkarte geht's weiter. Tipp drauf, wir fahren los!" },
  { scene: "route", view: "train", run: [.5, 1, 5], say: `Noch 5 Karten bis ${E}…` },
  { scene: "fiesta", say: "Und am Ziel feiert der Ort ein Fest für dich! 🎉" },
  { scene: "fiesta", wait: "row", say: "Im Programm stehen deine Wörter, je nachdem, wann sie wiederkommen. Tipp auf eine Zeile!", done: "Genau: So siehst du sie auf Deutsch." },
  { scene: "end", say: "Das war's! ¡Buen viaje, Angela! 💛", next: "¡Vamos!" },
];
const HINT = { listen: "👆 aufs Fähnchen", go: "👆 auf die Fahrkarte", row: "👆 auf eine Zeile" };

// a trip for the poster: fifteen words, a couple missed on the way
const day = today(), card = ivl => ({ st: "review", ivl, ease: 2.5, lapses: 0, due: day + ivl, seen: day, last: day });
const LOG = [["la mochila", "der Rucksack", 1], ["escalar", "klettern", 1], ["la cuerda", "das Seil", 3], ["la cima", "der Gipfel", 1, 1],
  ["el andén", "der Bahnsteig", 4], ["mañana", "morgen", 12], ["la semana", "die Woche", 25], ["ahora", "jetzt", 47], ["después", "danach", 2, 2],
  ["el billete", "die Fahrkarte", 1], ["la estación", "der Bahnhof", 9], ["el tren", "der Zug", 130], ["la playa", "der Strand", 1], ["un beso", "ein Kuss", 6], ["tarde", "spät", 1]]
  .flatMap(([es, d, ivl, r], i) => [...(r ? [{ w: { es, de: d }, key: es, r, after: { st: "learn" } }] : []), { w: { es, de: d }, key: es, r: 3, before: i % 3 ? card(5) : undefined, after: card(ivl) }]);

export default function Parada({ done, start = 0 }) {
  const [i, setI] = useState(start);
  const [scene, setScene] = useState("intro");
  const [ready, setReady] = useState(true);   // the step's own motion is over: Weiter can go on
  const [tapped, setTapped] = useState(false); // the step's tap is done
  const [cards, setCards] = useState(start >= 10 ? 15 : start >= 3 ? 10 : 0);
  const routeCanvas = useRef(null), barCanvas = useRef(null), veil = useRef(null);
  const ruta = useRef(null), bar = useRef(null), radio = useRef(null), waiting = useRef(null);
  const step = STEPS[i], last = i === STEPS.length - 1;
  const next = () => setI(k => Math.min(STEPS.length - 1, k + 1));
  const cover = (on, ms = 500) => new Promise(r => { const v = veil.current; if (v) { v.style.transition = `opacity ${ms}ms ease`; v.style.opacity = on ? 1 : 0; } setTimeout(r, ms); });

  useEffect(() => {
    let gone = false;
    routeScene(routeCanvas.current, { towns: route }).then(s => {
      if (gone) return s.stop();
      ruta.current = s;
      if (start >= 3) s.run(start >= 10 ? 1 : .5, start >= 10 ? 1 : .5, .01);
    }, () => done()); // no 3D on this phone: the film is skipped, nothing else depends on it
    return () => { gone = true; ruta.current?.stop(); bar.current?.stop(); radio.current?.stop(); };
  }, []);

  // each step: get its scene ready, then let it run
  useEffect(() => {
    let off = false;
    setTapped(false); waiting.current = step.wait ?? null;
    (async () => {
      while (!ruta.current) { await new Promise(r => setTimeout(r, 50)); if (off) return; }
      if (step.scene === "route" || step.scene === "intro" || step.scene === "end") {
        if (scene === "bar") { await cover(true, 450); bar.current?.stop(); bar.current = null; radio.current?.stop(); radio.current = null; }
        if (scene === "fiesta") await cover(true, 450);
        if (off) return;
        setScene(step.scene);
        if (step.scene === "intro") ruta.current.view("wide");
        if (step.scene === "end") ruta.current.view("end", 1);
        if (step.view) ruta.current.view(step.view, step.run ? 2.4 : 1.4);
        cover(false, 600);
        if (step.run) {
          setReady(false);
          const [from, to, secs] = step.run;
          setTimeout(() => !off && play("train"), (secs - 2.6) * 1000); // the whistle, and the train slowing into the station
          await ruta.current.run(from, to, secs, t => setCards(Math.round(t <= .5 ? t * 20 : 10 + (t - .5) * 10)));
          if (off) return;
          if (to === 1) { await new Promise(r => setTimeout(r, 900)); if (!off) next(); return; } // straight on to the fiestas
          ruta.current.view("polop", 1.2);
        }
        setReady(true);
      }
      if (step.scene === "bar") {
        if (!bar.current) {
          setReady(false);
          await ruta.current.dive(); await cover(true, 400);
          if (off) return;
          setScene("bar");
          const d = new Date();
          const { barScene } = await import("../BarScene.js");
          bar.current = await barScene(barCanvas.current, { town: M, next: E, left: 5, cards: 10, first: 9, sight, word, de, day: stampDay(), date: `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}` }, {
            onListen: () => { speak(word); if (waiting.current === "listen") { waiting.current = null; setTapped(true); } },
            onGo: () => { if (waiting.current === "go") { waiting.current = null; next(); } },
            fade: k => { const v = veil.current; if (v) { v.style.transition = "none"; v.style.opacity = k; } },
            onReady: () => { cover(false, 900); bar.current?.reveal(); },
          });
          radio.current = barMusic();
          await new Promise(r => setTimeout(r, 1600));
          setReady(true);
        }
        bar.current.focus(step.focus);
        bar.current.allow(step.wait === "go" ? ["go"] : ["listen"]);
      }
      if (step.scene === "fiesta") { if (scene !== "fiesta") { await cover(true, 300); setScene("fiesta"); cover(false, 700); } setReady(true); }
    })();
    return () => { off = true; };
  }, [i]);

  // the diorama rests while the bar or the poster covers it
  useEffect(() => { ruta.current?.pause(scene === "bar" || scene === "fiesta"); }, [scene]);

  // on the poster: a tap on a row of the programme
  const onPoster = e => { if (waiting.current === "row" && e.target.closest(".fx-acts li")) { waiting.current = null; setTapped(true); } };
  const say = tapped && step.done ? step.done : step.say;

  return (
    <div className={`film scene-${scene}`}>
      <canvas ref={routeCanvas} className="film-stage" />
      <canvas ref={barCanvas} className="film-stage film-bar" style={{ visibility: scene === "bar" ? "visible" : "hidden" }} />
      {scene === "fiesta" && (
        <div className="film-fiesta" onClick={onPoster}>
          <Report log={LOG} start={Date.now() - 4 * 6e4} route={route} arrived stamp next={next} />
        </div>
      )}
      {scene === "route" && <div className="film-count" aria-live="polite"><small>Karten</small><b>{cards}</b><span>/ 15</span></div>}
      <div ref={veil} className="film-veil" />
      {!last && <Skip onClick={done} />}
      <Guide i={i} total={STEPS.length} say={say} center={scene === "intro" || scene === "end"} label={step.next ?? "Weiter"} ready={ready}
        hint={step.wait && !tapped && HINT[step.wait]} onNext={last ? done : next} />
    </div>
  );
}
