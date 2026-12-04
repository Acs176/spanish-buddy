import { GOAL, doneToday, dueCount, minutes, today } from "./srs.js";

// The daily goal as a train ride: each day a route through Spain, five towns, the train arrives at the last one when the
// day's cards are done. The ticket sits on the home screen; the ride itself drives in 3D above the flashcards (Ride.jsx),
// with RouteLine below as its stand-in while three.js loads or where WebGL is missing.
export const ROUTES = [
  ["Madrid", "Toledo", "Cuenca", "Teruel", "Valencia"],
  ["Sevilla", "Córdoba", "Jaén", "Granada", "Málaga"],
  ["Bilbao", "Burgos", "Logroño", "Zaragoza", "Barcelona"],
  ["Santiago", "Lugo", "León", "Oviedo", "Gijón"],
  ["Girona", "Barcelona", "Tarragona", "Castellón", "Valencia"],
  ["Cádiz", "Jerez", "Sevilla", "Mérida", "Cáceres"],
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

// the line with its five stops and the little train: on the ticket, and above the flashcards until the 3D ride is there
export function RouteLine({ pos, route }) {
  return (
    <div className="route" style={{ "--pos": pos }} aria-hidden="true">
      <i className="route-track" />
      {route.map((town, i) => <span key={town} className={`route-stop ${pos >= i / 4 - .001 ? "passed" : ""}`} style={{ "--at": i / 4 }} />)}
      <svg className="route-train" viewBox="0 0 32 20" width="32" height="20"><rect x="2" y="2" width="26" height="12" rx="4" fill="#c4572f" stroke="#1b2f5e" strokeWidth="1.5" /><rect x="6" y="5" width="6" height="4" rx="1" fill="#fffdf8" /><rect x="15" y="5" width="6" height="4" rx="1" fill="#fffdf8" /><circle cx="9" cy="16" r="2.4" fill="#1b2f5e" /><circle cx="22" cy="16" r="2.4" fill="#1b2f5e" /></svg>
    </div>
  );
}

const stampDay = (d = new Date()) => `${d.getDate()} ${d.toLocaleDateString("es-ES", { month: "short" }).replace(".", "").toUpperCase()}`;

// the home screen's ticket: tapping it boards the train, straight into the flashcards
export function Ticket({ words, cards, board }) {
  const route = routeFor(), t = trip(words, cards);
  const [title, sub] = t.arrived ? ["¡Llegamos!", `Angekommen in ${route[4]}`]
    : t.left ? [`${t.left} ${t.left === 1 ? "Karte" : "Karten"}`, `heute, etwa ${minutes(t.left)} Min`]
    : ["Kein Zug heute", "Alles erledigt, ¡hasta mañana!"];
  return (
    <button className={`ticket ${t.arrived ? "arrived" : ""}`} onClick={board} disabled={!t.left}
      aria-label={`Tagesziel: ${title}, ${sub}${t.left ? ". Einsteigen" : ""}`}>
      <span className="tk-band"><b>Billete</b><time>{stampDay()}</time></span>
      <span className="tk-body">
        <RouteLine pos={t.pos} route={route} />
        <span className="tk-ends"><span>{route[0]}</span><span>{route[4]}</span></span>
        <span className="tk-info"><b>{title}</b><small>{sub}</small></span>
      </span>
    </button>
  );
}

export { stampDay };
