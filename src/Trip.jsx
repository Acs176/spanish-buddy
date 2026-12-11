// The day's ride in two legs (Lagen, srs.js lageNext). The first leg ends at the halfway stop, the middle town of the
// day's route: a coffee at the station bar (BarScene.js), with a sight and a word, then on to the end of the line, where
// the stamp is, or off the train for today, without it. At the end of the ride the town at the end of the line puts on
// its fiestas in her honour: the programme is the words of the trip, by when each comes back; postponed if she got off.
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { Duo, Speak, Top, speak } from "./App.jsx";
import { stampDay } from "./Ticket.jsx";
import { today } from "./srs.js";
import { barMusic, play } from "./sound.js";

// the halfway stops (the third town of each route in Ticket.jsx): what to see, and a word to take from the platform
export const SIGHTS = {
  Cuenca: ["Die Casas Colgadas hängen über der Schlucht des Huécar, als wollten sie gleich hinunterspringen. Über die rote Eisenbrücke San Pablo geht man zu Fuß hinüber.", "colgado", "hängend"],
  Teulada: ["Ein Dorf aus goldgelbem Tosca-Stein auf dem Hügel; unten am Meer gehört Moraira dazu. Zwischen den Weinbergen wächst die Moscatel-Traube.", "la uva", "die Traube"],
  Castalla: ["Über den Dächern thront die Burg auf ihrem Hügel. Hier isst man „gazpacho“: keine kalte Suppe, sondern ein heißer Eintopf mit Fladenbrot.", "el castillo", "die Burg"],
  Jaén: ["Ringsum ein Meer aus Olivenbäumen: Keine Provinz der Welt macht mehr Olivenöl. Über der Stadt wacht die Burg Santa Catalina.", "el aceite de oliva", "das Olivenöl"],
  "El Campello": ["Ein Fischerort mit seinem Wachturm am Hafen. Gleich daneben liegen die Ruinen der Illeta dels Banyets, Tausende Jahre alt.", "el puerto", "der Hafen"],
  Torrevieja: ["Hier ist ein See rosa: Winzige Algen färben die Laguna Salada pink. Seit Jahrhunderten gewinnt man aus ihr Salz.", "la sal", "das Salz"],
  Logroño: ["Die Hauptstadt der Rioja. In der Calle Laurel reiht sich eine Tapas-Bar an die nächste, dazu ein Glas Rioja.", "el vino tinto", "der Rotwein"],
  Albaida: ["Ein ruhiges Städtchen im Tal, mit einem Museum voller Puppen aus aller Welt: dem Museu Internacional de Titelles.", "la marioneta", "die Marionette"],
  Polop: ["Die Fuente de los Chorros: 221 Wasserspeier in einer langen Reihe, aus jedem fließt kaltes Bergwasser.", "la fuente", "der Brunnen"],
  León: ["Die Kathedrale ist fast mehr Glas als Stein: rund 1800 Quadratmeter bunte Fenster. Und zu jedem Getränk kommt oft eine Tapa gratis.", "la vidriera", "das bunte Kirchenfenster"],
  Villena: ["Im Museum liegt der Schatz von Villena, Goldschalen und Armreifen aus der Bronzezeit. Darüber steht die Burg de la Atalaya.", "el tesoro", "der Schatz"],
  Mutxamel: ["Mitten in der Huerta von Alicante, zwischen Gemüsegärten, Mandelbäumen und alten Landgütern.", "la huerta", "der Gemüsegarten"],
  Tarragona: ["Das römische Amphitheater liegt direkt am Meer. Bei Festen bauen die Leute hier „castells“: Türme aus Menschen, ganz oben ein Kind.", "la torre", "der Turm"],
  Albufereta: ["Ein Strand am Rand von Alicante. Auf dem Hügel daneben lag einmal die Römerstadt Lucentum.", "la playa", "der Strand"],
  Gata: ["Gata de Gorgos ist das Dorf der Gitarren: Seit über hundert Jahren werden sie hier von Hand gebaut. Dazu Körbe und Taschen aus Palmblättern.", "la guitarra", "die Gitarre"],
  Sevilla: ["Die Giralda war einmal ein Minarett und ist heute der Glockenturm der Kathedrale. Im Frühling duftet die ganze Stadt nach Orangenblüten.", "el azahar", "die Orangenblüte"],
  Benidorm: ["Hochhäuser wie in New York, aber mit Strand davor. Vom Balcón del Mediterráneo sieht man beide Buchten.", "el rascacielos", "der Wolkenkratzer"],
  Segovia: ["Das römische Aquädukt: rund 2000 Jahre alt und ohne einen Tropfen Mörtel gebaut. Danach gibt es „cochinillo“, Spanferkel.", "el acueducto", "das Aquädukt"],
};

// how the first answers of a leg went: the cards, and how many she knew straight away
const firsts = log => [...new Set(log.map(x => x.key))].map(k => log.find(x => x.key === k));

// the halfway stop: the bar's counter in 3D, where the things on it are the screen (BarScene.js); without WebGL, a card
export function Halt({ route, log, left, go, leave }) {
  const town = route[2], next = route[4];
  const [sight, es, de] = SIGHTS[town] ?? ["Zehn Minuten Aufenthalt: die Beine vertreten, einen café con leche am Bahnhof.", "el andén", "der Bahnsteig"];
  const f = firsts(log), right = f.filter(x => x.r >= 3).length;
  const canvas = useRef(null), veil = useRef(null), scene = useRef(null);
  const to = useRef(); to.current = { go, leave };
  const [flat, setFlat] = useState(false);
  const [up, setUp] = useState(false); // the cover with the town's name has lifted off the counter
  // the train pulls in under the town's name; once it stands, the radio in the bar
  useEffect(() => {
    play("train");
    let radio;
    const on = setTimeout(() => { radio = barMusic(); }, 2900);
    return () => { clearTimeout(on); radio?.stop(); };
  }, []);
  useEffect(() => {
    if (flat) return;
    let gone = false;
    const t0 = performance.now(), d = new Date(), date = `${String(d.getDate()).padStart(2, "0")}/${String(d.getMonth() + 1).padStart(2, "0")}`;
    import("./BarScene.js")
      .then(m => m.barScene(canvas.current, { town, next, left, cards: f.length, first: right, sight, word: es, de, day: stampDay(), date }, {
        onListen: () => speak(es), onGo: () => to.current.go(), onLeave: () => to.current.leave(),
        fade: k => { if (veil.current) veil.current.style.opacity = k; },
        // the name of the town stays long enough to read, then the cover lifts as she walks up to the bar
        onReady: () => setTimeout(() => { if (!gone) { setUp(true); scene.current?.reveal(); } }, Math.max(0, 2600 - (performance.now() - t0))), // as the train stands
      }))
      .then(s => { if (gone) s.stop(); else { scene.current = s; if (import.meta.env.DEV) window.barScene = s; } }, () => !gone && setFlat(true)); // no WebGL: the card
    return () => { gone = true; scene.current?.stop(); scene.current = null; };
  }, [flat]);
  const act = (name, fallback) => () => scene.current ? scene.current.act(name) : fallback();

  if (flat) return (
    <div className="screen halt">
      <Top done={leave} />
      <Duo adrian="happy" angela="happy" size={64} say={`¡Parada en ${town}! Zehn Minuten Aufenthalt.`} />
      <article className="card halt-card">
        <small className="halt-kicker">Zwischenhalt</small>
        <h2>{town}</h2>
        <p className="halt-sight">{sight}</p>
        <div className="halt-word">
          <small>Wort vom Bahnsteig</small>
          <p><b>{es}</b> <Speak text={es} /></p>
          <span>{de}</span>
        </div>
      </article>
      <p className="halt-leg">Erste Etappe geschafft: {f.length} {f.length === 1 ? "Karte" : "Karten"}, {right} auf Anhieb gewusst.</p>
      <div className="halt-go">
        <button className="btn primary" onClick={go}>Weiter nach {next}<small>noch {left} {left === 1 ? "Karte" : "Karten"} bis zum Stempel</small></button>
        <button className="btn ghost" onClick={leave}>Hier aussteigen<small>heute ohne Stempel, du kannst später weiterfahren</small></button>
      </div>
    </div>
  );
  return (
    <div className="bar-stop">
      <canvas ref={canvas} role="img" aria-label={`Die Theke der Bar am Bahnhof von ${town}: ein Kaffee, eine Serviette mit Adriáns Notiz, eine Tapa mit einem Fähnchen, eine Fahrkarte und ein Schlüssel`} />
      <div ref={veil} className="bar-veil" />
      <div className={`bar-cover ${up ? "up" : ""}`} aria-hidden="true">
        <small>Zwischenhalt</small>
        <h2>{town}</h2>
        <p>Zehn Minuten Aufenthalt</p>
      </div>
      {/* the three things on the counter, for a keyboard or a screen reader: out of sight until focused */}
      <div className="bar-keys">
        <button onClick={act("listen", () => speak(es))}>{es} anhören ({de})</button>
        <button onClick={act("go", go)}>Fahrkarte nehmen: weiter nach {next}, noch {left} {left === 1 ? "Karte" : "Karten"} bis zum Stempel</button>
        <button onClick={act("leave", leave)}>Schlüssel nehmen: heute in {town} bleiben, ohne Stempel</button>
      </div>
    </div>
  );
}

// when a card comes back: the rows of the programme
const WHEN = ["Hoy mismo", "Mañana", "Esta semana", "Este mes", "Más adelante"];
const when = (c, day = today()) => {
  if (!c || c.st === "learn") return 0;
  const d = c.due - day;
  return d <= 0 ? 0 : d === 1 ? 1 : d <= 7 ? 2 : d <= 31 ? 3 : 4;
};

// numbers in words, as a poster would print them: "quince tarjetas", "veintiún minutos"
const UNITS = ["cero", "un", "dos", "tres", "cuatro", "cinco", "seis", "siete", "ocho", "nueve", "diez", "once", "doce", "trece", "catorce", "quince",
  "dieciséis", "diecisiete", "dieciocho", "diecinueve", "veinte", "veintiún", "veintidós", "veintitrés", "veinticuatro", "veinticinco", "veintiséis",
  "veintisiete", "veintiocho", "veintinueve"];
const TENS = { 3: "treinta", 4: "cuarenta", 5: "cincuenta", 6: "sesenta", 7: "setenta", 8: "ochenta", 9: "noventa" };
export function words(n, fem) {
  if (n >= 100) return String(n);
  const s = n < 30 ? UNITS[n] : TENS[Math.floor(n / 10)] + (n % 10 ? " y " + UNITS[n % 10] : "");
  return fem ? s.replace(/ú?n$/, "una") : s;
}
const cap = s => s[0].toUpperCase() + s.slice(1);

// a line of big type that shrinks until it fits its column: long town names
function Fit({ className, children }) {
  const el = useRef(null);
  useLayoutEffect(() => {
    const e = el.current; e.style.fontSize = "";
    let px = parseFloat(getComputedStyle(e).fontSize);
    while (e.scrollWidth > e.clientWidth && px > 20) e.style.fontSize = `${--px}px`;
  }, [children]);
  return <span ref={el} className={className}>{children}</span>;
}

// bunting across the plaza, and the traca: one firecracker for each card of the trip, going off left to right
const along = (t, x0, y0, cx, cy, x1, y1) => [(1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1, (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1];
const BUNTING = ["#c0262d", "#f2c230", "#2f7a4f", "#f7f3e6", "#2a59a8"];
function Sky({ cards }) {
  const n = Math.min(cards, 30);
  return (
    <svg className="fx-sky" viewBox="0 0 412 112" aria-hidden="true">
      {[[-10, 6, 206, 76, 422, 6, 15], [-10, 40, 206, 104, 422, 40, 16]].map(([x0, y0, cx, cy, x1, y1, k], row) => (
        <g key={row}>
          <path d={`M${x0} ${y0} Q${cx} ${cy} ${x1} ${y1}`} fill="none" stroke="#5b4a35" strokeWidth="1.3" />
          {Array.from({ length: k - 1 }, (_, i) => {
            const [x, y] = along((i + 1) / k, x0, y0, cx, cy, x1, y1);
            return <path key={i} d={`M${x - 10} ${y} L${x + 10} ${y} L${x} ${y + 22}Z`} fill={BUNTING[(i + 1 + row * 2) % 5]} stroke="rgba(0,0,0,.18)" strokeWidth=".8" />;
          })}
        </g>
      ))}
      <path d="M8 22 Q206 56 404 22" fill="none" stroke="#2b2b2b" strokeWidth="1" strokeDasharray="2 2" opacity=".6" />
      {Array.from({ length: n }, (_, i) => {
        const [x, y] = along((i + .5) / n, 8, 22, 206, 56, 404, 22), style = { animationDelay: `${.4 + i * .12}s` };
        return (
          <g key={i}>
            <rect className="fx-pop" x={x - 3} y={y - 1} width="6" height="12" rx="1.5" fill="#b0161c" stroke="#5e0c10" strokeWidth=".8" style={style} />
            <circle className="fx-flash" cx={x} cy={y + 5} r="9" fill="#ffd86b" style={style} />
            <circle className="fx-puff" cx={x} cy={y + 2} r="9" fill="#d9d2c4" style={style} />
          </g>
        );
      })}
    </svg>
  );
}

// a row of the programme: when, and the words; a tap shows them in German
function Act({ label, items, missed }) {
  const [open, setOpen] = useState(false);
  return (
    <li className={open ? "open" : ""} onClick={() => setOpen(o => !o)}>
      <h3>{label}{items.some(x => missed(x.key)) && <span className="fx-ojo">¡ojo!</span>}</h3>
      <p>
        {items.map((x, i) => (
          <span key={x.key}>
            {missed(x.key)
              ? <span className="fx-ring">{x.w.es}<svg viewBox="0 0 80 30" preserveAspectRatio="none" aria-hidden="true"><path d="M6 16 C4 4 70 0 76 12 C80 26 14 30 4 20 C1 14 10 8 18 7" fill="none" stroke="#b0161c" strokeWidth="2.2" strokeLinecap="round" /></svg></span>
              : x.w.es}
            {i < items.length - 1 && ", "}
          </span>
        ))}
        <small><span>{items.map(x => x.w.de).join(", ")}</span></small>
      </p>
    </li>
  );
}

// the end of the ride: the fiestas of the town at the end of the line, the programme her words; postponed if she got off
export function Report({ log, start, route, arrived, stamp, next }) {
  const last = new Map();
  for (const x of log) last.set(x.key, x);
  const items = [...last.values()];
  const missed = k => log.some(x => x.key === k && x.r === 1); // the ones to keep an eye on: a Nochmal on the way
  const rows = WHEN.map((label, i) => ({ label, items: items.filter(x => when(x.after) === i) })).filter(r => r.items.length);
  const fresh = firsts(log).filter(x => !x.before).length;
  const mins = Math.max(1, Math.round((Date.now() - start) / 6e4));
  const date = new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" }).toUpperCase();
  useEffect(() => { play("done"); }, []);
  return (
    <div className="fx-wall">
      <div className={`screen fx ${arrived ? "" : "aplazado"}`}>
        <Sky cards={items.length} />
        <article className="fx-poster">
          <div className="fx-sheet">
            {!arrived && <div className="fx-strip"><b>APLAZADAS</b><small>El tren espera en {route[2]}.</small></div>}
            <p className="fx-kicker">Grandes</p>
            <span className="fx-fiestas">FIESTAS</span>
            <Fit className="fx-town">DE {route[4].toUpperCase()}</Fit>
            <p className="fx-honor">en honor a <b>Angela</b>,<br />{arrived ? "llegada" : "esperada"} en el tren de {route[0]}</p>
            <span className="fx-date">{date}</span>
            <p className="fx-orn" aria-hidden="true">✦ ❦ ✦</p>
            <h2 className="fx-programa">PROGRAMA</h2>
            <ul className="fx-acts">{rows.map(r => <Act key={r.label} label={r.label} items={r.items} missed={missed} />)}</ul>
            <p className="fx-organiza"><b>Organiza:</b> la Comisión de Fiestas. {cap(words(items.length, true))} {items.length === 1 ? "tarjeta" : "tarjetas"} en {words(mins)} {mins === 1 ? "minuto" : "minutos"}, {!fresh ? "ninguna nueva" : fresh === items.length ? (fresh === 1 ? "nueva" : "todas nuevas") : `${words(fresh, true)} de ellas ${fresh === 1 ? "nueva" : "nuevas"}`}.</p>
          </div>
        </article>
        <button className="fx-go" onClick={next}>
          {stamp ? "Zum Stempel" : "Weiter"}
          <small>{stamp ? `Dein Stempel für ${route[4]} wartet im Pass` : arrived ? "Der Stempel ist schon im Pass" : `Der Zug wartet in ${route[2]} auf dich`}</small>
        </button>
      </div>
    </div>
  );
}
