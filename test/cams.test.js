const test = require("node:test");
const assert = require("node:assert");
const C = require("../public/cams.js");

test("query rounds the centre so the exact position is not sent", () => {
  const q = C.query(12.97161, 77.59461, 5000);
  assert.ok(q.includes("(around:5000,12.97,77.59)") && q.includes('"highway"="speed_camera"'));
  assert.ok(!q.includes("12.9716") && !q.includes("77.5946"));
});

test("parse keeps valid camera nodes and ignores junk", () => {
  const cams = C.parse({ elements: [
    { type: "node", id: 1, lat: 13, lon: 77.5, tags: { maxspeed: "50", direction: "90" } },
    { type: "node", id: 2, lat: 13.1, lon: 77.6, tags: { maxspeed: "signals" } },
    { type: "way", id: 3, lat: 1, lon: 1 }, { type: "node", id: 4, lat: "x", lon: 1 }, null, { type: "node", id: 5, lat: 1, lon: NaN },
  ] });
  assert.deepStrictEqual(cams.map((c) => c.id), ["1", "2"]);
  assert.strictEqual(cams[0].maxspeed, 50); assert.strictEqual(cams[0].dir, 90); assert.strictEqual(cams[1].maxspeed, null);
  assert.deepStrictEqual(C.parse(null), []); assert.deepStrictEqual(C.parse({ elements: "no" }), []);
});

test("distance and bearing are sensible", () => {
  const a = { lat: 13, lng: 77.5 }, north = { lat: 13.01, lng: 77.5 };
  assert.ok(Math.abs(C.distM(a, north) - 1112) < 15);
  assert.ok(Math.abs(C.bearing(a, north)) < 1 || Math.abs(C.bearing(a, north) - 360) < 1);
  assert.ok(Math.abs(C.bearing(a, { lat: 13, lng: 77.51 }) - 90) < 1);
});

test("nextCamera: only cameras ahead and in range, nearest first", () => {
  const me = { lat: 13, lng: 77.5, heading: 0, speed: 15 };            // driving north at 54 km/h
  const ahead = { id: "a", lat: 13.003, lng: 77.5 }, behind = { id: "b", lat: 12.998, lng: 77.5 }, far = { id: "c", lat: 13.02, lng: 77.5 }, nearer = { id: "d", lat: 13.0015, lng: 77.5 };
  assert.strictEqual(C.nextCamera(me, [behind, far]), null, "behind and out of range are ignored");
  assert.strictEqual(C.nextCamera(me, [ahead, behind, far]).cam.id, "a");
  assert.strictEqual(C.nextCamera(me, [ahead, nearer]).cam.id, "d");
  assert.ok(Math.abs(C.nextCamera(me, [ahead]).dist - 334) < 10);
  assert.strictEqual(C.nextCamera({ ...me, heading: 180 }, [ahead]), null, "driving away from it");
});

test("nextCamera without a usable heading or when slow counts any camera in range", () => {
  const cam = { id: "x", lat: 13.002, lng: 77.5 };
  assert.strictEqual(C.nextCamera({ lat: 13, lng: 77.5 }, [cam]).cam.id, "x");
  assert.strictEqual(C.nextCamera({ lat: 13, lng: 77.5, heading: 180, speed: 1 }, [cam]).cam.id, "x", "heading is ignored below 3 m/s");
  assert.strictEqual(C.nextCamera(null, [cam]), null); assert.strictEqual(C.nextCamera({ lat: 13, lng: 77.5 }, null), null);
});
