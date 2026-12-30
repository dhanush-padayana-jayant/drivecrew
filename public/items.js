"use strict";
/**
 * Character catalog and renderer, shared by the server (validation, unlock rules) and the browser (drawing).
 * Each slot starts with 5 items. Every finished drive unlocks the next item of UNLOCKS, in order.
 * Internal names (rides, riders) are kept from DriveCrew; only the car, wheels and hat items are new.
 */
(function (root) {
  const SLOTS = [
    { id: "car", label: "Car", icon: "🚗" },
    { id: "paint", label: "Paint", icon: "🎨" },
    { id: "wheels", label: "Wheels", icon: "🛞" },
    { id: "hat", label: "Hat", icon: "🧢" },
    { id: "plate", label: "Plate", icon: "🔢" },
  ];

  // Body styles. The brand and model names are labels only: every car is drawn from one of these generic shapes, not as a replica of a real model.
  //   wr wheel radius, wb wheelbase, cl ground clearance, bh body height, rh roof height above the body line, ro/fo rear/front overhang,
  //   a,b,c,d where the cabin starts and ends along the body (0..1): a rear window foot, b roof start, c roof end, d windscreen foot.
  const BODY = {
    hatch:   { wr: 21, wb: 108, cl: 12, bh: 40, rh: 40, ro: 22, fo: 26, a: 0.08, b: 0.17, c: 0.62, d: 0.80 },
    sedan:   { wr: 22, wb: 122, cl: 12, bh: 40, rh: 38, ro: 28, fo: 30, a: 0.20, b: 0.32, c: 0.60, d: 0.76 },
    suvc:    { wr: 24, wb: 112, cl: 20, bh: 46, rh: 44, ro: 22, fo: 26, a: 0.06, b: 0.13, c: 0.66, d: 0.82 },
    suv:     { wr: 26, wb: 124, cl: 24, bh: 50, rh: 48, ro: 22, fo: 26, a: 0.05, b: 0.10, c: 0.72, d: 0.86 },
    muv:     { wr: 23, wb: 130, cl: 17, bh: 44, rh: 46, ro: 26, fo: 24, a: 0.06, b: 0.12, c: 0.70, d: 0.86 },
    coupe:   { wr: 22, wb: 114, cl: 11, bh: 36, rh: 32, ro: 22, fo: 30, a: 0.28, b: 0.42, c: 0.60, d: 0.78 },
    sports:  { wr: 21, wb: 112, cl: 8,  bh: 32, rh: 30, ro: 22, fo: 34, a: 0.30, b: 0.44, c: 0.62, d: 0.80 },
    super:   { wr: 21, wb: 108, cl: 6,  bh: 28, rh: 28, ro: 22, fo: 38, a: 0.30, b: 0.44, c: 0.62, d: 0.80 },
    conv:    { wr: 21, wb: 106, cl: 10, bh: 34, rh: 24, ro: 20, fo: 28, a: 0.40, b: 0.46, c: 0.56, d: 0.72, open: true },
    pickup:  { wr: 27, wb: 140, cl: 26, bh: 48, rh: 42, ro: 22, fo: 28, a: 0.52, b: 0.57, c: 0.74, d: 0.88, bed: true },
    van:     { wr: 22, wb: 128, cl: 14, bh: 54, rh: 50, ro: 22, fo: 20, a: 0.04, b: 0.07, c: 0.80, d: 0.92 },
    jeep:    { wr: 27, wb: 104, cl: 26, bh: 46, rh: 44, ro: 18, fo: 20, a: 0.10, b: 0.12, c: 0.70, d: 0.74, boxy: true, spare: true },
  };
  const GENERIC = [
    ["hatch", "Hatchback"], ["sedan", "Sedan"], ["suv", "SUV"], ["coupe", "Coupe"], ["pickup", "Pickup"],
    ["sports", "Sports car"], ["jeep", "Jeep"], ["van", "Van"], ["conv", "Convertible"], ["super", "Supercar"],
  ].map(([id, name]) => ({ id, name, p: BODY[id] }));
  const NEW_CARS = [
    ["Maruti Suzuki", "Alto K10", "hatch"], ["Maruti Suzuki", "WagonR", "hatch"], ["Maruti Suzuki", "Swift", "hatch"], ["Maruti Suzuki", "Baleno", "hatch"],
    ["Maruti Suzuki", "Dzire", "sedan"], ["Maruti Suzuki", "Brezza", "suvc"], ["Maruti Suzuki", "Fronx", "suvc"], ["Maruti Suzuki", "Grand Vitara", "suvc"],
    ["Maruti Suzuki", "Ertiga", "muv"], ["Maruti Suzuki", "Jimny", "jeep"],
    ["Hyundai", "i20", "hatch"], ["Hyundai", "Exter", "suvc"], ["Hyundai", "Venue", "suvc"], ["Hyundai", "Verna", "sedan"], ["Hyundai", "Creta", "suvc"], ["Hyundai", "Alcazar", "suv"],
    ["Tata", "Tiago", "hatch"], ["Tata", "Altroz", "hatch"], ["Tata", "Punch", "suvc"], ["Tata", "Nexon", "suvc"], ["Tata", "Curvv", "suvc"], ["Tata", "Harrier", "suv"], ["Tata", "Safari", "suv"],
    ["Mahindra", "Thar", "jeep"], ["Mahindra", "Bolero", "jeep"], ["Mahindra", "XUV 3XO", "suvc"], ["Mahindra", "Scorpio-N", "suv"], ["Mahindra", "XUV700", "suv"],
    ["Toyota", "Glanza", "hatch"], ["Toyota", "Urban Cruiser Hyryder", "suvc"], ["Toyota", "Innova Crysta", "muv"], ["Toyota", "Fortuner", "suv"], ["Toyota", "Hilux", "pickup"], ["Toyota", "Camry", "sedan"], ["Toyota", "Supra", "sports"],
    ["Honda", "Amaze", "sedan"], ["Honda", "City", "sedan"], ["Honda", "Elevate", "suvc"], ["Honda", "Civic", "sedan"],
    ["Kia", "Sonet", "suvc"], ["Kia", "Seltos", "suvc"], ["Kia", "Carens", "muv"],
    ["MG", "Astor", "suvc"], ["MG", "Hector", "suv"],
    ["Skoda", "Slavia", "sedan"], ["Skoda", "Kushaq", "suvc"], ["Skoda", "Octavia", "sedan"],
    ["Volkswagen", "Polo", "hatch"], ["Volkswagen", "Virtus", "sedan"], ["Volkswagen", "Taigun", "suvc"],
    ["Renault", "Kwid", "hatch"], ["Renault", "Kiger", "suvc"], ["Renault", "Triber", "muv"], ["Nissan", "Magnite", "suvc"], ["Nissan", "GT-R", "sports"],
    ["Jeep", "Compass", "suv"], ["Jeep", "Wrangler", "jeep"], ["Ford", "Endeavour", "suv"], ["Ford", "Mustang", "coupe"], ["Mazda", "MX-5", "conv"],
    ["BMW", "3 Series", "sedan"], ["BMW", "X5", "suv"], ["BMW", "M3", "sedan"], ["BMW", "Z4", "conv"],
    ["Mercedes-Benz", "C-Class", "sedan"], ["Mercedes-Benz", "S-Class", "sedan"], ["Mercedes-Benz", "G-Class", "jeep"], ["Mercedes-Benz", "AMG GT", "sports"],
    ["Audi", "A4", "sedan"], ["Audi", "Q7", "suv"], ["Audi", "R8", "super"], ["Porsche", "911", "sports"], ["Porsche", "Cayenne", "suv"],
    ["Land Rover", "Defender", "jeep"], ["Land Rover", "Range Rover", "suv"], ["Volvo", "XC90", "suv"], ["Mini", "Cooper", "hatch"],
    ["Tesla", "Model 3", "sedan"], ["Tesla", "Model Y", "suvc"], ["Tesla", "Cybertruck", "pickup"],
    ["Lamborghini", "Huracán", "super"], ["Ferrari", "F8 Tributo", "super"], ["McLaren", "720S", "super"], ["Chevrolet", "Corvette", "coupe"],
  ].map(([brand, model, body]) => ({ id: (brand + "-" + model).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, ""), brand, name: model, p: BODY[body] }));

  const ITEMS = {
    car: [...GENERIC, ...NEW_CARS],
    paint: [
      { id: "orange", name: "Sunset orange", p: { c: "#f97316" } },
      { id: "blue", name: "Ocean blue", p: { c: "#2563eb" } },
      { id: "red", name: "Racing red", p: { c: "#dc2626" } },
      { id: "black", name: "Matte black", p: { c: "#1f2937" } },
      { id: "white", name: "Pearl white", p: { c: "#e5e7eb" } },
      { id: "neon", name: "Neon lime", p: { c: "#84cc16" } },
      { id: "gold", name: "Gold", p: { c: "#d4a017", c2: "#fde68a" } },
      { id: "chrome", name: "Chrome", p: { c: "#9ca3af", c2: "#f3f4f6" } },
      { id: "flame", name: "Flame", p: { c: "#ea580c", c2: "#fbbf24", stripe: "#fde047" } },
      { id: "candy", name: "Candy red", p: { c: "#be123c", c2: "#fb7185" } },
      { id: "midnight", name: "Midnight blue", p: { c: "#1e3a8a", c2: "#0f172a" } },
      { id: "teal", name: "Teal", p: { c: "#0d9488" } },
      { id: "violet", name: "Violet", p: { c: "#7c3aed" } },
      { id: "pink", name: "Hot pink", p: { c: "#ec4899" } },
      { id: "sunrise", name: "Sunrise", p: { c: "#f97316", c2: "#ec4899" } },
      { id: "aurora", name: "Aurora", p: { c: "#22d3ee", c2: "#a78bfa" } },
      { id: "copper", name: "Copper", p: { c: "#b45309", c2: "#fcd34d" } },
      { id: "racing-green", name: "Racing green", p: { c: "#166534", stripe: "#fde047" } },
      { id: "army", name: "Army green", p: { c: "#4d5d2a" } },
      { id: "sand", name: "Desert sand", p: { c: "#d6c08f" } },
      { id: "graphite", name: "Graphite", p: { c: "#374151", stripe: "#f97316" } },
      { id: "mint", name: "Mint", p: { c: "#6ee7b7" } },
      { id: "candy-blue", name: "Candy blue", p: { c: "#0284c7", c2: "#7dd3fc" } },
      { id: "tricolour", name: "Tri-colour", p: { c: "#f97316", c2: "#16a34a", stripe: "#f8fafc" } },
    ],
    wheels: [
      { id: "steel", name: "Steel", p: { rim: "#9ca3af", n: 0 } },
      { id: "alloy", name: "Silver alloy", p: { rim: "#d1d5db", n: 5 } },
      { id: "black", name: "Black alloy", p: { rim: "#1f2937", n: 5, hub: "#9ca3af" } },
      { id: "chrome", name: "Chrome", p: { rim: "#f3f4f6", n: 6 } },
      { id: "sport", name: "Sport spoke", p: { rim: "#cbd5e1", n: 10 } },
      { id: "gold", name: "Gold", p: { rim: "#d4a017", n: 5 } },
      { id: "red", name: "Red", p: { rim: "#dc2626", n: 5 } },
      { id: "blue", name: "Blue", p: { rim: "#2563eb", n: 6 } },
      { id: "neon", name: "Neon lime", p: { rim: "#84cc16", n: 5, hub: "#111827" } },
      { id: "bronze", name: "Bronze", p: { rim: "#b45309", n: 8 } },
      { id: "white", name: "White", p: { rim: "#f8fafc", n: 5 } },
      { id: "carbon", name: "Carbon and red", p: { rim: "#111827", n: 10, hub: "#dc2626" } },
      { id: "teal", name: "Teal", p: { rim: "#14b8a6", n: 6 } },
      { id: "pink", name: "Pink", p: { rim: "#ec4899", n: 5 } },
      { id: "offroad", name: "Off-road beadlock", p: { rim: "#374151", n: 8, hub: "#f59e0b", chunky: true } },
      { id: "hubcap", name: "Classic hubcap", p: { rim: "#e5e7eb", n: 0, dish: true } },
    ],
    hat: [
      { id: "cap-red", name: "Red cap", p: { kind: "cap", c: "#dc2626" } },
      { id: "cap-blue", name: "Blue cap", p: { kind: "cap", c: "#2563eb" } },
      { id: "shades", name: "Sunglasses", p: { kind: "shades", c: "#111827" } },
      { id: "cap-black", name: "Black cap", p: { kind: "cap", c: "#111827" } },
      { id: "none", name: "Bare head", p: { kind: "none", c: "#111827" } },
      { id: "beanie", name: "Orange beanie", p: { kind: "beanie", c: "#f97316" } },
      { id: "cowboy", name: "Cowboy hat", p: { kind: "cowboy", c: "#92400e" } },
      { id: "bucket", name: "Bucket hat", p: { kind: "bucket", c: "#4d5d2a" } },
      { id: "helmet", name: "Racing helmet", p: { kind: "helmet", c: "#f3f4f6", stripe: "#dc2626" } },
      { id: "cap-white", name: "White cap", p: { kind: "cap", c: "#f3f4f6" } },
      { id: "cap-teal", name: "Teal cap", p: { kind: "cap", c: "#14b8a6" } },
      { id: "beanie-grey", name: "Grey beanie", p: { kind: "beanie", c: "#6b7280" } },
      { id: "aviators", name: "Aviators", p: { kind: "shades", c: "#d4a017" } },
      { id: "flat", name: "Flat cap", p: { kind: "flat", c: "#78716c" } },
      { id: "cap-pink", name: "Pink cap", p: { kind: "cap", c: "#ec4899" } },
      { id: "cowboy-black", name: "Black cowboy hat", p: { kind: "cowboy", c: "#1f2937" } },
      { id: "helmet-gold", name: "Gold racing helmet", p: { kind: "helmet", c: "#d4a017", stripe: "#111827" } },
      { id: "beanie-green", name: "Green beanie", p: { kind: "beanie", c: "#16a34a" } },
    ],
    plate: [
      { id: "white", name: "White", p: { bg: "#f9fafb", fg: "#111827" } },
      { id: "yellow", name: "Yellow", p: { bg: "#facc15", fg: "#111827" } },
      { id: "green", name: "Green (EV)", p: { bg: "#16a34a", fg: "#f9fafb" } },
      { id: "black", name: "Black", p: { bg: "#111827", fg: "#facc15" } },
      { id: "blue", name: "Blue", p: { bg: "#1d4ed8", fg: "#f9fafb" } },
      { id: "gold", name: "Gold", p: { bg: "#d4a017", fg: "#3b2300" } },
      { id: "neon", name: "Neon", p: { bg: "#0b1326", fg: "#84cc16" } },
      { id: "carbon", name: "Carbon", p: { bg: "#374151", fg: "#f9fafb" } },
      { id: "orange", name: "Orange", p: { bg: "#f97316", fg: "#1a0f05" } },
      { id: "red", name: "Red", p: { bg: "#b91c1c", fg: "#f9fafb" } },
      { id: "pink", name: "Pink", p: { bg: "#ec4899", fg: "#1f0a14" } },
      { id: "teal", name: "Teal", p: { bg: "#0d9488", fg: "#f0fdfa" } },
      { id: "silver", name: "Silver", p: { bg: "#cbd5e1", fg: "#0f172a" } },
      { id: "midnight", name: "Midnight", p: { bg: "#1e1b4b", fg: "#a5b4fc" } },
    ],
  };

  const STARTERS = 5; // first 5 of each slot are free
  // Drive 1 unlocks UNLOCKS[0], drive 2 unlocks UNLOCKS[1], and so on.
  const UNLOCKS = [
    ["paint", "neon"], ["wheels", "gold"], ["hat", "beanie"], ["plate", "gold"],
    ["car", "sports"], ["paint", "gold"], ["wheels", "bronze"], ["hat", "cowboy"],
    ["plate", "neon"], ["car", "jeep"], ["paint", "chrome"], ["wheels", "carbon"],
    ["hat", "helmet"], ["plate", "carbon"], ["paint", "flame"], ["car", "super"],
  ];
  // The new items follow the first 16, mixed across slots (cars are the biggest group, so they come most often).
  (function addNewUnlocks() {
    const have = new Set(UNLOCKS.map((u) => u.join("/")));
    const q = {};
    for (const sl of SLOTS) q[sl.id] = ITEMS[sl.id].slice(STARTERS).filter((it) => !have.has(sl.id + "/" + it.id)).map((it) => [sl.id, it.id]);
    const order = ["car", "paint", "car", "wheels", "car", "hat", "car", "plate"];
    let left = Object.values(q).reduce((n, a) => n + a.length, 0), i = 0;
    while (left > 0) { const slot = order[i++ % order.length]; if (q[slot].length) { UNLOCKS.push(q[slot].shift()); left--; } }
  })();
  const DEFAULT_LOOK = { car: "hatch", paint: "orange", wheels: "steel", hat: "cap-red", plate: "white", plateText: "DRIVE 01" };
  // (the avatar is part of the same saved look; DEFAULT_AVATAR is defined further down, so the default look has none until chosen)

  const find = (slot, id) => (ITEMS[slot] || []).find((x) => x.id === id) || null;
  /** 0 = free from the start; N = unlocked by finishing drive number N; -1 = not an item */
  function unlockRide(slot, id) {
    const list = ITEMS[slot] || [];
    const i = list.findIndex((x) => x.id === id);
    if (i < 0) return -1;
    if (i < STARTERS) return 0;
    const u = UNLOCKS.findIndex(([s, x]) => s === slot && x === id);
    return u < 0 ? -1 : u + 1;
  }
  const isUnlocked = (slot, id, rides) => { const n = unlockRide(slot, id); return n >= 0 && n <= rides; };
  const cleanPlate = (t) => String(t == null ? "" : t).toUpperCase().replace(/[^A-Z0-9 .-]/g, "").replace(/\s+/g, " ").trim().slice(0, 13);

  /** Returns a clean look, or {error}. Every chosen item must exist and be unlocked for `rides` finished drives. */
  function validateLook(input, rides) {
    const look = {};
    for (const s of SLOTS) {
      const id = input && input[s.id];
      if (!find(s.id, id)) return { error: `Unknown ${s.label.toLowerCase()} item.` };
      if (!isUnlocked(s.id, id, rides)) return { error: `That ${s.label.toLowerCase()} is still locked.` };
      look[s.id] = id;
    }
    look.plateText = cleanPlate(input.plateText) || DEFAULT_LOOK.plateText;
    look.avatar = cleanAvatar(input.avatar);
    return { look };
  }
  const withDefaults = (look) => ({ ...DEFAULT_LOOK, ...(look || {}), avatar: cleanAvatar(look && look.avatar) });


  // ------------------------------------------------------------------ profile picture: a driver (all options free)
  const AVATAR = {
    bg: ["#14b8a6", "#2563eb", "#16a34a", "#7c3aed", "#dc2626", "#f97316", "#ec4899", "#eab308", "#475569", "#0f172a", "sunset", "ocean", "night"],
    skin: ["#f6d3b3", "#e8b98d", "#d19a6c", "#b27a4e", "#8a5a3a", "#5e3b24"],
    cap: ["#dc2626", "#2563eb", "#111827", "#f3f4f6", "#facc15", "#16a34a", "#f97316", "#7c3aed", "#ec4899", "#0d9488", "#6b7280", "#92400e"],
    shirt: ["#1f2937", "#7c4a21", "#1d4ed8", "#b91c1c", "#4d5d2a", "#d9f01c", "#e5e7eb", "#5b21b6", "#f97316", "#0f766e"],
    style: ["cap", "shades", "beanie", "none"],
    badge: ["", "⭐", "🔥", "⚡", "🏁", "🚗", "🦅", "🐺", "🦁", "🐉", "💀", "🌙", "🏔️", "❤️"],
  };
  const DEFAULT_AVATAR = { bg: "#14b8a6", skin: "#e8b98d", cap: "#dc2626", shirt: "#1f2937", style: "cap", badge: "" };
  const pick = (list, v, d) => (list.includes(v) ? v : d);
  /** Always returns a complete, valid avatar (unknown values fall back to the default). */
  function cleanAvatar(a) {
    a = a && typeof a === "object" ? a : {};
    return {
      bg: pick(AVATAR.bg, a.bg, DEFAULT_AVATAR.bg), skin: pick(AVATAR.skin, a.skin, DEFAULT_AVATAR.skin),
      cap: pick(AVATAR.cap, a.cap, DEFAULT_AVATAR.cap), shirt: pick(AVATAR.shirt, a.shirt, DEFAULT_AVATAR.shirt),
      style: pick(AVATAR.style, a.style, "cap"), badge: pick(AVATAR.badge, a.badge, ""),
    };
  }
  let avCounter = 0;
  function avatarSvg(input) {
    const a = cleanAvatar(input), id = "av" + (avCounter++);
    const grad = { sunset: ["#f97316", "#ec4899"], ocean: ["#22d3ee", "#2563eb"], night: ["#312e81", "#0f172a"] }[a.bg];
    const bgFill = grad ? `url(#${id}b)` : a.bg;
    const defs = `<clipPath id="${id}c"><circle cx="50" cy="50" r="50"/></clipPath>` + (grad ? `<linearGradient id="${id}b" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${grad[0]}"/><stop offset="1" stop-color="${grad[1]}"/></linearGradient>` : "");
    let g = `<rect width="100" height="100" fill="${bgFill}"/>`;
    g += `<path d="M 6 100 Q 10 71 50 67 Q 90 71 94 100 Z" fill="${a.shirt}"/><path d="M 40 68 L 50 80 L 60 68 Q 50 63 40 68 Z" fill="rgba(255,255,255,.25)"/>`;
    g += `<path d="M 24 100 Q 30 80 44 76 L 44 100 Z" fill="rgba(0,0,0,.28)"/><path d="M 62 78 L 78 100 L 66 100 L 56 80 Z" fill="rgba(0,0,0,.18)"/>`; // seat belt
    g += `<rect x="43" y="56" width="14" height="16" rx="5" fill="${a.skin}"/><rect x="43" y="56" width="14" height="16" rx="5" fill="rgba(0,0,0,.18)"/>`;
    g += `<ellipse cx="50" cy="44" rx="19" ry="22" fill="${a.skin}"/>`;
    g += `<ellipse cx="42.5" cy="47" rx="1.8" ry="2.2" fill="#1f2937"/><ellipse cx="57.5" cy="47" rx="1.8" ry="2.2" fill="#1f2937"/><path d="M 43 57 Q 50 62 57 57" stroke="#7c2d12" stroke-width="2" fill="none" stroke-linecap="round"/><path d="M 50 48 L 48.5 53 L 51.5 53" stroke="rgba(0,0,0,.3)" stroke-width="1.4" fill="none"/>`;
    if (a.style === "shades") {
      g += `<rect x="31" y="41" width="17" height="10" rx="4" fill="#0f172a"/><rect x="52" y="41" width="17" height="10" rx="4" fill="#0f172a"/><rect x="47" y="44" width="6" height="2.5" fill="#0f172a"/>`;
      g += `<path d="M 34 43 L 40 43" stroke="rgba(255,255,255,.5)" stroke-width="1.6"/><path d="M 28 36 Q 50 14 72 36 Q 60 24 50 24 Q 40 24 28 36 Z" fill="#1f2937"/>`;
    } else if (a.style === "beanie") {
      g += `<path d="M 29 40 Q 29 12 50 12 Q 71 12 71 40 L 71 34 Q 50 28 29 34 Z" fill="${a.cap}"/><rect x="28" y="32" width="44" height="9" rx="4" fill="rgba(0,0,0,.2)"/><circle cx="50" cy="10" r="5" fill="${a.cap}"/>`;
    } else if (a.style === "cap") {
      g += `<path d="M 29 38 Q 29 13 50 13 Q 71 13 71 38 Z" fill="${a.cap}"/><path d="M 52 36 L 84 36 Q 86 41 80 41 L 52 41 Z" fill="rgba(0,0,0,.35)"/><path d="M 52 36 L 84 36 Q 86 38 82 39 L 52 39 Z" fill="${a.cap}"/><circle cx="50" cy="14" r="2.6" fill="rgba(255,255,255,.7)"/>`;
    } else {
      g += `<path d="M 31 40 Q 30 20 50 20 Q 70 20 69 40 Q 60 28 50 28 Q 40 28 31 40 Z" fill="#2b1b12"/>`;
    }
    if (a.badge) g += `<circle cx="80" cy="80" r="13" fill="#0b1326" stroke="#fff" stroke-width="2.5"/><text x="80" y="86" text-anchor="middle" font-size="16">${a.badge}</text>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100" role="img" aria-label="Profile picture"><defs>${defs}</defs><g clip-path="url(#${id}c)">${g}</g></svg>`;
  }

  // ------------------------------------------------------------------ drawing (browser only)
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
  let uidCounter = 0;
  function hatSvg(h, cx, cy) {  // a head of radius 9 at (cx, cy), the car faces right
    const k = h.kind, c = h.c; let s = "";
    if (k === "cap") s += `<path d="M ${cx - 10} ${cy - 2} Q ${cx - 10} ${cy - 13} ${cx} ${cy - 13} Q ${cx + 10} ${cy - 13} ${cx + 10} ${cy - 2} Z" fill="${c}"/><path d="M ${cx + 2} ${cy - 3} L ${cx + 18} ${cy - 2} L ${cx + 2} ${cy} Z" fill="${c}" stroke="rgba(0,0,0,.35)" stroke-width="1"/>`;
    else if (k === "beanie") s += `<path d="M ${cx - 10} ${cy - 1} Q ${cx - 11} ${cy - 15} ${cx} ${cy - 15} Q ${cx + 11} ${cy - 15} ${cx + 10} ${cy - 1} Z" fill="${c}"/><rect x="${cx - 11}" y="${cy - 5}" width="22" height="5" rx="2" fill="rgba(0,0,0,.22)"/><circle cx="${cx}" cy="${cy - 17}" r="3" fill="${c}"/>`;
    else if (k === "cowboy") s += `<path d="M ${cx - 7} ${cy - 4} Q ${cx - 7} ${cy - 17} ${cx} ${cy - 17} Q ${cx + 7} ${cy - 17} ${cx + 7} ${cy - 4} Z" fill="${c}"/><path d="M ${cx - 19} ${cy - 3} Q ${cx} ${cy + 1} ${cx + 19} ${cy - 3} Q ${cx + 15} ${cy - 6} ${cx} ${cy - 5} Q ${cx - 15} ${cy - 6} ${cx - 19} ${cy - 3} Z" fill="${c}" stroke="rgba(0,0,0,.3)" stroke-width="1"/>`;
    else if (k === "bucket") s += `<path d="M ${cx - 9} ${cy - 3} Q ${cx - 9} ${cy - 14} ${cx} ${cy - 14} Q ${cx + 9} ${cy - 14} ${cx + 9} ${cy - 3} Z" fill="${c}"/><path d="M ${cx - 15} ${cy - 1} Q ${cx} ${cy - 5} ${cx + 15} ${cy - 1} L ${cx + 13} ${cy + 1} Q ${cx} ${cy - 2} ${cx - 13} ${cy + 1} Z" fill="${c}" stroke="rgba(0,0,0,.3)" stroke-width="1"/>`;
    else if (k === "flat") s += `<path d="M ${cx - 11} ${cy - 1} Q ${cx - 10} ${cy - 11} ${cx + 2} ${cy - 11} Q ${cx + 13} ${cy - 10} ${cx + 12} ${cy - 1} Z" fill="${c}"/><path d="M ${cx + 4} ${cy - 2} L ${cx + 16} ${cy - 1} L ${cx + 4} ${cy + 1} Z" fill="${c}" stroke="rgba(0,0,0,.3)" stroke-width="1"/>`;
    else if (k === "helmet") { s += `<path d="M ${cx - 11} ${cy + 6} Q ${cx - 13} ${cy - 15} ${cx} ${cy - 15} Q ${cx + 13} ${cy - 15} ${cx + 11} ${cy + 6} L ${cx + 9} ${cy + 7} L ${cx - 9} ${cy + 7} Z" fill="${c}"/>`;
      if (h.stripe) s += `<path d="M ${cx} ${cy - 15} L ${cx} ${cy - 2}" stroke="${h.stripe}" stroke-width="3.5"/>`;
      s += `<path d="M ${cx - 1} ${cy - 5} L ${cx + 11} ${cy - 4} Q ${cx + 11} ${cy + 3} ${cx + 3} ${cy + 3} L ${cx - 1} ${cy + 3} Z" fill="#0f172a" opacity=".9"/>`; }
    else if (k === "shades") s += `<rect x="${cx - 1}" y="${cy - 3}" width="12" height="5" rx="2.2" fill="${c}"/><path d="M ${cx - 9} ${cy - 3} L ${cx} ${cy - 3}" stroke="${c}" stroke-width="1.6"/><path d="M ${cx - 9} ${cy - 5} Q ${cx - 6} ${cy - 13} ${cx + 3} ${cy - 12} Q ${cx - 4} ${cy - 8} ${cx - 8} ${cy - 3} Z" fill="#2b1b12"/>`;
    else s += `<path d="M ${cx - 9} ${cy - 3} Q ${cx - 9} ${cy - 13} ${cx + 1} ${cy - 12} Q ${cx - 4} ${cy - 8} ${cx - 8} ${cy - 2} Z" fill="#2b1b12"/>`;
    return s;
  }
  function driverSvg(lookIn) {
    const look = withDefaults(lookIn), av = look.avatar;
    const car = (find("car", look.car) || ITEMS.car[0]).p, paint = (find("paint", look.paint) || ITEMS.paint[0]).p;
    const wheels = (find("wheels", look.wheels) || ITEMS.wheels[0]).p, hat = (find("hat", look.hat) || ITEMS.hat[0]).p;
    const plate = (find("plate", look.plate) || ITEMS.plate[0]).p;
    const uid = "g" + (uidCounter++);
    const ground = 178, wr = car.wr, W = 380;
    const total = car.ro + car.wb + car.fo;                       // body length between the bumpers
    const x0 = (W - total) / 2, x1 = x0 + total;                  // rear and front bumper
    const rx = x0 + car.ro, fx = rx + car.wb, ry = ground - wr;   // wheel centres
    const yb = ground - car.cl, yt = yb - car.bh, yr = yt - car.rh; // underbody, beltline, roof
    const fill = paint.c2 ? `url(#${uid})` : paint.c;
    const defs = paint.c2 ? `<linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${paint.c2}"/><stop offset=".55" stop-color="${paint.c}"/><stop offset="1" stop-color="${paint.c2}"/></linearGradient>` : "";
    const at = (t) => x0 + total * t;
    let s = "";
    s += `<ellipse cx="${W / 2}" cy="${ground + 3}" rx="${total / 2 + 6}" ry="6" fill="rgba(0,0,0,.35)"/>`;
    // cabin glass shape (drawn first so the body sits over its lower edge)
    const A = at(car.a), B = at(car.b), C = at(car.c), D = at(car.d);
    const cabin = car.open
      ? `M ${C} ${yt} L ${D} ${yt} L ${C + 6} ${yr} L ${C - 4} ${yr} Z`
      : car.boxy
        ? `M ${A} ${yt} L ${B} ${yr} L ${C} ${yr} L ${D} ${yt} Z`
        : `M ${A} ${yt} Q ${(A + B) / 2 - 2} ${yr + car.rh * 0.15} ${B} ${yr} L ${C} ${yr} Q ${(C + D) / 2 + 4} ${yr + car.rh * 0.1} ${D} ${yt} Z`;
    // pickup bed and spare wheel behind
    if (car.bed) s += `<rect x="${x0}" y="${yt - 14}" width="${at(car.a) - x0}" height="16" rx="2" fill="${fill}" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/>`;
    if (car.spare) s += `<circle cx="${x0 - 2}" cy="${yt + 6}" r="${wr - 4}" fill="#111827" stroke="#374151" stroke-width="3"/>`;
    // roof / cabin body colour, then windows
    s += `<path d="${cabin}" fill="${car.open ? "none" : fill}" stroke="rgba(0,0,0,.35)" stroke-width="1.5" stroke-linejoin="round"/>`;
    const gx = (a, b, t) => a + (b - a) * t;
    if (!car.open) {
      const inset = 5, wy = yr + 6;
      const gl = car.boxy
        ? `M ${A + inset + 3} ${yt - 2} L ${B + inset} ${wy} L ${C - 2} ${wy} L ${D - inset - 4} ${yt - 2} Z`
        : `M ${A + inset + 2} ${yt - 2} Q ${(A + B) / 2 + 1} ${wy + car.rh * 0.15} ${B + inset} ${wy} L ${C - 3} ${wy} Q ${(C + D) / 2 + 3} ${wy + car.rh * 0.1} ${D - inset - 3} ${yt - 2} Z`;
      s += `<path d="${gl}" fill="#bfe3f7" opacity=".92"/>`;
      const px = gx(A, D, 0.46); s += `<line x1="${px}" y1="${yr + 5}" x2="${px}" y2="${yt - 2}" stroke="${paint.c}" stroke-width="3"/>`; // B-pillar
    } else {
      s += `<path d="M ${C - 1} ${yt - 1} L ${C + 5} ${yr + 3} L ${C - 2} ${yr + 3} Z" fill="#bfe3f7" opacity=".9"/>`;
    }
    // driver, seen through the side window: in the front seat, clipped to the cabin so a hat never pokes out of the roof
    const hx = car.open ? gx(B, D, 0.45) : B + (C - B) * 0.66, hy = Math.max(yr + 16, yt - 19);
    const clipId = uid + "k";
    if (!car.open) s += `<clipPath id="${clipId}"><path d="${cabin}"/></clipPath>`;
    s += car.open ? "" : `<g clip-path="url(#${clipId})">`;
    s += `<path d="M ${hx - 12} ${yt + 1} Q ${hx - 12} ${hy + 8} ${hx} ${hy + 9} Q ${hx + 12} ${hy + 8} ${hx + 12} ${yt + 1} Z" fill="${av.shirt}"/>`;
    s += `<circle cx="${hx}" cy="${hy}" r="9" fill="${av.skin}"/><circle cx="${hx + 4}" cy="${hy - 1}" r="1.2" fill="#1f2937"/>`;
    s += hatSvg(hat, hx, hy);
    s += car.open ? "" : `</g>`;
    s += `<path d="M ${hx + 11} ${yt - 5} L ${hx + 20} ${yt + 1}" stroke="#111827" stroke-width="3" stroke-linecap="round"/>`; // steering wheel
    // lower body with wheel arches
    const noseDrop = car.bed ? 0 : Math.min(14, car.bh * 0.3);
    s += `<path d="M ${x0} ${yb} L ${x0} ${yt + 6} Q ${x0} ${yt} ${x0 + 8} ${yt} L ${x1 - fo(car) } ${yt} Q ${x1 - 4} ${yt + noseDrop * 0.3} ${x1} ${yt + noseDrop} L ${x1} ${yb - 4} Q ${x1} ${yb} ${x1 - 6} ${yb} Z" fill="${fill}" stroke="rgba(0,0,0,.4)" stroke-width="1.5" stroke-linejoin="round"/>`;
    if (paint.stripe) s += `<rect x="${x0 + 2}" y="${yt + car.bh * 0.35}" width="${total - 4}" height="5" fill="${paint.stripe}" opacity=".9"/>`;
    s += `<path d="M ${x0 + 6} ${yb - 3} L ${x1 - 6} ${yb - 3}" stroke="rgba(0,0,0,.35)" stroke-width="3"/>`; // sill
    // door line and handle, lights, mirror
    const dx = gx(A, D, 0.46);
    s += `<line x1="${dx}" y1="${yt}" x2="${dx}" y2="${yb - 4}" stroke="rgba(0,0,0,.35)" stroke-width="1.5"/><rect x="${dx + 6}" y="${yt + 5}" width="9" height="3" rx="1.5" fill="rgba(0,0,0,.45)"/>`;
    s += `<rect x="${x1 - 9}" y="${yt + 3}" width="9" height="${Math.min(10, car.bh * 0.28)}" rx="3" fill="#fde68a" stroke="rgba(0,0,0,.4)" stroke-width="1"/>`;
    s += `<rect x="${x0}" y="${yt + 3}" width="6" height="${Math.min(10, car.bh * 0.28)}" rx="2" fill="#ef4444"/>`;
    if (!car.open) s += `<rect x="${D - 3}" y="${yt - 7}" width="8" height="6" rx="2" fill="${paint.c}" stroke="rgba(0,0,0,.4)" stroke-width="1"/>`;
    // wheels
    const wheel = (cx) => {
      let w = `<circle cx="${cx}" cy="${ry}" r="${wr + 4}" fill="#0b0f19"/><circle cx="${cx}" cy="${ry}" r="${wr}" fill="#111827" stroke="#0b0f19" stroke-width="${wheels.chunky ? 6 : 4}"/>`;
      const rr = wr - (wheels.chunky ? 9 : 6);
      w += `<circle cx="${cx}" cy="${ry}" r="${rr}" fill="${wheels.dish ? wheels.rim : "#1f2937"}" stroke="${wheels.rim}" stroke-width="2.5"/>`;
      for (let i = 0; i < (wheels.n || 0); i++) { const t = (i / wheels.n) * Math.PI * 2; w += `<line x1="${cx}" y1="${ry}" x2="${cx + Math.cos(t) * (rr - 1)}" y2="${ry + Math.sin(t) * (rr - 1)}" stroke="${wheels.rim}" stroke-width="${wheels.n > 8 ? 1.6 : 2.6}"/>`; }
      w += `<circle cx="${cx}" cy="${ry}" r="${wheels.dish ? 5 : 3.6}" fill="${wheels.hub || wheels.rim}"/>`;
      return w;
    };
    s += wheel(rx) + wheel(fx);
    // showroom number plate under the car
    const pl = look.plateText.length, pw = Math.max(70, pl * 7.2 + 16);
    s += `<g transform="translate(${W / 2 - pw / 2} 192)"><rect width="${pw}" height="22" rx="4" fill="${plate.bg}" stroke="#0b0f19" stroke-width="1.5"/><text x="${pw / 2}" y="15.5" text-anchor="middle" font-family="monospace" font-weight="700" font-size="${pl > 9 ? 10.5 : 12}" fill="${plate.fg}">${esc(look.plateText)}</text></g>`;
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="50 36 280 184" role="img" aria-label="Your car"><defs>${defs}</defs>${s}</svg>`;
  }
  function fo(car) { return Math.min(car.fo, 18) + 2; }

  const brands = () => [...new Set(ITEMS.car.map((b) => b.brand || "Generic"))];
  const api = { SLOTS, ITEMS, brands, AVATAR, DEFAULT_AVATAR, cleanAvatar, avatarSvg, UNLOCKS, STARTERS, DEFAULT_LOOK, find, unlockRide, isUnlocked, validateLook, cleanPlate, withDefaults, riderSvg: driverSvg, driverSvg };
  if (typeof module !== "undefined" && module.exports) module.exports = api; else root.RC_ITEMS = api;
})(typeof self !== "undefined" ? self : this);
