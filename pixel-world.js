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

  /* ── scrolling layers ── */
  function Layer(speed, gap, make) {
    return {
      items: [], nx: 0, speed,
      reset() { this.items.length = 0; let x = -30; while (x < W + 60) { this.items.push(make(x)); x += rnd(gap[0], gap[1]); } this.nx = x; },
      update(dt) {
        const d = this.speed * dt; this.items.forEach(i => i.x -= d); this.nx -= d;
        while (this.items.length && this.items[0].x < -40) this.items.shift();
        while (this.nx < W + 60) { this.items.push(make(this.nx)); this.nx += rnd(gap[0], gap[1]); }
      }
    };
  }
  const mkTree = far => x => ({ x, far, k: pick(['oak', 'oak', 'pine', 'palm']), ph: rnd(0, 6.28), sp: rnd(0.5, 1) });
  const farTrees = Layer(ROAD_SPEED * 0.5, [20, 46], mkTree(true));
  const nearTrees = Layer(ROAD_SPEED, [36, 84], mkTree(false));
  const lamps = Layer(ROAD_SPEED, [120, 190], x => ({ x, f: rnd(0, 6) }));
  const bushes = Layer(ROAD_SPEED, [26, 64], x => ({ x, r: pick([2, 3, 3]), fl: pick(['#ff7aa8', '#ffd24a', '#ffffff', '#b388ff']), n: Math.floor(rnd(1, 4)) }));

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
    px(x - 13, y + 1, 27, 1, 'rgba(0,0,0,.28)');
    px(x - 13, y - 9, 27, 6, b); px(x - 12, y - 10, 25, 1, b); px(x - 12, y - 9, 23, 1, l); px(x - 13, y - 5, 27, 2, d);
    px(x - 8, y - 14, 16, 4, b); px(x - 7, y - 15, 14, 1, b);
    px(x - 7, y - 14, 6, 3, WIN()); px(x, y - 14, 6, 3, WIN());
    if (main) { px(x + 2, y - 13, 2, 2, C('#f1c27d')); px(x - 5, y - 13, 2, 2, C('#7a4a2a')); }
    px(x - 14, y - 6, 1, 3, C('#c8c8d0')); px(x + 14, y - 6, 1, 3, C('#c8c8d0'));
    px(x + 13, y - 9, 2, 2, HEAD()); px(x - 14, y - 9, 1, 2, NIGHT ? '#ff3b4a' : '#e0283a');
    wheel(x - 8, y - 3, ph); wheel(x + 8, y - 3, ph);
    beam(x + 15, y - 8, main ? 8 : 5);
    if (NIGHT) px(x - 16, y - 9, 2, 2, 'rgba(255,60,70,.3)');
  }
  function bus(v) {
    const x = Math.round(v.x), y = RT + 10, b = C(v.col[0]), l = C(v.col[2]);
    px(x - 19, y + 1, 39, 1, 'rgba(0,0,0,.28)');
    px(x - 19, y - 15, 39, 12, b); px(x - 18, y - 16, 37, 1, b); px(x - 19, y - 9, 39, 2, C('#f3f0e6')); px(x - 19, y - 15, 39, 1, l);
    for (let i = 0; i < 6; i++) px(x - 17 + i * 6, y - 14, 4, 4, WIN());
    px(x + 14, y - 14, 4, 10, WIN());
    px(x + 19, y - 7, 2, 2, HEAD()); px(x - 20, y - 7, 1, 2, '#e0283a');
    wheel(x - 11, y - 3, v.ph); wheel(x + 11, y - 3, v.ph); beam(x + 21, y - 6, 5);
  }
  function jeep(v) {
    const x = Math.round(v.x), y = RT + 10, b = C(v.col[0]), d = C(v.col[1]), l = C(v.col[2]), acc = C(v.acc);
    px(x - 17, y + 1, 35, 1, 'rgba(0,0,0,.28)');
    px(x - 17, y - 11, 26, 8, b); px(x + 9, y - 8, 8, 5, b); px(x - 16, y - 13, 24, 2, C('#d9dbe3')); px(x - 14, y - 14, 18, 1, C('#555560'));
    for (let i = 0; i < 5; i++) px(x - 15 + i * 5, y - 10, 4, 3, WIN());
    px(x + 5, y - 10, 3, 3, WIN());
    px(x - 17, y - 6, 34, 1, acc); px(x - 17, y - 5, 34, 1, l); px(x - 17, y - 4, 34, 1, d);
    px(x + 16, y - 8, 1, 2, C('#ddd')); px(x + 16, y - 6, 2, 2, HEAD()); px(x - 18, y - 7, 1, 2, '#e0283a'); px(x - 18, y - 4, 2, 1, '#666');
    wheel(x - 10, y - 3, v.ph); wheel(x + 9, y - 3, v.ph); beam(x + 18, y - 5, 5);
  }
  function moto(v) {
    const x = Math.round(v.x), y = RT + 10, b = C(v.col[0]), l = C(v.col[2]);
    px(x - 8, y + 1, 17, 1, 'rgba(0,0,0,.28)');
    wheel(x - 6, y - 3, v.ph); wheel(x + 6, y - 3, v.ph);
    px(x - 6, y - 7, 13, 2, b); px(x - 1, y - 9, 5, 2, l); px(x - 5, y - 8, 5, 1, C('#222')); px(x + 6, y - 10, 1, 4, C('#888'));
    px(x - 2, y - 10, 3, 3, C('#2d3a55')); px(x - 2, y - 15, 4, 5, C(v.shirt)); px(x + 1, y - 13, 3, 1, C(v.shirt));
    px(x - 2, y - 19, 5, 4, b); px(x + 2, y - 18, 2, 1, WIN());
    px(x + 8, y - 8, 2, 2, HEAD()); beam(x + 10, y - 7, 4);
  }
  const veh = []; let spawnT = 1.5, carPh = 0, puffT = 0;
  const LEN = { car: 28, moto: 18, jeep: 36, bus: 40 };
  function spawnVeh() {
    const r = Math.random(), type = r < 0.4 ? 'car' : r < 0.58 ? 'moto' : r < 0.78 ? 'jeep' : 'bus';
    const sp = { car: [40, 58], moto: [56, 78], jeep: [34, 46], bus: [30, 40] }[type];
    return { type, x: -30, v: rnd(sp[0], sp[1]), ph: rnd(0, 4), col: pick(CARS), acc: pick(['#ffd24a', '#e6483f', '#3b6fd4', '#ffffff']), shirt: pick(['#e6483f', '#4fa83f', '#e8b83a', '#3b6fd4']), len: LEN[type] };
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

  /* ── SETUP ── */
  function seed() {
    farTrees.reset(); nearTrees.reset(); lamps.reset(); bushes.reset();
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
    farTrees.update(dt); nearTrees.update(dt); lamps.update(dt); bushes.update(dt);
    farTrees.items.forEach(tree); nearTrees.items.forEach(tree); lamps.items.forEach(l => { l.f += dt * 0.2; lamp(l); }); bushes.items.forEach(bush);

    spawnT -= dt;
    if (spawnT <= 0 && veh.length < 3 && !veh.some(o => o.x < 40)) { veh.push(spawnVeh()); spawnT = rnd(2.5, 6); }
    veh.forEach(v => { v.x += v.v * dt; v.ph += dt * 10; });
    veh.forEach(v => { let a = null; veh.forEach(o => { if (o !== v && o.x > v.x && (!a || o.x < a.x)) a = o; }); if (a) { const gap = (v.len + a.len) / 2 + 3; if (a.x - v.x < gap) { v.x = a.x - gap; v.v = Math.min(v.v, a.v); } } });
    for (let i = veh.length - 1; i >= 0; i--) if (veh[i].x > W + 50) veh.splice(i, 1);
    veh.forEach(v => { if (v.type === 'bus') bus(v); else if (v.type === 'jeep') jeep(v); else if (v.type === 'moto') moto(v); else car(v.x, RT + 10, v.col, v.ph, false); });

    carPh += dt * 14; puffT -= dt;
    const cx = Math.round(W * 0.5), cy = RT + 17 + (Math.sin(T * 15) > 0.75 ? -1 : 0);
    if (puffT <= 0) { puffT = 0.13; fx.push({ x: cx - 15, y: cy - 4, vx: -rnd(8, 14), vy: -rnd(2, 6), life: 0.9, max: 0.9, c: NIGHT ? '#6a6a86' : '#e2e2ea', s: 2 }); }
    car(cx, cy, MAIN_CAR, carPh, true);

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
