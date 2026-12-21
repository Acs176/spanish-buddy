// run: node src/verbs.test.mjs
import assert from "node:assert/strict";
import { schedule } from "./srs.js";
import VERBS, { ALL, nextVerb, verbsWaiting, cardFront, cardExamples, cardKey, PEOPLE, PETALS, RIVAL, active, daily, SLOTS, key, fill, paint, petals, states, finished, waiting, fire, unlocked, toNext, leftToday, makeRound, verbTexts, verbWords } from "./verbs.js";

// the data: six forms, and every line has one gap and a translation per person
for (const v of VERBS) {
  assert.equal(new Set(v.forms).size, 6, v.id);
  for (const l of v.lines) {
    assert.equal(l.es.split("___").length, 2, l.es);
    assert.equal(l.de.length, ALL.length, l.es);
  }
  for (const p of ALL.keys()) assert.ok(v.lines.filter(l => l.de[p]).length >= 2, `${v.id} ${PEOPLE[p]}`);
}

// the form is capitalised only when it opens the sentence
assert.equal(fill({ es: "___ hambre." }, "tengo"), "Tengo hambre.");
assert.equal(fill({ es: "¿___ arriba o abajo?" }, "estás"), "¿Estás arriba o abajo?");
assert.equal(fill({ es: "Ahora ___ aquí." }, "estoy"), "Ahora estoy aquí.");

// three petals a form, eight a day on any forms
let p = paint(paint(paint({}, "ser:0", 10), "ser:0", 10), "ser:0", 10);
assert.equal(p["ser:0"].n, 3);
assert.equal(paint(p, "ser:0", 10), p);
assert.equal(petals(VERBS[0], paint(p, "ser:1", 10)), 4);
let eight = {};
for (const k of ["ser:0", "ser:1", "tener:0"]) for (let i = 0; i < 3; i++) eight = paint(eight, k, 10);
assert.equal(Object.values(eight).reduce((s, c) => s + c.n, 0), 8);
assert.equal(leftToday(eight, 10), 0);
assert.equal(paint(eight, "ir:0", 10), eight);
assert.equal(leftToday(eight, 11), 8); // a new day, a new allowance
assert.equal(PETALS, 6);

// a petal stays wet today, is ready for the kiln tomorrow, and firing keeps what was painted
const ser = VERBS[0];
let k = paint({}, "ser:0", 20);
assert.deepEqual(states(ser, k), ["wet", "empty", "empty", "empty", "empty", "empty"]);
assert.deepEqual(waiting(k, 20), []);
assert.deepEqual(waiting(k, 21).map(f => [f.v.id, f.p]), [["ser", 0]]);
assert.deepEqual(states(ser, k, true).slice(0, 2), ["fired", "empty"]);
k = paint(fire(k, 21), "ser:1", 21);
assert.deepEqual(states(ser, k).filter(s => s !== "empty"), ["fired", "wet"]);
assert.deepEqual(states(ser, k).indexOf("wet"), 3); // tú's petals follow yo's
assert.deepEqual(waiting(k, 21), []); // only what was painted before today goes in
assert.equal(fire(k, 21)["ser:1"].fired, 0);
// a tile painted in one day is finished by the next day's kiln, not while the petals are wet
let full = {};
for (let i = 0; i < 3; i++) full = paint(paint(full, "ser:0", 3), "ser:1", 3);
assert.equal(finished(ser, full), false);
assert.equal(finished(ser, fire(full, 4)), true);

// four verbs to start; the next one arrives only once a tile is fired, not while its last petals are wet
assert.equal(VERBS.length, SLOTS);
assert.equal(unlocked({}).length, 4);
assert.equal(unlocked(full).length, 4);
assert.equal(unlocked(fire(full, 4)).map(v => v.id).at(-1), "querer");
// the count to the next tile follows the closest one, and reaches 0 once it is fully painted
assert.equal(toNext({}), 6);
assert.equal(toNext(paint({}, "ser:0", 1)), 5);
assert.equal(toNext(paint(paint({}, "tener:0", 1), "tener:1", 1)), 4);
assert.equal(toNext(full), 0);
assert.equal(leftToday({}, 1), 8);
assert.equal(leftToday(paint({}, "ser:0", 1), 1), 7);
assert.equal(leftToday(paint({}, "ser:0", 1), 2), 8);
assert.equal(leftToday(full, 3), 2);
assert.equal(leftToday(full, 4), 8);

// two rounds of right answers finish a tile and start the next; the kiln brings a new verb the next day
const play = (painted, day) => { for (const q of makeRound(unlocked(painted), painted, day)) if (q.kind !== "quien") painted = paint(painted, key(q.v, q.p), day); return painted; };
let day1 = play(play({}, 30), 30);
assert.equal(petals(VERBS[0], day1), 6);
assert.equal(petals(VERBS[1], day1), 2);
assert.equal(leftToday(day1, 30), 0);
assert.equal(unlocked(day1).length, 4);
let day2 = fire(day1, 31);
assert.equal(unlocked(day2).at(-1).id, "querer");
day2 = play(play(day2, 31), 31);
assert.equal(petals(VERBS[1], day2), 6); // estar comes next, the tile she had started
assert.equal(unlocked(fire(day2, 32)).at(-1).id, "poder");

// a round: half produced, half heard, and the options always hold the answer and the other person's form
const r = makeRound(VERBS, {}, 10);
assert.equal(r.length, 8);
assert.equal(r.filter(q => q.kind === "quien").length, 4);
for (const q of r) {
  assert.equal(new Set(q.options).size, 4);
  assert.ok(q.options.includes(q.answer));
  assert.ok(q.options.includes(q.v.forms[RIVAL[q.p]]));
  assert.ok(q.sentence.toLowerCase().includes(q.answer));
}

// a tapped tile makes the whole round about that verb, spending petals only on the forms that still need them
const tener = VERBS[2], firstFour = VERBS.slice(0, 4);
const focused = makeRound(firstFour, {}, 40, tener);
assert.equal(focused.length, 8);
assert.ok(focused.every(q => q.v === tener));
assert.equal(focused.filter(q => q.kind !== "quien").length, 4);
assert.deepEqual([...new Set(focused.map(q => q.p))].sort(), [0, 1]);
let yoDone = {};
for (let i = 0; i < 3; i++) yoDone = paint(yoDone, "tener:0", 40);
assert.ok(makeRound(firstFour, yoDone, 40, tener).filter(q => q.kind !== "quien" && q.p === 1).length >= 3); // tú's last three petals; the fourth is practice, either form
// without a tile tapped, the closest tile still comes first
assert.ok(makeRound(firstFour, {}, 40).filter(q => q.kind !== "quien").every(q => q.v === VERBS[0]));

// with the day's petals painted, she still gets questions to produce, for practice
const r2 = makeRound(VERBS.slice(0, 4), eight, 10);
assert.equal(r2.length, 8);
assert.equal(r2.filter(q => q.kind !== "quien").length, 4);

// verb forms count as words: soy fired is 1, soy and eres fired finish ser, so 3
const fired = { n: 3, day: 1, fired: 3 }, graduated = { st: "review", ivl: 1, ease: 2.5, lapses: 0, due: 2 }, lapsed = { ...graduated, st: "learn" };
assert.equal(verbWords({}), 0);
assert.equal(verbWords({ "ser:0": fired, "ser:1": { n: 3, day: 1, fired: 2 } }), 1);
assert.equal(verbWords({ "ser:0": fired, "ser:1": fired }), 3);
// or by its verb card, once: six forms and the infinitive, also with soy fired; a lapsed card doesn't count
assert.equal(verbWords({ "ser:0": fired }, { "ser:0": graduated }), 7);
assert.equal(verbWords({ "ser:0": fired }, { "ser:0": lapsed }), 1);
// the old cards per form: all six graduated is still 7, the ones after the first count nothing by themselves
assert.equal(verbWords({}, Object.fromEntries(ALL.map((_, p) => ["tener:" + p, graduated]))), 7);
assert.equal(verbWords({}, { "tener:4": graduated }), 0);

// everything spoken in the game has a text to voice
const texts = verbTexts();
for (const q of r) assert.ok(texts.includes(q.sentence), q.sentence);
assert.equal(new Set(texts).size, texts.length);

// Mr. Lock 'em up joins after two finished tiles, nosotros after four; their petals glaze, more petals a day, the wall keeps its pace
const fireAll = (painted, verbs, day) => { for (const v of verbs) for (let i = 0; i < 3; i++) for (const p of [0, 1]) painted = { ...painted, [key(v, p)]: { n: 3, day, fired: 3 } }; return painted; };
assert.equal(active({}), 2);
assert.equal(active(fireAll({}, VERBS.slice(0, 1), 1)), 2);
const two = fireAll({}, VERBS.slice(0, 2), 1);
assert.equal(active(two), 3);
assert.equal(active(fireAll({}, VERBS.slice(0, 4), 1)), 4);
assert.equal(daily(3), 12);
assert.equal(states(VERBS[0], two, false, 3).length, 9);
assert.ok(finished(VERBS[0], paint(two, "ser:2", 5))); // a wet glaze petal doesn't unfinish the tile
const r3 = makeRound(unlocked(two), two, 5);
const made = r3.filter(q => q.kind !== "quien");
assert.equal(made.filter(q => q.p === 2).length, 2); // every other produced form is Mr. Lock 'em up's
assert.equal(made.filter(q => q.p < 2).length, 2);
assert.ok(r3.every(q => q.p < 3 && q.de)); // nosotros isn't in yet
for (const q of makeRound(unlocked(two), two, 5, VERBS[0])) assert.ok(q.de, q.sentence);

console.log("verbs ok");

// Verbkarten: one card per verb, all of them there from the first day, no game needed
{
  const now = Date.UTC(2026, 9, 17, 12), MIN = 6e4, DAY_MS = 864e5;
  const day = Math.floor((now - new Date(now).getTimezoneOffset() * MIN - 4 * 36e5) / DAY_MS);
  // a round as VerbCards plays it: rate(id, times seen) for each card, a verb is through with anything but Nochmal
  const round = (cs, t, d, rate = () => 3) => {
    const passed = [], order = [];
    for (let it = nextVerb(cs, passed, t, d); it; it = nextVerb(cs, passed, t, d)) {
      order.push(it.v.id);
      const r = rate(it.v.id, order.filter(x => x === it.v.id).length);
      cs = { ...cs, [it.key]: schedule(cs[it.key], r, t, d) };
      if (r > 1) passed.push(it.key);
      assert.ok(order.length < 50);
    }
    return { cs, order };
  };
  const ids = VERBS.map(v => v.id);
  const one = round({}, now, day);
  assert.deepEqual(one.order, ids); // each verb once, in the wall's order
  assert.deepEqual(Object.keys(one.cs), VERBS.map(cardKey));
  // she can go through them again right away, and on any later day: never "done for today"
  const two = round(one.cs, now + MIN, day);
  assert.deepEqual([...two.order].sort(), [...ids].sort());
  assert.ok(Object.values(two.cs).every(c => c.st === "review"));
  // a missed verb comes back in the same round, after the others
  const miss = round(two.cs, now + 2 * MIN, day, (id, n) => id === "tener" && n === 1 ? 1 : 3);
  assert.equal(miss.order.length, VERBS.length + 1);
  assert.equal(miss.order.at(-1), "tener");
  // Angela's cards from when each form had its own: ser goes on from its first one, the other five never come up
  const old = Object.fromEntries(ALL.map((_, p) => ["ser:" + p, { st: "review", ivl: 8, ease: 2.5, lapses: 0, due: p ? day : day + 8, seen: day - 9, last: day - 1 }]));
  assert.deepEqual(round(old, now, day).order, [...ids.slice(1), "ser"]); // the new ones first, ser isn't due yet
  assert.equal(round(old, now, day + 8).order[0], "ser");
  // the red dot: there from the start, gone for the day with the first card, back the next day while a verb is new or due
  assert.equal(verbsWaiting({}, day), true);
  const first = { "ser:0": schedule(undefined, 3, now, day) };
  assert.equal(verbsWaiting(first, day), false);
  assert.equal(verbsWaiting(first, day + 1), true);
  const rest = Object.fromEntries(VERBS.map(v => [cardKey(v), { st: "review", ivl: 8, ease: 2.5, lapses: 0, due: day + 8, seen: day - 9, last: day - 1 }]));
  assert.equal(verbsWaiting(rest, day), false); // nothing due: no dot
  assert.equal(verbsWaiting(rest, day + 8), true);
  // no two cards ask the same thing: "sein" says whether it is ser or estar
  assert.deepEqual(cardFront(VERBS[0]), { de: "sein", hint: "was etwas ist" });
  assert.deepEqual(cardFront(VERBS.find(v => v.id === "ir")), { de: "gehen, fahren", hint: undefined });
  assert.equal(new Set(VERBS.map(v => JSON.stringify(cardFront(v)))).size, VERBS.length);
  // every verb has all six forms on the back, each with an example of its own on any day, and a text to voice
  for (const v of VERBS) {
    assert.equal(v.forms.length, ALL.length);
    for (let d = day; d < day + 12; d++) {
      const ex = cardExamples(v, d);
      assert.equal(ex.length, ALL.length);
      ex.forEach((e, p) => assert.ok(e.de && texts.includes(e.es) && e.es.toLowerCase().includes(v.forms[p]), key(v, p)));
      cardExamples(v, d + 1).forEach((e, p) => assert.notEqual(e.es, ex[p].es, key(v, p))); // another one the next day
    }
  }
}
console.log("verb cards ok");
