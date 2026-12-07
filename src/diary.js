// The train passport's data: { day: { from, to, cards, at } }, one entry for each day the train arrived (Ticket.jsx).
// day is srs.js today(), so a day starts at 4 in the morning like the rest of the app. Synced like the other keys (store.js).
import { get, set } from "./store.js";

// she reached the goal on 5 and 6 December 2026, before the passport existed: those two stamps are hers from the start
const FIRST = {
  20792: { from: "Bilbao", to: "Barcelona", cards: 15, at: Date.UTC(2026, 11, 5, 19) },
  20793: { from: "Santiago", to: "Gijón", cards: 15, at: Date.UTC(2026, 11, 6, 19) },
};
export function loadDiary() {
  const d = get("diary");
  if (d) return d;
  set("diary", FIRST);
  return FIRST;
}

// the day's stamp, once: true when it is new (the arrival screen shows only then)
export function stampDay(day, route, cards, diary = loadDiary()) {
  if (diary[day]) return false;
  set("diary", { ...diary, [day]: { from: route[0], to: route[4], cards, at: Date.now() } });
  return true;
}

// days in a row up to today; a today not yet stamped doesn't break it, she still has the evening
export function streak(diary, day) {
  let n = 0;
  for (let k = diary[day] ? day : day - 1; diary[k]; k--) n++;
  return n;
}
export function best(diary) {
  let top = 0, run = 0, prev;
  for (const k of Object.keys(diary).map(Number).sort((a, b) => a - b)) {
    run = k === prev + 1 ? run + 1 : 1;
    top = Math.max(top, run);
    prev = k;
  }
  return top;
}

// calendar helpers: a day number is a UTC date at midnight
export const dateOf = day => new Date(day * 864e5);
export const dayOf = (y, m, d) => Math.floor(Date.UTC(y, m, d) / 864e5);
