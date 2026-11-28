/* pixel-world.js — replaces the old "LIVING WORLD" canvas block.
   Renders at 1/3 resolution (1 unit = 3 screen px) so every sprite is a real chunky pixel.
   Speeds are per-second, so it runs the same on 60Hz and 120Hz screens. */
(function () {
  if (typeof prefersReducedMotion !== 'undefined' && prefersReducedMotion) return;
  const cv = document.getElementById('world-canvas');
  if (!cv) return;
  const ctx = cv.getContext('2d');
  const S = 3, ROAD = 18, ROAD_SPEED = 18; // road scrolls 54px/s = 18 units/s (matches CSS)
  let W, H, RT, T = 0, NIGHT = false;
  const rnd = (a, b) => a + Math.random() * (b - a);
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const isNight = () => document.documentElement.getAttribute('data-theme') === 'night';

  /* ── drawing helpers ── */
  const px = (x, y, w, h, c) => { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); };
  function disc(cx, cy, r, c) {
    cx = Math.round(cx); cy = Math.round(cy); ctx.fillStyle = c;
    for (let dy = -r; dy <= r; dy++) { const w = Math.floor(Math.sqrt(r * r + r * 0.6 - dy * dy)); ctx.fillRect(cx - w, cy + dy, 2 * w + 1, 1); }
  }
  function spr(rows, pal, x, y, flip) {
    x = Math.round(x); y = Math.round(y); const w = rows[0].length;
    for (let j = 0; j < rows.length; j++) for (let i = 0; i < w; i++) {
      const ch = rows[j][i]; if (ch === '.' || !pal[ch]) continue;
      ctx.fillStyle = pal[ch]; ctx.fillRect(x + (flip ? w - 1 - i : i), y + j, 1, 1);
    }
  }
  const mc = {};
  function mixHex(h, t, k) {
    const key = h + t + k; if (mc[key]) return mc[key];
    const a = parseInt(h.slice(1), 16), b = parseInt(t.slice(1), 16);
    const m = s => Math.round(((a >> s) & 255) * (1 - k) + ((b >> s) & 255) * k);
    return (mc[key] = 'rgb(' + m(16) + ',' + m(8) + ',' + m(0) + ')');
  }
  const C = h => NIGHT ? mixHex(h, '#0a0a2a', 0.42) : h;

  /* ── palettes ── */
  const BASE = {
    0: { leaf: ['#1d5c2e', '#2f8a3f', '#4fb04f', '#9fe38a'], pine: ['#14502d', '#1f7a40', '#46ad62'], trunk: ['#6b3a1f', '#9a6238'] },
    1: { leaf: ['#0a2220', '#123a36', '#1c5750', '#4a9a90'], pine: ['#09201f', '#0f332f', '#1d5a52'], trunk: ['#1b1428', '#2e2340'] }
  };
  const PALS = {};
  [0, 1].forEach(n => [0, 1].forEach(f => {
    const h = n ? '#16143a' : '#bfe0ee', k = f ? 0.35 : 0, m = a => a.map(c => k ? mixHex(c, h, k) : c);
    PALS[n + '' + f] = { leaf: m(BASE[n].leaf), pine: m(BASE[n].pine), trunk: m(BASE[n].trunk) };
  }));
  const CARS = [['#e6483f', '#a92c26', '#f58a7f'], ['#3b6fd4', '#274a96', '#7da3ea'], ['#4fa83f', '#33742a', '#8bd47a'],
    ['#e8b83a', '#a8801f', '#f7dc84'], ['#9b51c4', '#6a3490', '#c593e3'], ['#2fa6a0', '#1f726d', '#7fd6d0']];
  const MAIN_CAR = CARS[0];

  /* ── REGIONS: the car "travels" General Trias → Dasmariñas → Imus → Bacoor → Manila, scenery changes along the way ── */
  const REGIONS = [
    { name: ['GENERAL', 'TRIAS'], kind: 'rural', mt: 0.55, trees: ['palm', 'palm', 'oak', 'oak', 'pine'], gap: [26, 52] },
    { name: ['DASMARI\u00D1AS'], kind: 'suburb', mt: 0.45, trees: ['oak', 'palm', 'oak', 'pine'], gap: [18, 36] },
    { name: ['IMUS'], kind: 'town', mt: 0.4, trees: ['oak', 'oak', 'palm', 'pine'], gap: [14, 30] },
    { name: ['BACOOR'], kind: 'midrise', mt: 0.25, trees: ['oak', 'palm', 'oak'], gap: [10, 22] },
    { name: ['MANILA'], kind: 'city', mt: 0.2, trees: ['oak', 'palm', 'oak'], gap: [8, 18] }
  ];
  let regIdx = 0, regT = 28, pendSign = null, churchDone = false;
  const signs = [], REG = () => REGIONS[regIdx];
  const hs = n => (Math.imul(n | 0, 2654435761) >>> 0) % 1000 / 1000;
  const bc = {};
  function bgc(h) { // backdrop colour: dimmed at night + atmospheric haze for depth
    const key = (NIGHT ? 'n' : 'd') + h; if (bc[key]) return bc[key];
    const v = parseInt(h.slice(1), 16); let r = v >> 16, g = (v >> 8) & 255, b = v & 255;
    if (NIGHT) { r *= 0.5; g *= 0.5; b *= 0.55; }
    const t = NIGHT ? [22, 20, 58] : [191, 224, 238], k = NIGHT ? 0.22 : 0.2;
    return (bc[key] = 'rgb(' + Math.round(r * (1 - k) + t[0] * k) + ',' + Math.round(g * (1 - k) + t[1] * k) + ',' + Math.round(b * (1 - k) + t[2] * k) + ')');
  }

  /* ── scrolling layers ── */
  function Layer(speed, gap, make) {
    return {
      items: [], nx: 0, speed,
      reset() { this.items.length = 0; let x = -30; while (x < W + 60) { this.items.push(make(x)); x += (typeof gap === 'function' ? gap() : rnd(gap[0], gap[1])); } this.nx = x; },
      update(dt) {
        const d = this.speed * dt; this.items.forEach(i => i.x -= d); this.nx -= d;
        while (this.items.length && this.items[0].x < -40) this.items.shift();
        while (this.nx < W + 60) { this.items.push(make(this.nx)); this.nx += (typeof gap === 'function' ? gap() : rnd(gap[0], gap[1])); }
      }
    };
  }
  const mkTree = far => x => ({ x, far, k: pick(REG().trees), ph: rnd(0, 6.28), sp: rnd(0.5, 1) });
  const farTrees = Layer(ROAD_SPEED * 0.5, [20, 46], mkTree(true));
  const nearTrees = Layer(ROAD_SPEED, [36, 84], mkTree(false));
  const lamps = Layer(ROAD_SPEED, [120, 190], x => ({ x, f: rnd(0, 6) }));
  const bushes = Layer(ROAD_SPEED, [26, 64], x => ({ x, r: pick([2, 3, 3]), fl: pick(['#ff7aa8', '#ffd24a', '#ffffff', '#b388ff']), n: Math.floor(rnd(1, 4)) }));

  const mkMount = far => x => ({ x, s: Math.floor(Math.random() * 99999), w: rnd(34, 64), k: far ? 'peak' : 'hill',
    h: Math.max(3, Math.round(rnd(16, 32) * REG().mt * (far ? 1.9 : 1.0))) });
  const mFar = Layer(3, [16, 30], mkMount(true));
  const mHill = Layer(5, [14, 26], mkMount(false));
  function mkBuilding(x) {
    const R = REG(), s = Math.floor(Math.random() * 99999); let k, w, h;
    if (R.kind === 'rural') { k = pick(['nipa', 'nipa', 'house', 'house', 'house']); }
    else if (R.kind === 'suburb') { k = pick(['house', 'house', 'house', 'shop']); }
    else if (R.kind === 'town') { if (!churchDone && Math.random() < 0.15) { k = 'church'; churchDone = true; } else k = pick(['shop', 'shop', 'house', 'shop']); }
    else if (R.kind === 'midrise') { k = pick(['tower', 'shop', 'tower']); }
    else { k = 'tower'; }
    if (k === 'house') { w = Math.round(rnd(14, 20)); h = Math.round(rnd(9, 12)); }
    else if (k === 'shop') { w = Math.round(rnd(16, 22)); h = Math.round(rnd(14, 19)); }
    else if (k === 'tower') { w = Math.round(rnd(12, 22)); h = Math.round(R.kind === 'midrise' ? rnd(18, 32) : rnd(28, 64)); }
    else { w = 14; h = 12; }
    return { x, s, k, w, h };
  }
  const bgb = Layer(8, () => rnd(REG().gap[0], REG().gap[1]), mkBuilding);

  /* ── TREES ── */
  function tree(t) {
    const P = PALS[(NIGHT ? 1 : 0) + '' + (t.far ? 1 : 0)], far = t.far, x = Math.round(t.x), y = RT + (far ? 1 : 3);
    const sw = Math.round(Math.sin(T * t.sp * 1.3 + t.ph) * (far ? 1 : 1.7));
    if (t.k === 'oak') {
      const r = far ? 5 : 8, th = far ? 7 : 11;
      px(x - 1, y - th, far ? 2 : 3, th, P.trunk[0]); px(x, y - th, 1, th, P.trunk[1]); px(x - 2, y - 1, far ? 4 : 5, 1, P.trunk[0]);
      const cy = y - th - r + 2, rr = Math.round(r * 0.72);
      const cl = [[sw, 0, r], [-r * 0.8 + sw * 0.6, r * 0.35, rr], [r * 0.8 + sw * 0.6, r * 0.35, rr]];
      cl.forEach(c => disc(x + c[0], cy + c[1], c[2] + 1, P.leaf[0]));
      cl.forEach(c => disc(x + c[0], cy + c[1], c[2], P.leaf[1]));
      cl.forEach(c => disc(x + c[0] - 1, cy + c[1] - 1, Math.max(1, c[2] - 3), P.leaf[2]));
      disc(x + sw - r * 0.35, cy - r * 0.4, Math.max(1, Math.round(r * 0.28)), P.leaf[3]);
    } else if (t.k === 'pine') {
      const L = far ? 3 : 4, wmax = far ? 5 : 8, th = far ? 3 : 4, hh = far ? 5 : 7, step = far ? 4 : 5;
      px(x - 1, y - th, 2, th, P.trunk[0]);
      for (let i = 0; i < L; i++) {
        const y0 = y - th - i * step, wi = wmax - i * (wmax / L) * 0.7;
        for (let j = 0; j < hh; j++) {
          const half = Math.max(0, Math.round(wi * (1 - j / hh))), yy = y0 - j, sh = Math.round(sw * 0.5 * ((i * step + j) / (L * step)) * 2);
          px(x - half + sh, yy, 2 * half + 1, 1, P.pine[0]);
          if (half > 1) { px(x - half + 1 + sh, yy, 2 * half - 1, 1, P.pine[1]); px(x - half + 1 + sh, yy, Math.max(1, half - 1), 1, P.pine[2]); }
        }
      }
    } else { // palm
      const th = far ? 12 : 18, lean = i => Math.round(i * i / (th * 2.6));
      for (let i = 0; i < th; i++) px(x + lean(i) + Math.round(sw * i / th), y - i, 2, 1, i % 3 ? P.trunk[0] : P.trunk[1]);
      const tx = x + lean(th - 1) + sw, ty = y - th, L = far ? 6 : 9;
      [[-1, 0.1], [-0.85, -0.45], [-0.4, -0.85], [0.4, -0.85], [0.85, -0.45], [1, 0.1], [-0.7, 0.4], [0.7, 0.4]].forEach(d => {
        for (let s = 1; s <= L; s++) {
          const fx = tx + d[0] * s, fy = ty + d[1] * s + s * s * 0.05, c = s > L - 2 ? P.leaf[2] : P.leaf[1];
          px(fx, fy, 2, 1, c); px(fx, fy + 1, 1, 1, P.leaf[0]);
        }
      });
      px(tx, ty + 1, 2, 2, NIGHT ? '#2e2340' : '#5a3a1f');
    }
  }
  function bush(b) {
    const P = PALS[(NIGHT ? 1 : 0) + '0'], x = Math.round(b.x), y = RT + 3, r = b.r;
    disc(x, y - 2, r + 1, P.leaf[0]); disc(x - r, y - 1, r, P.leaf[0]); disc(x + r, y - 1, r, P.leaf[0]);
    disc(x, y - 2, r, P.leaf[1]); disc(x - r, y - 1, r - 1, P.leaf[1]); disc(x + r, y - 1, r - 1, P.leaf[1]);
    disc(x - 1, y - 3, 1, P.leaf[2]);
    for (let i = 0; i < b.n; i++) px(x - r + i * 2, y - 3 - (i % 2), 1, 1, NIGHT ? mixHex(b.fl, '#0a0a2a', 0.5) : b.fl);
  }

  /* ── STREET LAMP ── */
  function lamp(l) {
    const x = Math.round(l.x), y = RT + 3, bx = x + 9, by = y - 21;
    px(x - 2, y - 2, 6, 2, C('#2c2c36')); px(x - 1, y - 3, 4, 1, C('#3a3a46'));
    px(x, y - 24, 2, 22, C('#3c3c48')); px(x, y - 24, 1, 22, C('#5a5a6c'));
    px(x, y - 25, 10, 2, C('#3c3c48')); px(x + 6, y - 24, 7, 3, C('#4a4a58')); px(x + 7, y - 25, 5, 1, C('#4a4a58'));
    px(bx - 2, by + 1, 5, 1, NIGHT ? '#fff1b0' : '#9a9aa6');
    if (NIGHT) {
      const k = 0.85 + 0.15 * Math.sin(l.f * 6 + T * 7);
      for (let i = 0; i < 6; i++) px(bx - 3 - i * 2, by + 2 + i * 3, 7 + i * 4, 3, 'rgba(255,224,140,' + ((0.17 - i * 0.02) * k).toFixed(3) + ')');
      px(bx - 10, RT + 5, 21, 1, 'rgba(255,224,140,.13)'); px(bx - 8, RT + 6, 17, 1, 'rgba(255,224,140,.1)'); px(bx - 5, RT + 7, 11, 1, 'rgba(255,224,140,.08)');
      for (let m = 0; m < 2; m++) { const a = T * 3.1 + m * 3 + l.f; px(bx + Math.cos(a) * 5, by + 3 + Math.sin(a * 1.3) * 4, 1, 1, '#fff3c0'); }
    }
  }

  /* ── VEHICLES ── */
  const WIN = () => NIGHT ? '#6f9bc4' : '#bfe3ff', HEAD = () => NIGHT ? '#fffbe0' : '#fff6c8';
  function wheel(cx, cy, ph) {
    [3, 5, 7, 7, 7, 5, 3].forEach((w, i) => px(cx - (w >> 1), cy - 3 + i, w, 1, '#15151a'));
    px(cx - 1, cy - 1, 3, 3, '#9a9aa6');
    const o = [[0, -1], [1, 0], [0, 1], [-1, 0]][Math.floor(ph) & 3]; px(cx + o[0], cy + o[1], 1, 1, '#3a3a44');
  }
  function beam(x, y, len) { if (!NIGHT) return; for (let i = 0; i < len; i++) px(x + i * 3, y - Math.floor(i / 2), 3, 2 + i, 'rgba(255,240,170,' + Math.max(0.04, 0.22 - i * 0.022).toFixed(3) + ')'); }
  function car(x, y, col, ph, main) {
    x = Math.round(x); y = Math.round(y);
    const b = C(col[0]), d = C(col[1]), l = C(col[2]);
    px(x - 16, y + 1, 33, 1, 'rgba(0,0,0,.28)');
    px(x - 15, y - 10, 31, 7, b); px(x - 14, y - 11, 29, 1, b); px(x - 14, y - 10, 27, 1, l); px(x - 15, y - 6, 31, 2, d);
    px(x - 10, y - 16, 19, 5, b); px(x - 9, y - 17, 17, 1, b);
    px(x - 9, y - 16, 8, 4, WIN()); px(x, y - 16, 8, 4, WIN()); px(x - 1, y - 16, 1, 4, d);
    if (main) { px(x + 3, y - 15, 2, 2, C('#f1c27d')); px(x - 6, y - 15, 2, 2, C('#7a4a2a')); }
    px(x - 17, y - 7, 1, 3, C('#c8c8d0')); px(x + 16, y - 7, 1, 3, C('#c8c8d0'));
    px(x + 15, y - 10, 2, 2, HEAD()); px(x - 16, y - 10, 1, 2, NIGHT ? '#ff3b4a' : '#e0283a');
    wheel(x - 10, y - 3, ph); wheel(x + 10, y - 3, ph);
    beam(x + 17, y - 9, main ? 8 : 5);
    if (NIGHT) px(x - 18, y - 10, 2, 2, 'rgba(255,60,70,.3)');
  }
  function bus(v) { // largest vehicle: ~62 x 26 units
    const x = Math.round(v.x), y = Math.round(v.y), b = C(v.col[0]), d = C(v.col[1]), l = C(v.col[2]);
    px(x - 31, y + 1, 63, 1, 'rgba(0,0,0,.28)');
    px(x - 30, y - 23, 60, 19, b); px(x - 29, y - 24, 58, 1, b); px(x - 30, y - 23, 60, 1, l);
    px(x - 10, y - 26, 14, 2, C('#cfd2da')); // roof A/C unit
    for (let i = 0; i < 8; i++) px(x - 28 + i * 6, y - 21, 4, 6, WIN());
    px(x + 19, y - 21, 4, 16, WIN()); px(x + 25, y - 21, 4, 8, WIN());
    px(x - 30, y - 13, 60, 2, C('#f3f0e6')); px(x - 30, y - 9, 60, 1, d);
    px(x + 30, y - 9, 2, 2, HEAD()); px(x - 31, y - 9, 1, 2, NIGHT ? '#ff3b4a' : '#e0283a');
    wheel(x - 19, y - 3, v.ph); wheel(x + 19, y - 3, v.ph); beam(x + 32, y - 8, 6);
  }
  function jeep(v) { // ~46 x 21 units: longer and taller than a car
    const x = Math.round(v.x), y = Math.round(v.y), b = C(v.col[0]), d = C(v.col[1]), l = C(v.col[2]), acc = C(v.acc);
    px(x - 23, y + 1, 47, 1, 'rgba(0,0,0,.28)');
    px(x - 22, y - 15, 32, 11, b); px(x + 10, y - 11, 12, 7, b);
    px(x - 21, y - 18, 30, 3, C('#d9dbe3')); px(x - 19, y - 20, 24, 1, C('#555560')); px(x - 14, y - 22, 8, 2, C('#a8863f'));
    for (let i = 0; i < 5; i++) px(x - 20 + i * 5, y - 14, 4, 4, WIN());
    px(x + 6, y - 14, 4, 4, WIN());
    px(x - 22, y - 9, 44, 1, acc); px(x - 22, y - 8, 44, 1, l); px(x - 22, y - 7, 44, 1, d);
    px(x + 21, y - 10, 1, 4, C('#ddd')); px(x + 21, y - 8, 2, 2, HEAD()); px(x + 14, y - 12, 2, 1, C('#ddd'));
    px(x - 23, y - 9, 1, 2, NIGHT ? '#ff3b4a' : '#e0283a'); px(x - 23, y - 5, 2, 1, C('#666'));
    wheel(x - 14, y - 3, v.ph); wheel(x + 13, y - 3, v.ph); beam(x + 23, y - 7, 5);
  }
  function wheelS(cx, cy, ph) { // small motorcycle wheel
    [3, 5, 5, 5, 3].forEach((w, i) => px(cx - (w >> 1), cy - 2 + i, w, 1, '#15151a'));
    px(cx, cy, 1, 1, '#9a9aa6'); const o = [[0, -1], [1, 0], [0, 1], [-1, 0]][Math.floor(ph) & 3]; px(cx + o[0], cy + o[1], 1, 1, '#4a4a54');
  }
  function moto(v) {
    const x = Math.round(v.x), y = Math.round(v.y), b = C(v.col[0]), l = C(v.col[2]);
    px(x - 6, y + 1, 13, 1, 'rgba(0,0,0,.28)');
    wheelS(x - 4, y - 2, v.ph); wheelS(x + 4, y - 2, v.ph);
    px(x - 5, y - 5, 11, 1, b); px(x - 1, y - 6, 4, 1, l); px(x - 4, y - 6, 3, 1, C('#222')); px(x + 4, y - 7, 1, 3, C('#888'));
    px(x - 2, y - 8, 2, 2, C('#2d3a55')); px(x - 2, y - 11, 3, 3, C(v.shirt)); px(x + 1, y - 9, 2, 1, C(v.shirt));
    px(x - 2, y - 14, 4, 3, b); px(x + 1, y - 13, 1, 1, WIN());
    px(x + 6, y - 6, 1, 2, HEAD()); beam(x + 7, y - 5, 3);
  }
  const veh = []; let spawnT = 1.5, carPh = 0, puffT = 0;
  const LEN = { car: 36, moto: 16, jeep: 48, bus: 64 };
  function spawnVeh() {
    const r = Math.random(), type = r < 0.4 ? 'car' : r < 0.58 ? 'moto' : r < 0.78 ? 'jeep' : 'bus';
    const sp = { car: [40, 58], moto: [56, 78], jeep: [34, 46], bus: [30, 40] }[type];
    const cv0 = rnd(sp[0], sp[1]);
    const home = (ALLOW_OVERTAKE && Math.random() < MAIN_LANE_CHANCE) ? 0 : 1; // 0 = main car's lane (near), 1 = free lane (far)
    return { type, x: -30, v: cv0, ph: rnd(0, 4), col: pick(CARS), acc: pick(['#ffd24a', '#e6483f', '#3b6fd4', '#ffffff']), shirt: pick(['#e6483f', '#4fa83f', '#e8b83a', '#3b6fd4']), len: LEN[type],
      cv: cv0, home, lane: home, ly: home, cool: 0, y: home ? RT + 10 : RT + 17 };
  }

  /* ── TRAFFIC AI ──
     The main car sits in lane 0 (near). Traffic spawns in BOTH lanes:
       • free-lane vehicles (lane 1, far) never change lane — a faster one that catches a slower one just brakes
         and follows it, so it never overlaps;
       • main-lane vehicles (lane 0, near) must get past the main car, so they signal, swing into the free lane
         only when it is clear (gap checked against closing speed), pass, then return. If the free lane is busy
         they slow down and wait behind the main car — they never touch it or any other vehicle.
     Tunables: MAIN_LANE_CHANCE (share of traffic spawning in the main lane), ALLOW_OVERTAKE (false = everyone
     stays in the free lane and main-lane spawning is switched off). */
  const MAIN_LANE_CHANCE = 0.4;
  const ALLOW_OVERTAKE = true;
  const LANE_T = 0.6;          // seconds to change lane
  const RETURN_HOME = true;    // true = go back to the home lane after overtaking; false = stay in the far lane
  const ACCEL = 30, BRAKE = 90;
  const NEAR_Y = () => RT + 17, FAR_Y = () => RT + 10;
  const ease = t => t * t * (3 - 2 * t);
  const mainCar = { x: 0, len: LEN.car, v: 0, ly: 0, lane: 0 };
  const occ = (o, lane) => o.lane === lane || (lane === 0 ? o.ly < 0.75 : o.ly > 0.25);
  function blockerAhead(v, lane) { // nearest vehicle in front of v that occupies `lane`
    let a = (lane === 0 && mainCar.x > v.x) ? mainCar : null;
    veh.forEach(o => { if (o !== v && o.x > v.x && occ(o, lane) && (!a || o.x < a.x)) a = o; });
    return a;
  }
  function clearOf(v, o) { // is there enough room between v and o to share a lane (accounting for closing speed)?
    const behind = o.x < v.x;
    const gap = behind ? (v.x - v.len / 2) - (o.x + o.len / 2) : (o.x - o.len / 2) - (v.x + v.len / 2);
    const rel = behind ? Math.max(0, o.v - v.v) : Math.max(0, v.v - o.v);
    return gap > 5 + rel * LANE_T;
  }
  function laneFree(v, lane) {
    if (lane === 0 && !clearOf(v, mainCar)) return false;
    for (let i = 0; i < veh.length; i++) { const o = veh[i]; if (o !== v && occ(o, lane) && !clearOf(v, o)) return false; }
    return true;
  }
  function think(v) {
    if (!ALLOW_OVERTAKE || v.home === 1 || v.cool > 0) return;
    const b = blockerAhead(v, 0);
    if (v.lane === 0) {
      if (!b || v.cv - b.v <= 2) return;
      const gap = (b.x - b.len / 2) - (v.x + v.len / 2), rel = Math.max(v.v - b.v, 10);
      if (gap < rel * LANE_T * 0.9 + 12 && laneFree(v, 1)) { v.lane = 1; v.cool = 0.8; }
    } else if (RETURN_HOME && laneFree(v, 0)) {
      const gap = b ? (b.x - b.len / 2) - (v.x + v.len / 2) : 1e9, rel = b ? v.v - b.v : 0;
      if (!b || gap > Math.max(rel, 0) * LANE_T * 1.2 + 20) { v.lane = 0; v.cool = 0.8; }
    }
  }
  function drive(v, dt) {
    const step = dt / LANE_T; v.ly += Math.max(-step, Math.min(step, v.lane - v.ly));
    let target = v.cv;
    const b = blockerAhead(v, v.lane); // only care about the lane we're in / moving into
    if (b) {
      const gap = (b.x - b.len / 2) - (v.x + v.len / 2), rel = Math.max(0, v.v - b.v);
      if (gap < 8 + rel * rel / (2 * BRAKE)) target = Math.min(target, b.v);
      if (gap < 3) { v.x = b.x - (b.len + v.len) / 2 - 3; v.v = Math.min(v.v, b.v); }
    }
    v.v += Math.max(-BRAKE * dt, Math.min(ACCEL * dt, target - v.v));
    v.x += v.v * dt; v.ph += dt * 10;
  }
  function drawVeh(v) {
    if (v.type === 'bus') bus(v); else if (v.type === 'jeep') jeep(v); else if (v.type === 'moto') moto(v); else car(v.x, v.y, v.col, v.ph, false);
    if (v.ly > 0.03 && v.ly < 0.97 && (Math.floor(T * 5) & 1)) { // indicator blinks while changing lane
      const x = Math.round(v.x), y = Math.round(v.y), h = v.len >> 1;
      px(x + h - 3, y - 8, 2, 2, '#ffa21a'); px(x - h + 1, y - 8, 2, 2, '#ffa21a');
    }
  }

  /* ── FX particles (exhaust, transform sparkles) ── */
  const fx = [];
  function burst(x, y, cols, n) {
    for (let i = 0; i < n; i++) { const a = rnd(0, 6.28), s = rnd(10, 30); fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, life: 0.5, max: 0.5, c: pick(cols), s: Math.random() < 0.4 ? 2 : 1 }); }
  }

  /* ── FLYERS: birds by day, bats by night — same flock, they transform when the theme flips ── */
  const BIRD = [
    ['.W..W...', '.WWWW...', '.BBBBBE.', 'BBBBBBBK', '..bbbb..'],
    ['........', '.BBBBBE.', 'BBBBBBBK', '.WWWWbb.', 'WW..WW..']
  ];
  const BAT = [
    ['D.........D', 'DD.P...P.DD', 'DDDPEBEPDDD', '.DDDBBBDDD.', '..DDDDDDD..'],
    ['..P.....P..', '.DDPEBEPDD.', 'DDDDBBBDDDD', '.D.DDDDD.D.', '...........' ],
    ['..P.....P..', '.DDPEBEPDD.', '.DDDBBBDDD.', 'D.DDDDDDD.D', 'D.........D']
  ];
  const BIRD_COLS = [['#3b6fd4', '#274a96', '#9bbcf0'], ['#d4573b', '#8e3220', '#f0a08c'], ['#e8b83a', '#a8801f', '#f7dc84'], ['#6b5a4a', '#463a2e', '#b8a58f'], ['#2d2d2d', '#4a4a4a', '#8a8a8a']];
  const flock = [];
  function newFlyer(init) {
    const left = Math.random() < 0.5;
    return { x: init ? rnd(0, W) : (left ? -14 : W + 14), by: rnd(RT * 0.06, RT * 0.5), vx: (left ? 1 : -1) * rnd(16, 32), ph: rnd(0, 4), t: rnd(0, 9), amp: rnd(2, 5),
      bat: NIGHT, col: pick(BIRD_COLS), pend: false, delay: 0, morph: 0, target: NIGHT, flip: 0 };
  }
  function updateFlyer(f, dt) {
    if (f.bat !== NIGHT && f.morph <= 0 && !f.pend) { f.pend = true; f.delay = rnd(0, 1.2); f.target = NIGHT; }
    if (f.pend) { f.delay -= dt; if (f.delay <= 0) { f.pend = false; f.morph = 0.8; burst(f.x, f.by, f.target ? ['#b388ff', '#7a4ac8', '#ff3355'] : ['#ffd24a', '#fff3b0', '#ffffff'], 10); } }
    if (f.morph > 0) { const before = f.morph; f.morph -= dt; if (before > 0.4 && f.morph <= 0.4) { f.bat = f.target; burst(f.x, f.by, f.target ? ['#b388ff', '#ff3355', '#2a1a45'] : ['#ffd24a', '#ffffff', '#9bbcf0'], 12); } }
    f.t += dt; f.ph += dt * (f.bat ? 9 : 7); f.x += f.vx * dt * (f.bat ? 1.15 : 1);
    f.y = f.by + Math.sin(f.t * (f.bat ? 2.4 : 1.5)) * f.amp * (f.bat ? 1.6 : 1);
    if (f.x < -20 || f.x > W + 20) { const n = newFlyer(false); n.bat = f.bat; n.target = f.target; n.col = f.col; Object.assign(f, n); }
  }
  function drawFlyer(f) {
    if (f.morph > 0 && Math.floor(f.morph * 14) % 2) { px(f.x - 1, f.y - 1, 3, 3, '#ffffff'); return; } // transform flash
    const flip = f.vx < 0;
    if (f.bat) spr(BAT[[0, 1, 2, 1][Math.floor(f.ph) & 3]], { D: '#3a2566', P: '#4f3385', B: '#1d1236', E: '#ff3355' }, f.x - 5, f.y - 2, flip);
    else spr(BIRD[Math.floor(f.ph) & 1], { B: f.col[0], W: f.col[1], b: f.col[2], K: '#e0a020', E: '#ffffff' }, f.x - 4, f.y - 2, flip);
  }

  /* ── OWL (night) & BUTTERFLIES (day) ── */
  const OWL = [['.T.....T.', '.TTBBBTT.', 'WBYBBBYBW', 'WWBBBBBWW', '.WWBBBWW.', '...BBB...', '...K.K...'], ['.T.....T.', '.TTBBBTT.', '.BYBBBYB.', 'WBBBBBBBW', 'WW.BBB.WW', 'W..BBB..W', '...K.K...']];
  let owl = null, owlT = rnd(8, 16);
  const BFLY = [['WW.WW', 'WWBWW', '.WBW.'], ['..B..', '.WBW.', '..B..']], BF_COLS = ['#ff6fa5', '#ffd24a', '#6fc8ff', '#b388ff'];
  let flies = [];

  /* ── BACKDROP: mountains, hills, nipa huts, houses, shops, church, mid-rise, skyline ── */
  const MC = { far: [['#4f9a6a', '#6db583', '#3a7a53'], ['#14304a', '#1d4260', '#0e2236']], hill: [['#4a9a55', '#68b570', '#377a41'], ['#102a3a', '#183c4e', '#0b1d29']] };
  function mount(m, cols) {
    const x = Math.round(m.x), hw = m.w / 2;
    for (let j = 0; j < m.h; j++) {
      const f = j / m.h; let half;
      if (m.k === 'hill') half = Math.round(hw * Math.sqrt(1 - f * f));
      else half = Math.round(hw * (1 - f)) + (hs(m.s + j) < 0.35 ? 1 : 0) - (hs(m.s * 3 + j) < 0.2 ? 1 : 0);
      if (half < 0) continue; const yy = RT - 1 - j;
      px(x - half, yy, 2 * half + 1, 1, cols[0]); px(x - half, yy, half, 1, cols[1]); px(x + 1, yy, half, 1, cols[2]);
      if (hs(m.s + j * 7) < 0.4) px(x - Math.floor(half * hs(m.s + j)), yy, 2, 1, cols[2]); // forest speckle
    }
  }
  function win(x, y, w, h, lit) { px(x, y, w, h, NIGHT ? (lit ? '#ffd86b' : '#1a2142') : bgc('#bfe3ff')); }
  function building(b) {
    const x = Math.round(b.x), y0 = RT, k = b.k, w = b.w, h = b.h, r = hs(b.s), lit = hs(b.s + 5) < 0.6, B = bgc;
    if (k === 'nipa') {
      const wood = B('#6b4a2a'), bam = B('#c9a45c'), bam2 = B('#a8863f');
      px(x - 5, y0 - 4, 1, 4, wood); px(x - 1, y0 - 4, 1, 4, wood); px(x + 4, y0 - 4, 1, 4, wood); px(x - 6, y0 - 5, 13, 1, wood);
      px(x - 5, y0 - 10, 11, 5, bam); for (let i = 0; i < 5; i++) px(x - 4 + i * 2, y0 - 10, 1, 5, bam2);
      px(x - 1, y0 - 9, 3, 4, NIGHT && lit ? '#ffd86b' : B('#3b2a1a'));
      for (let j = 0; j < 7; j++) px(x - Math.round(8 * (1 - j / 7)), y0 - 11 - j, 2 * Math.round(8 * (1 - j / 7)) + 1, 1, j % 2 ? B('#b99a50') : B('#8a6d2f'));
    } else if (k === 'house') {
      const wall = B(['#f2e3c0', '#e8b7a0', '#a8d0e0', '#f0d878'][Math.floor(r * 4)]), roof = B(['#c0432f', '#7a4a8a', '#3b6fd4', '#2f8a5a'][Math.floor(hs(b.s + 1) * 4)]);
      px(x - (w >> 1), y0 - h, w, h, wall);
      for (let j = 0; j < 6; j++) { const half = Math.round((w / 2 + 2) * (1 - j / 6)); px(x - half, y0 - h - 1 - j, 2 * half + 1, 1, roof); }
      px(x - 1, y0 - 5, 3, 5, B('#6b4a2a')); win(x - (w >> 1) + 2, y0 - h + 3, 3, 3, lit); win(x + (w >> 1) - 5, y0 - h + 3, 3, 3, hs(b.s + 9) < 0.5);
    } else if (k === 'shop') {
      const wall = B(['#e8c8a0', '#d0e0c8', '#f0b8b0', '#c8d0f0'][Math.floor(r * 4)]), hw = w >> 1;
      px(x - hw, y0 - h, w, h, wall); px(x - hw - 1, y0 - h - 1, w + 2, 2, B('#8a7a6a'));
      for (let i = 0; i < 2; i++) win(x - hw + 2 + i * 7, y0 - h + 3, 4, 4, hs(b.s + i) < 0.55);
      for (let i = 0; i < w; i++) px(x - hw + i, y0 - 8, 1, 2, (i >> 1) % 2 ? B('#e6483f') : B('#f4f0e6'));
      px(x - 1, y0 - 5, 3, 5, B('#4a3a2a')); win(x - hw + 2, y0 - 5, hw - 3, 3, lit);
    } else if (k === 'church') {
      px(x - 9, y0 - 12, 18, 12, B('#efe6d6'));
      for (let j = 0; j < 5; j++) { const half = Math.round(10 * (1 - j / 5)); px(x - half, y0 - 13 - j, 2 * half + 1, 1, B('#9a5a3a')); }
      px(x - 3, y0 - 28, 7, 28, B('#f3ead8')); px(x - 1, y0 - 24, 3, 5, B('#3a2a2a'));
      for (let j = 0; j < 5; j++) { const half = Math.round(4 * (1 - j / 5)); px(x - half, y0 - 29 - j, 2 * half + 1, 1, B('#9a5a3a')); }
      px(x, y0 - 38, 1, 4, B('#d9d2c0')); px(x - 1, y0 - 37, 3, 1, B('#d9d2c0'));
      px(x - 1, y0 - 6, 3, 6, B('#5a3a2a')); win(x - 7, y0 - 9, 2, 4, lit); win(x + 6, y0 - 9, 2, 4, lit);
    } else {
      const hw = w >> 1; px(x - hw, y0 - h, w, h, B(['#8a9bb5', '#9aa6bd', '#7f8fa8', '#a8a0b8'][Math.floor(r * 4)]));
      px(x + hw - 3, y0 - h, 3, h, B('#5d6b86')); px(x - hw, y0 - h, w, 1, B('#b8c6dc'));
      px(x, y0 - h - 5, 1, 5, B('#555560')); if (r > 0.6) px(x - (w >> 2), y0 - h - 2, w >> 1, 2, B('#6d7f9c'));
      for (let jj = 0, cy = y0 - h + 3; cy < y0 - 4; cy += 4, jj++) for (let ii = 0, cx = x - hw + 2; cx < x + hw - 4; cx += 3, ii++)
        px(cx, cy, 2, 2, NIGHT ? (hs(b.s + ii * 7 + jj * 13) < 0.45 ? '#ffd86b' : '#1c2547') : B('#cfe6f5'));
    }
  }

  /* ── ROAD SIGNS (3x5 pixel font) ── */
  const GLY = { A: '.#.|#.#|###|#.#|#.#', B: '##.|#.#|##.|#.#|##.', C: '.##|#..|#..|#..|.##', D: '##.|#.#|#.#|#.#|##.', O: '###|#.#|#.#|#.#|###', E: '###|#..|##.|#..|###', G: '.##|#..|#.#|#.#|.##', I: '###|.#.|.#.|.#.|###', L: '#..|#..|#..|#..|###', M: '#.#|###|###|#.#|#.#',
    N: '##.|#.#|#.#|#.#|#.#', R: '##.|#.#|##.|#.#|#.#', S: '.##|#..|.#.|..#|##.', T: '###|.#.|.#.|.#.|.#.', U: '#.#|#.#|#.#|#.#|###', Y: '#.#|#.#|.#.|.#.|.#.' };
  const GP = {}; Object.keys(GLY).forEach(k => GP[k] = GLY[k].split('|')); GP['\u00D1'] = GP.N;
  function sign(s) {
    const x = Math.round(s.x), y = RT + 3, L = s.name, tw = Math.max.apply(null, L.map(t => t.length)) * 4 - 1, w = tw + 4;
    const acc = L.some(t => t.indexOf('\u00D1') >= 0) ? 3 : 0, h = L.length * 6 + 3 + acc, bx = x, by = y - 12 - h;
    px(bx + (w >> 1), y - 12, 2, 12, C('#6b6b78')); px(bx + (w >> 1) - 2, y - 1, 6, 1, C('#3a3a46'));
    px(bx, by, w, h, C('#f4f4f4')); px(bx + 1, by + 1, w - 2, h - 2, C('#1f7a4a'));
    const ink = NIGHT ? '#fffbe0' : '#ffffff';
    L.forEach((t, li) => {
      const ox = bx + 2 + ((tw - (t.length * 4 - 1)) >> 1), oy = by + 2 + acc + li * 6;
      for (let ci = 0; ci < t.length; ci++) {
        const g = GP[t[ci]]; if (!g) continue;
        for (let j = 0; j < 5; j++) for (let i = 0; i < 3; i++) if (g[j][i] === '#') px(ox + ci * 4 + i, oy + j, 1, 1, ink);
        if (t[ci] === '\u00D1') { px(ox + ci * 4 + 1, oy - 3, 2, 1, ink); px(ox + ci * 4, oy - 2, 2, 1, ink); } // tilde
      }
    });
  }

  /* ── SETUP ── */
  function seed() {
    churchDone = false;
    mFar.reset(); mHill.reset(); bgb.reset(); farTrees.reset(); nearTrees.reset(); lamps.reset(); bushes.reset();
    if (!signs.length) signs.push({ x: W * 0.7, name: REG().name });
    flies = []; for (let i = 0; i < 5; i++) flies.push({ x: rnd(0, W), by: RT - rnd(6, 28), vx: pick([-1, 1]) * rnd(4, 9), ph: rnd(0, 6), c: pick(BF_COLS) });
    if (!flock.length) for (let i = 0; i < 7; i++) flock.push(newFlyer(true));
    flock.forEach(f => { f.by = Math.min(f.by, RT * 0.5); });
  }
  function resize() {
    W = Math.ceil(innerWidth / S); H = Math.ceil(innerHeight / S);
    cv.width = W; cv.height = H; cv.style.width = W * S + 'px'; cv.style.height = H * S + 'px'; cv.style.top = 'auto';
    ctx.imageSmoothingEnabled = false; RT = H - ROAD; seed();
  }

  /* ── MAIN LOOP ── */
  let last = performance.now();
  function frame(now) {
    const dt = Math.min(0.05, (now - last) / 1000); last = now; T += dt; NIGHT = isNight();
    ctx.clearRect(0, 0, W, H);
    regT -= dt;
    if (regT <= 0) { regIdx = (regIdx + 1) % REGIONS.length; regT = 50; churchDone = false; pendSign = { t: Math.max(0, (W / 2 + 60) / 8 - (W / 2 + 10) / ROAD_SPEED), name: REG().name }; }
    if (pendSign) { pendSign.t -= dt; if (pendSign.t <= 0) { signs.push({ x: W + 10, name: pendSign.name }); pendSign = null; } }
    signs.forEach(g => g.x -= ROAD_SPEED * dt); while (signs.length && signs[0].x < -40) signs.shift();
    mFar.update(dt); mHill.update(dt); bgb.update(dt); farTrees.update(dt); nearTrees.update(dt); lamps.update(dt); bushes.update(dt);
    const ni = NIGHT ? 1 : 0;
    mFar.items.forEach(m => mount(m, MC.far[ni].map(bgc))); mHill.items.forEach(m => mount(m, MC.hill[ni].map(bgc))); bgb.items.forEach(building);
    farTrees.items.forEach(tree); nearTrees.items.forEach(tree); lamps.items.forEach(l => { l.f += dt * 0.2; lamp(l); }); bushes.items.forEach(bush); signs.forEach(sign);

    spawnT -= dt;
    if (spawnT <= 0 && veh.length < 3 && !veh.some(o => o.x < 70)) { veh.push(spawnVeh()); spawnT = rnd(2.5, 6); }
    const cx = Math.round(W * 0.5), cy = RT + 17 + (Math.sin(T * 15) > 0.75 ? -1 : 0);
    mainCar.x = cx;
    veh.forEach(v => { v.cool -= dt; think(v); drive(v, dt); });
    for (let i = veh.length - 1; i >= 0; i--) if (veh[i].x > W + 50) veh.splice(i, 1);
    veh.forEach(v => { v.y = NEAR_Y() + (FAR_Y() - NEAR_Y()) * ease(v.ly); });

    carPh += dt * 14; puffT -= dt;
    if (puffT <= 0) { puffT = 0.13; fx.push({ x: cx - 15, y: cy - 4, vx: -rnd(8, 14), vy: -rnd(2, 6), life: 0.9, max: 0.9, c: NIGHT ? '#6a6a86' : '#e2e2ea', s: 2 }); }
    // draw far-lane vehicles first, then the near lane (main car last) so perspective overlap looks right
    const drawQ = veh.map(v => ({ y: v.y, f: () => drawVeh(v) }));
    drawQ.push({ y: NEAR_Y() + 0.5, f: () => car(cx, cy, MAIN_CAR, carPh, true) });
    drawQ.sort((p, q) => p.y - q.y); drawQ.forEach(d => d.f());

    if (!NIGHT) {
      flies.forEach(b => { b.ph += dt * 11; b.x += b.vx * dt; if (b.x < -10) b.x = W + 10; if (b.x > W + 10) b.x = -10; spr(BFLY[Math.floor(b.ph) & 1], { W: b.c, B: '#3a2a1a' }, b.x, b.by + Math.sin(T * 2 + b.ph * 0.1 + b.x * 0.05) * 5, false); });
      owl = null; owlT = rnd(8, 16);
    } else {
      owlT -= dt;
      if (!owl && owlT <= 0) { const l = Math.random() < 0.5; owl = { x: l ? -12 : W + 12, y: rnd(RT * 0.08, RT * 0.3), vx: (l ? 1 : -1) * rnd(8, 13), t: 0, ph: 0 }; }
      if (owl) { owl.t += dt; owl.ph += dt * 3.5; owl.x += owl.vx * dt; spr(OWL[Math.floor(owl.ph) & 1], { T: '#3a2a2a', B: '#241a1a', W: '#3a2b2b', Y: '#ffe066', K: '#cc8800' }, owl.x - 4, owl.y + Math.sin(owl.t * 1.5) * 3, owl.vx < 0); if (owl.x < -20 || owl.x > W + 20) { owl = null; owlT = rnd(14, 26); } }
    }
    flock.forEach(f => { updateFlyer(f, dt); drawFlyer(f); });

    for (let i = fx.length - 1; i >= 0; i--) {
      const p = fx[i]; p.life -= dt; if (p.life <= 0) { fx.splice(i, 1); continue; }
      p.x += p.vx * dt; p.y += p.vy * dt; ctx.globalAlpha = Math.max(0, p.life / p.max); px(p.x, p.y, p.s, p.s, p.c); ctx.globalAlpha = 1;
    }
    requestAnimationFrame(frame);
  }
  resize();
  window.addEventListener('resize', (typeof debounce === 'function' ? debounce(resize, 150) : resize));
  requestAnimationFrame(frame);
})();
