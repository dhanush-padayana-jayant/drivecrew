const test = require("node:test");
const assert = require("node:assert");
const R = require("../public/items.js");

test("catalog: five starter items per slot, every unlock exists, one new item per ride", () => {
  for (const s of R.SLOTS) assert.ok(R.ITEMS[s.id].length >= R.STARTERS, s.id);
  assert.strictEqual(R.SLOTS.length, 5);
  R.UNLOCKS.forEach(([slot, id], i) => { assert.ok(R.find(slot, id), `${slot}/${id}`); assert.strictEqual(R.unlockRide(slot, id), i + 1); });
  assert.strictEqual(new Set(R.UNLOCKS.map((u) => u.join("/"))).size, R.UNLOCKS.length, "no duplicates");
  for (const s of R.SLOTS) for (const it of R.ITEMS[s.id]) assert.ok(R.unlockRide(s.id, it.id) >= 0, `${s.id}/${it.id} is reachable`);
  for (const s of R.SLOTS) R.ITEMS[s.id].slice(0, R.STARTERS).forEach((it) => assert.strictEqual(R.unlockRide(s.id, it.id), 0));
});

test("validateLook enforces unlocks and cleans the plate; the default look is valid with no rides", () => {
  assert.ok(R.validateLook(R.DEFAULT_LOOK, 0).look);
  assert.match(R.validateLook({ ...R.DEFAULT_LOOK, paint: "neon" }, 0).error, /locked/);
  assert.ok(R.validateLook({ ...R.DEFAULT_LOOK, paint: "neon" }, 1).look);
  assert.strictEqual(R.validateLook({ ...R.DEFAULT_LOOK, plateText: "  ab<1>2  x" }, 0).look.plateText, "AB12 X");
  assert.strictEqual(R.validateLook({ ...R.DEFAULT_LOOK, plateText: "" }, 0).look.plateText, R.DEFAULT_LOOK.plateText);
});

test("driverSvg produces an svg for every item and escapes the plate text", () => {
  for (const s of R.SLOTS) for (const it of R.ITEMS[s.id]) assert.match(R.driverSvg({ [s.id]: it.id }), /^<svg[\s\S]*<\/svg>$/);
  assert.ok(!R.driverSvg({ plateText: '<script>"x"' }).includes("<script>"));
});

test("plate text allows a full 13-character registration and trims anything longer", () => {
  assert.strictEqual(R.cleanPlate("ka 01 ab 1234"), "KA 01 AB 1234");
  assert.strictEqual(R.cleanPlate("KA01.AB-1234567890"), "KA01.AB-12345");
});

test("catalog: many brands, unique ids per slot, and the first 16 unlocks never move", () => {
  assert.ok(R.ITEMS.car.length >= 80 && R.brands().length >= 20);
  assert.ok(R.ITEMS.paint.length >= 20 && R.ITEMS.wheels.length >= 14 && R.ITEMS.hat.length >= 15 && R.ITEMS.plate.length >= 12);
  for (const s of R.SLOTS) assert.strictEqual(new Set(R.ITEMS[s.id].map((x) => x.id)).size, R.ITEMS[s.id].length, `${s.id} ids are unique`);
  assert.deepStrictEqual(R.UNLOCKS.slice(0, 4), [["paint", "neon"], ["wheels", "gold"], ["hat", "beanie"], ["plate", "gold"]]);
  assert.deepStrictEqual(R.UNLOCKS[15], ["car", "super"]);
  assert.strictEqual(R.UNLOCKS.length, R.SLOTS.reduce((n, s) => n + R.ITEMS[s.id].length - R.STARTERS, 0), "every non-starter item is earnable");
  assert.ok(R.ITEMS.car.some((b) => b.brand === "Tata") && R.ITEMS.car.some((b) => b.brand === "Porsche"));
});

test("every car model uses a known body style, and the style is drawn with its driver", () => {
  for (const c of R.ITEMS.car) {
    const p = c.p; assert.ok(p && p.wr > 0 && p.wb > 0 && p.a < p.b && p.b < p.c && p.c < p.d, c.id);
    const svg = R.driverSvg({ car: c.id, hat: "cowboy" });
    assert.match(svg, /^<svg[\s\S]*<\/svg>$/); assert.ok((svg.match(/<circle/g) || []).length >= 8, `${c.id}: wheels and driver are drawn`);
  }
  assert.ok(R.ITEMS.car.some((b) => b.name === "Thar") && R.ITEMS.car.some((b) => b.name === "Nexon"));
});

test("profile picture: options are cleaned, saved with the look, and drawn for every combination", () => {
  assert.deepStrictEqual(R.cleanAvatar(null), R.DEFAULT_AVATAR);
  assert.strictEqual(R.cleanAvatar({ bg: "javascript:alert(1)", cap: "#123456", badge: "<img>" }).bg, R.DEFAULT_AVATAR.bg);
  assert.strictEqual(R.cleanAvatar({ cap: "#123456" }).cap, R.DEFAULT_AVATAR.cap, "colours outside the palette are refused");
  const v = R.validateLook({ ...R.DEFAULT_LOOK, avatar: { bg: "ocean", skin: "#5e3b24", style: "shades", badge: "🔥", cap: "#2563eb", shirt: "#f97316" } }, 0);
  assert.strictEqual(v.look.avatar.bg, "ocean"); assert.strictEqual(v.look.avatar.style, "shades");
  assert.strictEqual(R.validateLook(R.DEFAULT_LOOK, 0).look.avatar.badge, "", "no avatar sent: defaults, never an error");
  for (const bg of R.AVATAR.bg) for (const style of R.AVATAR.style) for (const badge of R.AVATAR.badge) assert.match(R.avatarSvg({ bg, style, badge }), /^<svg[\s\S]*<\/svg>$/);
  assert.ok(!R.avatarSvg({ badge: "<script>" }).includes("<script>"));
  assert.strictEqual(R.withDefaults({}).avatar.style, "cap");
});
