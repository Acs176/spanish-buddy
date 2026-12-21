import { useEffect, useRef, useState } from "react";
import { GOAL, doneToday, dueCount, minutes, today } from "./srs.js";

// The daily goal as a train ride: each day a route through Spain, five towns, the train arrives at the last one when the
// day's cards are done. It is a paper ticket: compact on the home screen, where tapping it boards the train, and wide
// above the flashcards, with its stub, where the little train moves on with every card.
// Half of them end in the Costa Blanca, where the stamps of the places she has been to are waiting.
export const ROUTES = [
  ["Madrid", "Toledo", "Cuenca", "Teruel", "Valencia"],
  ["Dénia", "Xàbia", "Teulada", "Benissa", "Calpe"],
  ["Villena", "Biar", "Castalla", "Onil", "Ibi"],
  ["Sevilla", "Córdoba", "Jaén", "Granada", "Málaga"],
  ["Alicante", "Sant Joan", "El Campello", "Finestrat", "Benidorm"],
  ["Murcia", "Orihuela", "Torrevieja", "Guardamar", "Santa Pola"],
  ["Bilbao", "Burgos", "Logroño", "Zaragoza", "Barcelona"],
  ["Valencia", "Xàtiva", "Albaida", "Cocentaina", "Alcoy"],
  ["Benidorm", "La Nucía", "Polop", "Callosa", "Guadalest"],
  ["Santiago", "Lugo", "León", "Oviedo", "Gijón"],
  ["Valencia", "Xàtiva", "Villena", "Elda", "Alicante"],
  ["Alicante", "Sant Joan", "Mutxamel", "Xixona", "Bussot"],
  ["Girona", "Barcelona", "Tarragona", "Castellón", "Valencia"],
  ["Elche", "Alicante", "Albufereta", "El Campello", "Villajoyosa"],
  ["Dénia", "Ondara", "Gata", "Xaló", "Bernia"],
  ["Cádiz", "Jerez", "Sevilla", "Mérida", "Cáceres"],
  ["Alicante", "El Campello", "Benidorm", "L'Alfàs", "Altea"],
  ["Salamanca", "Ávila", "Segovia", "Madrid", "Zaragoza"],
];
export const routeFor = (day = today()) => ROUTES[day % ROUTES.length];

// where the train is today: done of total cards, total = what she did plus what is still waiting, at most the goal.
// words: her whole deck, so a topic's round shows the same train.
export function trip(words, cards) {
  const done = Math.min(GOAL, doneToday(cards)), left = Math.min(dueCount(words, cards), GOAL - done);
  const total = done + left;
  return { done, left, total, pos: total ? done / total : done ? 1 : 0, arrived: done > 0 && !left };
}

// the line with its five stops and a little locomotive; it chugs while it rolls to a new place
export function RouteLine({ pos, route }) {
  const [moving, setMoving] = useState(false);
  const last = useRef(pos);
  useEffect(() => {
    if (pos === last.current) return;
    last.current = pos;
    setMoving(true);
    const id = setTimeout(() => setMoving(false), 900);
    return () => clearTimeout(id);
  }, [pos]);
  return (
    <span className={`route ${moving ? "moving" : ""}`} style={{ "--pos": pos }} aria-hidden="true">
      <i className="route-track" />
      {route.map((town, i) => <i key={town} className={`route-stop ${pos >= i / 4 - .001 ? "passed" : ""}`} style={{ "--at": i / 4 }} />)}
      <svg className="route-train" viewBox="0 0 34 20" width="34" height="20">
        <rect x="3" y="3" width="12" height="11" rx="2" fill="#2f4f9d" />
        <rect x="6" y="5.5" width="6" height="4" rx="1" fill="#fffdf8" />
        <rect x="14" y="6.5" width="16" height="7.5" rx="3" fill="#c4572f" />
        <rect x="22" y="2" width="3.5" height="5" fill="#1b2f5e" />
        <path d="M30 11h1.5l2 5H30Z" fill="#1b2f5e" />
        <g fill="#1b2f5e"><circle cx="8" cy="16" r="2.6" /><circle cx="18.5" cy="16" r="2.3" /><circle cx="25.5" cy="16" r="2.3" /></g>
      </svg>
    </span>
  );
}

export const stampDay = (d = new Date()) => `${d.getDate()} ${d.toLocaleDateString("es-ES", { month: "short" }).replace(".", "").toUpperCase()}`;
const serial = (day = today()) => String((day * 7919) % 100000).padStart(5, "0");

// t: trip(); pos: where the train is drawn (the flashcards keep it from rolling back); onClick: boards the train (home)
// wide: three leaves of paper with two creases between them, above and below the line
// folded (wide only): the outer leaves are folded away behind the line, so the strip fits next to the close button
export function Ticket({ route, t, pos = t.pos, wide, folded, onClick }) {
  const next = route[Math.min(4, Math.floor(pos * 4 + .001) + 1)];
  const [title, sub] = t.arrived ? ["¡Llegamos!", `Angekommen in ${route[4]}`]
    : t.left ? [`${t.left} ${t.left === 1 ? "Karte" : "Karten"}`, wide ? `nächster Halt: ${next}` : `heute, etwa ${minutes(t.left)} Min`]
    : ["Kein Zug heute", "Alles erledigt, ¡hasta mañana!"];
  const Tag = onClick ? "button" : "section";
  const head = <span className="tk-head"><span>Billete · 2ª clase</span><time>{stampDay()}</time></span>;
  const info = <span className="tk-info"><b>{title}</b><small>{sub}</small></span>;
  return (
    <Tag className={`ticket ${wide ? "wide" : ""} ${folded ? "folded" : ""} ${t.arrived ? "arrived" : ""}`} onClick={onClick} disabled={onClick ? !t.left : undefined}
      aria-label={`Tagesziel: ${title}, ${sub}${onClick && t.left ? ". Einsteigen" : ""}`}>
      {!wide ? (
        <span className="tk-paper">
          <span className="tk-main">
            {head}
            <RouteLine pos={pos} route={route} />
            <span className="tk-ends"><span>{route[0]}</span><span>{route[4]}</span></span>
            {info}
          </span>
        </span>
      ) : <>
        <span className="tk-flap top">
          <span className="tk-leaf">
            <span className="tk-main">
              {head}
              <span className="tk-trip"><span><small>De</small><b>{route[0]}</b></span><span><small>A</small><b>{route[4]}</b></span></span>
            </span>
            <span className="tk-stub" aria-hidden="true"><small>Tarjetas</small></span>
          </span>
        </span>
        <span className="tk-strip">
          <span className="tk-leaf">
            <span className="tk-main"><RouteLine pos={pos} route={route} /></span>
            <span className="tk-stub" aria-hidden="true"><b key={t.done}>{t.done}<i>/{t.total || GOAL}</i></b></span>
          </span>
          {/* outside the paper, whose mask would cut it off: two puffs from the chimney, and a heart when the ticket folds */}
          <span className="tk-steam" style={{ "--steam": pos }} aria-hidden="true">
            <i /><i />
            <svg viewBox="0 0 12 11" width="13" height="12"><path fill="currentColor" d="M6 10.5C2.5 8 .5 6 .5 3.6.5 1.9 1.8.7 3.3.7 4.5.7 5.5 1.4 6 2.4 6.5 1.4 7.5.7 8.7.7c1.5 0 2.8 1.2 2.8 2.9C11.5 6 9.5 8 6 10.5Z" /></svg>
          </span>
        </span>
        <span className="tk-flap foot">
          <span className="tk-leaf">
            <span className="tk-main">{info}</span>
            <span className="tk-stub" aria-hidden="true"><i className="tk-code" /><small>N.º {serial()}</small></span>
          </span>
        </span>
      </>}
      {t.arrived && <span className="tk-punch" aria-hidden="true">Llegado<small>{stampDay()}</small></span>}
    </Tag>
  );
}
