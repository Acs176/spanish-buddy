// A sketch (not part of the app): the halfway stop of every route and the two ends of the ride, drawn with the real
// components from src/Trip.jsx. Open /sketches/trip.html with the dev server running.
import { createRoot } from "react-dom/client";
import "../src/styles.css";
import { Halt, Report } from "../src/Trip.jsx";
import { ROUTES } from "../src/Ticket.jsx";
import { today } from "../src/srs.js";

const day = today();
const card = ivl => ({ st: "review", ivl, ease: 2.5, lapses: 0, due: day + ivl, seen: day, last: day });
const W = [
  ["la mochila", "der Rucksack", 1], ["escalar", "klettern", 1], ["la cuerda", "das Seil", 3], ["la cima", "der Gipfel", 1, 1],
  ["el andén", "der Bahnsteig", 4], ["mañana", "morgen", 12], ["la semana", "die Woche", 25], ["ahora", "jetzt", 47],
  ["después", "danach, später", 2, 2], ["el billete", "die Fahrkarte", 1], ["la estación", "der Bahnhof", 9],
  ["el tren", "der Zug", 130], ["la playa", "der Strand", 1], ["un beso", "ein Kuss", 6], ["tarde", "spät", 1],
];
// one answer per word, a few with a Nochmal (r 1) or a Schwer (r 2) on the way; new words have no card before
const log = W.flatMap(([es, de, ivl, r], i) => [
  ...(r ? [{ w: { es, de }, key: es, r, before: i % 3 ? card(5) : undefined, after: { st: "learn" } }] : []),
  { w: { es, de }, key: es, r: 3, before: i % 3 ? card(5) : undefined, after: card(ivl) },
]);
const noop = () => {};
const start = Date.now() - 4 * 6e4;

const frames = [
  ["Al final del viaje (con sello)", <Report log={log} start={start} route={ROUTES[8]} arrived next={noop} />],
  ["Si se baja en la parada (sin sello)", <Report log={log.slice(0, 13)} start={start} route={ROUTES[8]} arrived={false} next={noop} />],
  ...ROUTES.map(r => [`Parada: ${r[2]} (ruta ${r[0]}–${r[4]})`, <Halt route={r} log={log.slice(0, 13)} left={5} go={noop} leave={noop} />]),
];

// #3 shows only the fourth frame, full screen, as on the phone
const one = location.hash && frames[+location.hash.slice(1)];
if (one) document.body.className = "one";
createRoot(document.getElementById("root")).render(one ? one[1] : frames.map(([t, el], i) => (
  <figure key={i}><figcaption>{t}</figcaption><div className="phone">{el}</div></figure>
)));
