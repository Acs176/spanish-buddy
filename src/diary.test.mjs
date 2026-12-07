// run: node src/diary.test.mjs
import assert from "node:assert/strict";

const mem = new Map();
globalThis.localStorage = { getItem: k => mem.get(k) ?? null, setItem: (k, v) => mem.set(k, String(v)) };
const { loadDiary, stampDay, streak, best, dayOf } = await import("./diary.js");

// her first two stamps are there from the start, and they sync like everything else
const d0 = loadDiary();
assert.deepEqual(Object.keys(d0), ["20792", "20793"]);
assert.ok(JSON.parse(mem.get("outbox")).some(o => o.k === "diary" && o.id === "20792"));

// a day is stamped once
const route = ["Girona", "Barcelona", "Tarragona", "Castellón", "Valencia"];
assert.equal(stampDay(20794, route, 15), true);
assert.equal(stampDay(20794, route, 15), false);
assert.equal(loadDiary()[20794].to, "Valencia");

// the streak: today stamped counts, today not yet stamped doesn't break it, a gap does
const d = loadDiary();
assert.equal(streak(d, 20794), 3);
assert.equal(streak(d, 20795), 3);
assert.equal(streak(d, 20796), 0);
assert.equal(best({ 1: {}, 2: {}, 4: {}, 5: {}, 6: {} }), 3);
assert.equal(dayOf(2026, 11, 7), 20794);
console.log("diary ok");
