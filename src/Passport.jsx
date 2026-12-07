// The train passport: each day the train arrives (Ticket.jsx), the destination stamps it. Three places:
// PassportPeek, tucked behind the home ticket with her streak; Arrival, the stamping right after the day's cards (3D in
// StampScene.js, loaded only then); Passport, the passport itself: streak, the month's stamps, tomorrow, the collection
// (the destinations, and below a cut the Costa Blanca), where a stamp she has opens to its sheet.
import { useEffect, useMemo, useRef, useState } from "react";
import { ABOUT, DESTINATIONS, INK, PLACES, stampSVG } from "./stamps.js";
import { loadDiary, streak, best, dateOf, dayOf } from "./diary.js";
import { routeFor } from "./Ticket.jsx";
import { today } from "./srs.js";
import { play } from "./sound.js";

const Stamp = ({ city, day, size, rot = 0, ghost, blind }) => (
  <span className="stamp-art" dangerouslySetInnerHTML={{
    __html: stampSVG(city, day, { size, rot, ink: blind ? "#cdbf9f" : ghost ? "#b8a98a" : INK[city], filter: ghost || blind ? "" : "ink", opacity: ghost ? .6 : blind ? 1 : .93 }),
  }} />
);
// rubber-stamp ink: pores and blots, uneven edges; once per screen that shows stamps
const InkDefs = () => (
  <svg width="0" height="0" style={{ position: "absolute" }} aria-hidden="true">
    <filter id="ink" x="-5%" y="-5%" width="110%" height="110%">
      <feTurbulence type="fractalNoise" baseFrequency=".75" numOctaves="3" seed="3" result="speck" />
      <feColorMatrix in="speck" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -2 1.75" result="specm" />
      <feTurbulence type="fractalNoise" baseFrequency=".018" numOctaves="2" seed="11" result="blot" />
      <feColorMatrix in="blot" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 -1.3 1.45" result="blotm" />
      <feComposite in="specm" in2="blotm" operator="arithmetic" k1="1" result="mask" />
      <feComposite in="SourceGraphic" in2="mask" operator="in" result="inked" />
      <feTurbulence type="turbulence" baseFrequency=".04" numOctaves="2" seed="5" result="warp" />
      <feDisplacementMap in="inked" in2="warp" scale="3.2" />
    </filter>
  </svg>
);
const tilt = day => (day * 37) % 19 - 9; // each stamp leans its own way, the same every time
const Cars = ({ n, fresh }) => (
  <span className="pp-cars" aria-hidden="true">
    {Array.from({ length: 7 }, (_, i) => <i key={i} className={i < n ? (fresh && i === n - 1 ? "on new" : "on") : ""} />)}
  </span>
);

// ---------- home ----------
export function PassportPeek({ open }) {
  const n = streak(loadDiary(), today());
  return (
    <button className="pp-peek" onClick={open} aria-label={`Reisepass öffnen${n ? `, ${n} ${n === 1 ? "Tag" : "Tage"} in Folge` : ""}`}>
      <b>{n}</b><small>{n === 1 ? "día" : "días"}</small>
    </button>
  );
}

// ---------- arrival ----------
// day: the day just stamped. 3D when the phone can, else the open passport flat, as a picture.
export function Arrival({ day, done, passport }) {
  const diary = loadDiary(), route = routeFor(day);
  const entry = diary[day] ?? { from: route[0], to: route[4], cards: 15 };
  const n = Math.max(1, streak(diary, day)), before = useMemo(() => monthStamps(diary, day).filter(s => s.day !== day), []);
  const canvas = useRef(null);
  const [hit, setHit] = useState(false), [flat, setFlat] = useState(() => matchMedia("(prefers-reduced-motion: reduce)").matches);
  useEffect(() => {
    if (flat) { setHit(true); return; }
    let scene, gone = false;
    import("./StampScene.js")
      .then(m => m.stampScene(canvas.current, { city: entry.to, from: entry.from, cards: entry.cards, day, before, onHit: () => { play("stamp"); setHit(true); } }))
      .then(s => { scene = s; if (gone) s.stop(); else if (import.meta.env.DEV) window.stampScene = s; }, () => setFlat(true)); // no WebGL: the flat one
    return () => { gone = true; scene?.stop(); };
  }, [flat]);
  return (
    <div className={`arrival ${hit ? "hit" : ""}`}>
      <div className="ar-rays" aria-hidden="true" />
      {!flat && <canvas ref={canvas} className="ar-scene" aria-hidden="true" />}
      <div className="ar-ui">
        <small className="ar-kicker">Tagesziel geschafft</small>
        <h2>¡Llegada a <em>{entry.to}</em>!</h2>
        <p className="ar-route"><span>{entry.from}</span><i aria-hidden="true" /><span>{entry.to}</span></p>
        {flat && <FlatSpread before={before} city={entry.to} day={day} />}
        <div className="ar-bottom">
          <div className="ar-ticket">
            <button className="ar-tk-main" onClick={passport} aria-label={`${n} ${n === 1 ? "Tag" : "Tage"} in Folge · Mein Reisepass`}>
              <span className="ar-flip" aria-hidden="true"><span>{n - 1}</span><span>{n}</span></span>
              <span className="ar-txt" aria-hidden="true"><b>{n === 1 ? "día seguido" : "días seguidos"}</b><Cars n={Math.min(n, 7)} fresh={hit} /><small>Reisepass ansehen ›</small></span>
            </button>
            <button className="ar-tk-stub" onClick={done}>
              <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6" /></svg>Weiter
            </button>
          </div>
        </div>
      </div>
      {flat && <InkDefs />}
    </div>
  );
}
const FlatSpread = ({ before, city, day }) => (
  <div className="ar-flat" aria-hidden="true">
    <div className="ar-leaf">{before.slice(-2).map((s, i) => <span key={s.day} style={{ left: i ? 58 : 6, top: i ? 100 : 26 }}><Stamp city={s.city} day={s.day} size={92} rot={tilt(s.day)} /></span>)}</div>
    <div className="ar-leaf"><span style={{ left: 12, top: 34 }}><Stamp city={city} day={day} size={128} rot={-9} /></span></div>
  </div>
);
// this month's stamps up to day, oldest first
function monthStamps(diary, day) {
  const d = dateOf(day), first = dayOf(d.getUTCFullYear(), d.getUTCMonth(), 1);
  return Object.keys(diary).map(Number).filter(k => k >= first && k <= day).sort((a, b) => a - b).map(k => ({ day: k, city: diary[k].to, ...diary[k] }));
}

// ---------- the passport ----------
const WEEK = ["SO", "MO", "DI", "MI", "DO", "FR", "SA"];
// how crooked each Costa Blanca stamp sits on its page
const SCATTER = [-8, 5, -3, 7, -6, 4, -10, 6, -4, 9, -5];
const MONTHS = ["Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio", "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"];
export function Passport({ done }) {
  const diary = loadDiary(), now = today(), n = streak(diary, now), top = best(diary), total = Object.keys(diary).length;
  const [month, setMonth] = useState(() => { const d = dateOf(now); return [d.getUTCFullYear(), d.getUTCMonth()]; });
  const [open, setOpen] = useState(null);
  const [y, m] = month, first = dayOf(y, m, 1), days = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  const lead = (dateOf(first).getUTCDay() + 6) % 7; // weeks start on Monday
  const oldest = Math.min(now, ...Object.keys(diary).map(Number)), shift = k => setMonth(([a, b]) => [a + Math.floor((b + k) / 12), (b + k + 12) % 12]);
  const tomorrow = routeFor(now + 1), got = new Set(Object.values(diary).map(e => e.to));
  // the days a collected stamp was stamped, oldest first: only a stamp she has can be opened
  const visits = typeof open === "string" ? Object.keys(diary).map(Number).filter(k => diary[k].to === open).sort((a, b) => a - b) : [];
  return (
    <div className="screen passport">
      <InkDefs />
      <section className="pp-cover">
        <button className="pp-x" onClick={done} aria-label="Schließen">
          <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6 6 18" /></svg>
        </button>
        <svg className="pp-emblem" width="38" height="38" viewBox="0 0 24 24" aria-hidden="true"><g fill="none" stroke="currentColor" strokeWidth="1">
          <circle cx="12" cy="12" r="10.5" />{[0, 90, 180, 270].map(r => <ellipse key={r} cx="12" cy="7" rx="2.6" ry="4.6" transform={`rotate(${r} 12 12)`} />)}<circle cx="12" cy="12" r="1.8" />
        </g></svg>
        <small>Pasaporte del tren</small>
        <h2>Diario de <em>Angela</em></h2>
        <div className="pp-streak"><b>{n}</b><strong>{n === 1 ? "día seguido" : "días seguidos"}</strong></div>
        <div className="pp-stats">
          <span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 4h8v5a4 4 0 0 1-8 0Z" /><path d="M8 6H5.5a2.5 2.5 0 0 0 2.6 3.4M16 6h2.5a2.5 2.5 0 0 1-2.6 3.4M12 13v4M8.5 20h7M10 17h4" /></svg>
            <span><small>Rekord</small><b>{top} <span>{top === 1 ? "día" : "días"}</span></b></span>
          </span>
          <span>
            <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9.5 4.5a2.5 2.5 0 0 1 5 0c0 1.6-1 2.6-1 4.5h-3c0-1.9-1-2.9-1-4.5ZM5 12h14v3H5ZM6.5 18.5h11" /></svg>
            <span><small>Stempel</small><b>{total}</b></span>
          </span>
        </div>
        <div className="pp-week">
          {Array.from({ length: 7 }, (_, i) => now - 6 + i).map(k => (
            <span key={k} className={diary[k] ? "on" : k === now ? "now" : ""}>
              <i>{diary[k] && <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5" /></svg>}</i>
              {WEEK[dateOf(k).getUTCDay()]}
            </span>
          ))}
        </div>
      </section>
      <div className="pp-pinned">
      <section className="pp-page">
        <div className="pp-month">
          <button onClick={() => shift(-1)} disabled={first <= oldest} aria-label="Vorheriger Monat">‹</button>
          <h3>{MONTHS[m]} <em>{y}</em></h3>
          <button onClick={() => shift(1)} disabled={first + days > now} aria-label="Nächster Monat">›</button>
        </div>
        <div className="pp-grid">
          {["MO", "DI", "MI", "DO", "FR", "SA", "SO"].map(w => <b key={w}>{w}</b>)}
          {Array.from({ length: lead }, (_, i) => <span key={"x" + i} />)}
          {Array.from({ length: days }, (_, i) => {
            const k = first + i, e = diary[k];
            if (e) return <button key={k} className="pp-day got" onClick={() => setOpen(k)} aria-label={`${i + 1}. ${e.from} → ${e.to}`}><Stamp city={e.to} day={k} size={62} rot={tilt(k)} /></button>;
            return <span key={k} className={`pp-day ${k < now ? "past" : ""} ${k === now ? "now" : ""} ${k === now + 1 ? "next" : ""}`}>{i + 1}{k === now + 1 && <small>mañana</small>}</span>;
          })}
        </div>
      </section>
      </div>
      <section className="pp-tomorrow">
        <Stamp city={tomorrow[4]} size={70} rot={-6} ghost />
        <span><small>Morgen wartet</small><b>{tomorrow[0]} → {tomorrow[4]}</b><i>{got.has(tomorrow[4]) ? "noch ein Stempel davon" : "ein neuer Stempel für dich"}</i></span>
      </section>
      <section className="pp-page pp-coll">
        <h4><span>Gesammelte Stempel</span><span>{DESTINATIONS.filter(c => got.has(c)).length} / {DESTINATIONS.length}</span></h4>
        <div className="pp-dest">{DESTINATIONS.map(c => got.has(c)
          ? <button key={c} onClick={() => setOpen(c)}><Stamp city={c} size={76} />{c}</button>
          : <span key={c} className="no"><Stamp city={c} size={76} blind />{c}</span>)}</div>
        <div className="pp-cut" aria-hidden="true">
          <svg viewBox="0 0 24 24"><circle cx="6" cy="7" r="3" /><circle cx="6" cy="17" r="3" /><path d="M8.6 8.6 20 18M8.6 15.4 20 6" /></svg>
        </div>
        <header className="pp-visited"><small>Costa Blanca · {PLACES.filter(p => got.has(p.name)).length} / {PLACES.length}</small><h4>Hier warst du <em>schon!</em></h4></header>
        <div className="pp-scatter">
          {PLACES.map(({ name }, i) => got.has(name)
            ? <button key={name} onClick={() => setOpen(name)} aria-label={name}><Stamp city={name} size={116} rot={SCATTER[i % SCATTER.length]} /></button>
            : <span key={name} className="no" aria-label={`${name} · noch nicht`}><Stamp city={name} size={116} rot={SCATTER[i % SCATTER.length]} blind /></span>)}
        </div>
      </section>
      <div className={`sheet-bg ${open ? "open" : ""}`} onClick={() => setOpen(null)} />
      <div className={`sheet pp-sheet ${open ? "open" : ""}`} role="dialog" aria-label="Stempel">
        <i className="grip" aria-hidden="true" />
        {typeof open === "string" && <>
          <Stamp city={open} size={200} rot={-4} />
          <small className="pp-kicker">{DESTINATIONS.includes(open) ? "Gesammelt" : "Hier warst du schon"}</small>
          <h3>{open}</h3>
          <p>{ABOUT[open]}</p>
          <i className="pp-rule" aria-hidden="true" />
          <dl className="pp-when">
            <div><dt>Erster Stempel</dt><dd>{dateOf(visits[0]).toLocaleDateString("de-DE", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" })}</dd></div>
            <div><dt>Gestempelt</dt><dd>{visits.length}×</dd></div>
          </dl>
        </>}
        {typeof open === "number" && <>
          <Stamp city={diary[open].to} day={open} size={190} rot={tilt(open) / 2} />
          <small className="pp-kicker">Llegada</small>
          <h3>{diary[open].to}</h3>
          <p>desde {diary[open].from}</p>
          <i className="pp-rule" aria-hidden="true" />
          <dl className="pp-when">
            <div><dt>Datum</dt><dd>{dateOf(open).toLocaleDateString("de-DE", { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" })}</dd></div>
            <div><dt>Ankunft</dt><dd>{new Date(diary[open].at).toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit" })} Uhr</dd></div>
          </dl>
        </>}
      </div>
    </div>
  );
}
