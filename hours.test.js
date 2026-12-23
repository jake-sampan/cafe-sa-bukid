// Run: node hours.test.js
const assert = require("node:assert");
const { cafeStatus, clock, nextDays } = require("./hours.js");
const at = (t) => cafeStatus(new Date(t + "+08:00")).text;

assert.equal(at("2027-02-01T06:59"), "Closed now. Opens 7 AM today");
assert.equal(at("2027-02-01T07:00"), "Open now until 7 PM");
assert.equal(at("2027-02-01T19:00"), "Closed now. Opens 7 AM tomorrow");
assert.equal(at("2026-12-23T16:59"), "Open now until 5 PM");
assert.equal(at("2026-12-23T17:00"), "Closed now. Opens 7 AM Sat, Dec 26");
assert.equal(at("2026-12-25T12:00"), "Closed now. Opens 7 AM tomorrow");
assert.equal(clock(12), "12 PM");
assert.equal(clock(9.9999), "10 AM");
const lit = (t) => nextDays(new Date(t + "+08:00"), 4).map((d) => d.open);
assert.deepEqual(lit("2026-12-23T12:00"), [true, false, false, true]);
assert.deepEqual(lit("2026-12-23T17:00"), [false, false, false, true]);
assert.equal(nextDays(new Date("2026-12-31T01:00+08:00"), 2)[1].day.getUTCDate(), 1);
console.log("hours ok");
