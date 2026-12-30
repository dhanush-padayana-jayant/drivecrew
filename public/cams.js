"use strict";
/**
 * Speed-camera warnings. Camera positions come from OpenStreetMap (nodes tagged highway=speed_camera), fetched from the free
 * Overpass API. This is crowd-sourced map data: it is incomplete, can be out of date, and says nothing about mobile or
 * unmarked cameras. It is a prompt to check your speed, not a guarantee.
 * Pure functions, shared by the browser and the tests.
 */
(function (root) {
  const R = 6371000, rad = Math.PI / 180;
  const distM = (a, b) => {
    const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
    const x = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(x));
  };
  const bearing = (a, b) => {
    const y = Math.sin((b.lng - a.lng) * rad) * Math.cos(b.lat * rad);
    const x = Math.cos(a.lat * rad) * Math.sin(b.lat * rad) - Math.sin(a.lat * rad) * Math.cos(b.lat * rad) * Math.cos((b.lng - a.lng) * rad);
    return ((Math.atan2(y, x) / rad) + 360) % 360;
  };
  const angleDiff = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d; };

  /** Overpass query for cameras within `radius` metres. The centre is rounded to 0.01 degrees (about 1 km) so the exact position is not sent. */
  function query(lat, lng, radius) {
    const r = (v) => (Math.round(v * 100) / 100).toFixed(2);
    return `[out:json][timeout:10];node["highway"="speed_camera"](around:${Math.round(radius)},${r(lat)},${r(lng)});out;`;
  }
  /** Turns an Overpass answer into [{id, lat, lng, maxspeed, dir}]; ignores anything that is not a valid node. */
  function parse(json) {
    const out = [];
    for (const e of (json && Array.isArray(json.elements) ? json.elements : [])) {
      if (!e || e.type !== "node" || typeof e.lat !== "number" || typeof e.lon !== "number" || !isFinite(e.lat) || !isFinite(e.lon)) continue;
      const t = e.tags || {};
      const ms = parseInt(t.maxspeed, 10);
      const dir = parseFloat(t.direction);
      out.push({ id: String(e.id), lat: e.lat, lng: e.lon, maxspeed: ms > 0 && ms < 200 ? ms : null, dir: isFinite(dir) ? dir : null });
    }
    return out;
  }
  /**
   * The closest camera that is ahead within `range` metres. With a usable heading (moving at 3 m/s or more) a camera must lie within
   * 70 degrees of the direction of travel; without one, any camera in range counts.
   */
  function nextCamera(pos, cams, range = 500) {
    if (!pos || !cams) return null;
    const heading = typeof pos.heading === "number" && isFinite(pos.heading) && typeof pos.speed === "number" && pos.speed >= 3 ? pos.heading : null;
    let best = null;
    for (const c of cams) {
      const d = distM(pos, c);
      if (d > range) continue;
      if (heading != null && angleDiff(heading, bearing(pos, c)) > 70) continue;
      if (!best || d < best.dist) best = { cam: c, dist: d };
    }
    return best;
  }
  const api = { distM, bearing, angleDiff, query, parse, nextCamera };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.DC_CAMS = api;
})(typeof self !== "undefined" ? self : this);
