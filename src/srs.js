// Spaced repetition, modelled on Anki's v2 scheduler.
// A card is { st: "learn" | "review", step, ivl, ease, due, lapses, seen, last }:
//   learn  = in the learning steps (or relearning after a lapse, when ivl is set); due is a timestamp in ms
//   review = graduated; due is a day number, ivl is the interval in days
//   seen = day the card was first answered, last = day it was last answered
// A word has two cards, like Anki's "Basic (and reversed)": recognition (Spanish -> German, key = word id) and
// production (German -> Spanish, key = word id + ":p"). The production card only appears once the recognition card
// has settled, and the two never show on the same day. Once the production card is settled too (RETIRE_IVL), the
// recognition card rests and only production comes. A card that does not exist yet is "new".
// Ratings: 1 Again, 2 Hard, 3 Good, 4 Easy.
// The daily goal: reviews and new cards together stop at GOAL cards answered today, oldest overdue first, so a backlog
// after a break comes back over a few days instead of as one wall. Cards in their learning steps are never held back.
// ponytail: no fuzz, no overdue bonus.
const MIN = 6e4, DAY = 864e5;
const LEARN = [1, 10], RELEARN = [10]; // minutes
const NEW_PER_DAY = 20, PROD_PER_DAY = 10, LEARN_AHEAD = 20; // LEARN_AHEAD: minutes
export const GOAL = 15;
const UNLOCK_IVL = 4; // days: the production card appears when the recognition card reaches this interval
// days: the recognition card rests while the production card is at this interval or more. Recalling the word is the
// hard way round and brings recognition along (Nakata; Schneider, Healy & Bourne 2002), and reading keeps it up; the
// recognition card keeps its place and comes back if the production card lapses.
const RETIRE_IVL = 21;
const PROD = ":p";

// Anki's day starts at 4am local time
export const today = (t = Date.now()) => Math.floor((t - new Date(t).getTimezoneOffset() * MIN - 4 * 36e5) / DAY);

function next(card, rating, now, day) {
  const c = card ?? { st: "learn", step: 0, ease: 2.5, lapses: 0, seen: day };
  if (c.st === "review") {
    const hard = Math.max(c.ivl + 1, Math.round(c.ivl * 1.2));
    const good = Math.max(hard + 1, Math.round(c.ivl * c.ease));
    const easy = Math.max(good + 1, Math.round(c.ivl * c.ease * 1.3));
    if (rating === 1) return { ...c, st: "learn", step: 0, ivl: 1, ease: Math.max(1.3, c.ease - 0.2), lapses: c.lapses + 1, due: now + RELEARN[0] * MIN };
    const ivl = [0, 0, hard, good, easy][rating];
    return { ...c, ivl, ease: Math.max(1.3, c.ease + [0, 0, -0.15, 0, 0.15][rating]), due: day + ivl };
  }
  const steps = c.ivl ? RELEARN : LEARN; // ivl already set means a lapsed card being relearned
  const wait = (step, mins) => ({ ...c, step, due: now + mins * MIN });
  const graduate = ivl => ({ ...c, st: "review", ivl, due: day + ivl });
  if (rating === 1) return wait(0, steps[0]);
  if (rating === 2) return wait(c.step, c.step === 0 && steps.length > 1 ? (steps[0] + steps[1]) / 2 : steps[c.step]);
  if (rating === 3) return c.step + 1 < steps.length ? wait(c.step + 1, steps[c.step + 1]) : graduate(c.ivl || 1);
  return graduate(c.ivl ? c.ivl + 1 : 4);
}
export const schedule = (card, rating, now = Date.now(), day = today(now)) => ({ ...next(card, rating, now, day), last: day });

// every card that exists or could be introduced: { key, w, dir } for each word's recognition card, plus its
// production card once that is unlocked (and for good once it has been started); once production is settled, only it
function items(words, cards) {
  return words.flatMap(w => {
    const rec = cards[w.id], k = w.id + PROD;
    const prod = cards[k] || (rec && rec.st === "review" && rec.ivl >= UNLOCK_IVL);
    if (cards[k]?.st === "review" && cards[k].ivl >= RETIRE_IVL) return [{ key: k, w, dir: "prod" }];
    return prod ? [{ key: w.id, w, dir: "rec" }, { key: k, w, dir: "prod" }] : [{ key: w.id, w, dir: "rec" }];
  });
}

// what is waiting among items ({ key }), for any deck: learning cards (due now or within the learn-ahead window),
// reviews due today oldest first, and new cards. Reviews and new cards together stop at goal cards answered today.
// fresh(left): the new cards for today, at most left of them.
export function queue(items, cards, now, day, fresh, goal = GOAL) {
  const byDue = (a, b) => cards[a.key].due - cards[b.key].due;
  const left = Math.max(0, goal - doneToday(cards, day));
  const rev = items.filter(i => cards[i.key]?.st === "review" && cards[i.key].due <= day).sort(byDue).slice(0, left);
  return {
    learn: items.filter(i => cards[i.key]?.st === "learn" && cards[i.key].due <= now + LEARN_AHEAD * MIN).sort(byDue),
    rev,
    fresh: fresh(left - rev.length),
  };
}
// the next card to show: learning cards that are due, then reviews, then new cards, then a learning card ahead of time
export const first = ({ learn, rev, fresh }, cards, now) => learn[0] && cards[learn[0].key].due <= now ? learn[0] : rev[0] ?? fresh[0] ?? learn[0] ?? null;
export const size = q => q.learn.length + q.rev.length + q.fresh.length;

function queues(words, cards, now, day) {
  const all = items(words, cards);
  const buried = i => cards[i.dir === "rec" ? i.w.id + PROD : i.w.id]?.last === day; // the other card of this word was answered today
  const open = all.filter(i => !buried(i));
  const newToday = dir => all.filter(i => i.dir === dir && cards[i.key]?.seen === day).length;
  // basic words she didn't know yet (Basics.jsx) wait behind Adrián's words
  const fresh = (dir, cap) => open.filter(i => i.dir === dir && !cards[i.key]).sort((a, b) => !!a.w.basic - !!b.w.basic).slice(0, Math.max(0, cap - newToday(dir)));
  // the goal counts every card answered today, in any topic: a topic's deck shares it with "Alles mischen"
  return queue(open, cards, now, day, n => [...fresh("rec", NEW_PER_DAY), ...fresh("prod", PROD_PER_DAY)].slice(0, n)); // oldest words first, like Anki
}

// cards answered today (each card once, however often it came back in its learning steps)
export const doneToday = (cards, day = today()) => Object.values(cards).filter(c => c.last === day).length;
// minutes for n cards, at about 10 seconds a card
export const minutes = n => Math.max(1, Math.round(n / 6));

// the next word she hasn't started, Adrián's before the basic ones: shown on the home screen on a day with no new word
export const nextNew = (words, cards) => words.filter(w => !cards[w.id]).sort((a, b) => !!a.basic - !!b.basic)[0];

export const dueCount = (words, cards, now = Date.now(), day = today(now)) => size(queues(words, cards, now, day));
export const pickNext = (words, cards, now = Date.now(), day = today(now)) => first(queues(words, cards, now, day), cards, now);

// A Lage (a leg of the ride): the cards it has taken in (their keys, in order). It takes the cards as they come until it
// holds `size` of them, then brings back only its own that are still being learned, until every one is in review, back
// on another day. So a card answered Nochmal at the end never closes a Lage: it comes back (ahead of its minutes, if
// nothing else is left) until it passes. null: the Lage is done. (The same as die kladde.'s srs.js.)
export const LAGE = 10;
export function lageNext(words, cards, keys, size = LAGE, now = Date.now(), day = today(now)) {
  if (keys.length < size) {
    const nx = pickNext(words, cards, now, day);
    if (nx) return nx;
  }
  const open = keys.filter(k => cards[k]?.st === "learn").sort((a, b) => cards[a].due - cards[b].due);
  return open.length ? items(words, cards).find(i => i.key === open[0]) ?? null : null;
}

// the text under a rating button: how long until this card comes back
export function wait(card, now = Date.now(), day = today(now)) {
  if (card.st === "learn") return `${Math.max(1, Math.round((card.due - now) / MIN))} Min`;
  const d = card.due - day;
  if (d < 30) return `${d} ${d === 1 ? "Tag" : "Tage"}`;
  return d < 365 ? `${Math.round(d / 30)} Mon` : `${+(d / 365).toFixed(1)} J`;
}

// a word she says she already knows (Basics.jsx): graduated, back for a check in 40 to 80 days, spread so they don't all
// come back on one day. seen: 0, so it doesn't use up today's new cards; no last, so it doesn't count towards today's goal.
export const knownCard = (day = today()) => {
  const ivl = 40 + Math.floor(Math.random() * 41);
  return { st: "review", step: 0, ivl, ease: 2.5, lapses: 0, due: day + ivl, seen: 0 };
};

// azulejo flowers on the word list: 0 new, 1 learning, then by interval
export const stage = c => !c ? 0 : c.st === "learn" ? 1 : c.ivl < 7 ? 2 : c.ivl < 21 ? 3 : c.ivl < 60 ? 4 : 5;

// old Leitner progress ({ box, due }) -> cards, so nobody loses what they learned
export function fromLeitner(old, now = Date.now()) {
  const DAYS = [0, 1, 2, 4, 8, 16, 32];
  return Object.fromEntries(Object.entries(old).map(([id, p]) => [id, p.box
    ? { st: "review", ivl: DAYS[p.box], ease: 2.5, lapses: 0, due: p.due, seen: 0 }
    : { st: "learn", step: 0, ease: 2.5, lapses: 0, due: now, seen: 0 }]));
}

// typed answers: "ok", "accent" (right letters, wrong or missing accents) or "no". Ignores case, punctuation, a leading
// article, and either side of "ese / esa"; "bueno/a" also accepts "bueno". The ñ is a different letter, not an accent.
const strip = s => s.toLowerCase().replace(/[¿?¡!.,…]/g, "").replace(/\s+/g, " ").trim().replace(/^(el|la|los|las|un|una|unos|unas) /, "");
const plain = s => s.replace(/ñ/g, "§").normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/§/g, "ñ");
export function check(input, es) {
  const answers = [es, ...es.split(" / "), es.replace(/\/\w+/g, "")].map(strip);
  const got = strip(input);
  if (answers.includes(got)) return "ok";
  return answers.some(a => plain(a) === plain(got)) ? "accent" : "no";
}

// ---------- Üben ----------
// how hard a word is for her: Üben misses, plus lapses and lost ease on both flashcards. 1 = nothing against it.
export function difficulty(id, cards, misses = {}) {
  const lost = c => c ? c.lapses + Math.max(0, 2.5 - c.ease) * 2 : 0;
  return 1 + (misses[id] || 0) + lost(cards[id]) + lost(cards[id + PROD]);
}
// n words, harder ones more likely, each at most once (Efraimidis–Spirakis weighted sampling)
export const pickHard = (words, weight, n) =>
  words.map(w => [Math.random() ** (1 / weight(w)), w]).sort((a, b) => b[0] - a[0]).slice(0, n).map(x => x[1]);
// a miss adds 2, a right answer takes 1 back: a missed word stays "hard" until she gets it right twice
export const miss = (misses, id, ok) => ({ ...misses, [id]: Math.max(0, (misses[id] || 0) + (ok ? -1 : 2)) });
