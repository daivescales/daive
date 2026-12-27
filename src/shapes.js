// Every shape on the page is a list of blocks: position, size, colour, rotation.
// One unit = one block. world.js fits each shape to its place on screen.
import { Quaternion, Euler, Color } from 'three';

export const RED = '#e30f1e', INK = '#0c0c0e', COAL = '#1b1b1f', IRON = '#3a3a40', ASH = '#8d8d94', FOG = '#c9c9cf', PAPER = '#f4f4f6';
const lin = new Map();
const rgb = c => { if (!lin.has(c)) { const k = new Color(c); lin.set(c, [k.r, k.g, k.b]); } return lin.get(c); };
const E = new Euler();

let seed = 7;
export const rnd = () => ((seed = (seed * 16807) % 2147483647) - 1) / 2147483646;
const pick = a => a[Math.floor(rnd() * a.length)];

class Shape {
  constructor(o = {}) { this.items = []; Object.assign(this, { rot: [0, 0, 0], spin: 0, sway: .12, flash: RED }, o); }
  add(x, y, z, w, h, d, c, o = {}) {
    const q = o.q || (o.r ? new Quaternion().setFromEuler(E.set(...o.r)) : new Quaternion());
    this.items.push({ x, y, z, w, h, d, c: rgb(c), q, g: o.g || 0, b: o.b || 0, k: o.k ?? null });
    return this;
  }
  // centre on the origin and remember the size
  done(size) {
    const lo = [1e9, 1e9, 1e9], hi = [-1e9, -1e9, -1e9];
    for (const i of this.items) [['x', 'w'], ['y', 'h'], ['z', 'd']].forEach(([p, s], a) => { lo[a] = Math.min(lo[a], i[p] - i[s] / 2); hi[a] = Math.max(hi[a], i[p] + i[s] / 2); });
    const c = lo.map((v, a) => (v + hi[a]) / 2);
    for (const i of this.items) { i.x -= c[0]; i.y -= c[1]; i.z -= c[2]; }
    this.size = size || [hi[0] - lo[0], hi[1] - lo[1]];
    return this;
  }
}

const GLYPH = {
  D: ['######.', '#######', '##...##', '##...##', '##...##', '##...##', '##...##', '#######', '######.'],
  A: ['.#####.', '#######', '##...##', '##...##', '#######', '#######', '##...##', '##...##', '##...##'],
  I: ['##', '##', '##', '##', '##', '##', '##', '##', '##'],
  V: ['##...##', '##...##', '##...##', '##...##', '##...##', '###.###', '.#####.', '..###..', '...#...'],
  E: ['#######', '#######', '##.....', '######.', '######.', '##.....', '##.....', '#######', '#######'],
};

// Letters are built from blocks of uneven depth, like stacked bricks
function letters(lines, colours) {
  const s = new Shape({ sway: .2, flash: PAPER });
  lines.forEach((line, row) => {
    let x = 0;
    for (const ch of line) {
      const g = GLYPH[ch];
      g.forEach((r, y) => [...r].forEach((c, i) => {
        if (c !== '#') return;
        const d = 1.1 + rnd() * 1.5;
        s.add(x + i, -y - row * 10.4, d / 2, .96, .96, d, pick(colours));
      }));
      x += g[0].length + 1;
    }
  });
  return s.done();
}
export const word = portrait => letters(portrait ? ['DAI', 'VE'] : ['DAIVE'], [INK, INK, INK, COAL]);

export function controller() {
  const s = new Shape({ rot: [-.42, -.42, .1], sway: .3 });
  const cap = (x, y, ax, ay, bx, by) => { const t = Math.max(0, Math.min(1, ((x - ax) * (bx - ax) + (y - ay) * (by - ay)) / ((bx - ax) ** 2 + (by - ay) ** 2))); return Math.hypot(x - ax - t * (bx - ax), y - ay - t * (by - ay)); };
  for (let gy = -13; gy <= 8; gy++) for (let gx = -15; gx <= 15; gx++) {
    const x = gx, y = gy, m = Math.abs(x);
    const body = Math.max(0, Math.hypot(Math.max(m - 7, 0), Math.max(Math.abs(y - 1) - 1.5, 0))) - 4.6;
    const grip = cap(m, y, 9, 1, 11.8, -9) - 3.5;
    const dist = Math.min(body, grip);
    if (dist > 0) continue;
    const puff = Math.min(1, -dist / 3.2), d = 1.2 + puff * 2.2;
    let c = rnd() < .14 ? FOG : PAPER, z = d / 2, dd = d, g = 0;
    const L = Math.hypot(x + 7, y - 2), R = Math.hypot(x - 3.5, y + 2);
    const B = Math.min(Math.hypot(x - 8, y - 4), Math.hypot(x - 8, y), Math.hypot(x - 6, y - 2), Math.hypot(x - 10, y - 2));
    const pad = (Math.abs(x + 3.5) < .6 && Math.abs(y + 2) < 1.6) || (Math.abs(y + 2) < .6 && Math.abs(x + 3.5) < 1.6);
    if (L < 2.1 || R < 2.1) { c = Math.min(L, R) < 1.2 ? COAL : INK; dd = d + (Math.min(L, R) < 1.2 ? 2.1 : 1.3); }
    else if (pad) { c = IRON; dd = d + .9; }
    else if (B < .6) { c = RED; dd = d + 1.1; g = .35; }
    else if (y === 3 && m === 1) { c = ASH; dd = d + .4; }
    z = dd / 2;
    s.add(x, y, z, .95, .95, dd, c, { g });
  }
  return s.done();
}

// A build fight: ramps spiralling up, planked walls outside them
export function tower() {
  const s = new Shape({ rot: [.38, .6, 0], spin: .1, sway: .15 });
  const P = 6, n = 6;
  const Y = new Quaternion(), X = new Quaternion(), up = { x: 0, y: 1, z: 0 }, right = { x: 1, y: 0, z: 0 };
  const at = (a, lx, lz) => [Math.cos(a) * lx + Math.sin(a) * lz, -Math.sin(a) * lx + Math.cos(a) * lz];
  for (let k = 0; k < n; k++) {
    const a = k * Math.PI / 2, y0 = k * P * .62, top = k === n - 1;
    Y.setFromAxisAngle(up, a);
    // ramp, six planks along the slope
    X.setFromAxisAngle(right, -.55);
    for (let i = 0; i < 6; i++) {
      const u = (i + .5) / 6, [x, z] = at(a, P / 2, P * (.5 - u) + 0);
      s.add(x, y0 + u * P * .62, z, P * .97, .3, 1.02, top ? RED : pick([PAPER, FOG, FOG, ASH]), { q: Y.clone().multiply(X), g: top ? .3 : 0 });
    }
    // outer wall
    for (let i = 0; i < 4; i++) {
      const [x, z] = at(a, P * 1.03, 0);
      s.add(x, y0 + i * .98 - .6, z, .3, .9, P * .97, pick([IRON, IRON, ASH, COAL]), { q: Y.clone() });
    }
    // landing
    for (let i = 0; i < 5; i++) {
      const [x, z] = at(a, P / 2, -P * .5 - (i + .5) * P / 5);
      s.add(x, y0 + P * .62, z, P * .97, .3, P / 5 * .92, top ? RED : pick([PAPER, FOG, ASH]), { q: Y.clone(), g: top ? .3 : 0 });
    }
  }
  // the kid at the top
  const a = (n - 1) * Math.PI / 2, [x, z] = at(a, P / 2, -P), y = n * P * .62 + .2;
  figure(s, x, y, z, 1.5, PAPER, PAPER);
  return s.done([15, 28]);
}

function figure(s, x, y, z, k, body, head, o = {}) {
  s.add(x - .27 * k, y + .45 * k, z, .42 * k, .9 * k, .42 * k, body, o);
  s.add(x + .27 * k, y + .45 * k, z, .42 * k, .9 * k, .42 * k, body, o);
  s.add(x, y + 1.45 * k, z, 1.05 * k, 1.1 * k, .5 * k, body, o);
  s.add(x, y + 2.4 * k, z, .72 * k, .72 * k, .72 * k, head, o);
}

export function play() {
  const s = new Shape({ rot: [-.12, .42, .03], sway: .3, flash: PAPER });
  const W = 13, H = 9;
  for (let gy = -H; gy < H; gy++) for (let gx = -W; gx < W; gx++) {
    const x = gx + .5, y = gy + .5;
    if (Math.hypot(Math.max(Math.abs(x) - (W - 4), 0), Math.max(Math.abs(y) - (H - 4), 0)) > 4) continue;
    const tri = x > -3.6 && x < 5.4 && Math.abs(y) < (5.4 - x) * .6;
    const d = tri ? 3.4 + rnd() * .4 : 1.5 + rnd() * .5;
    s.add(x, y, d / 2, .95, .95, d, tri ? PAPER : pick([INK, INK, COAL]));
  }
  return s.done();
}

export function box() {
  const s = new Shape({ rot: [.42, -.62, 0], spin: 0, sway: .35 });
  const n = 8, H = n / 2, o = (n - 1) / 2;
  const col = t => t ? RED : pick([PAPER, PAPER, FOG]);
  for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) {
    const u = a - o, v = b - o, tape = Math.abs(u) < 1;
    s.add(u, v, H, .95, .95, .4, col(tape), { g: tape ? .25 : 0 }).add(u, v, -H, .95, .95, .4, col(tape));
    s.add(H, v, u, .4, .95, .95, col(false)).add(-H, v, u, .4, .95, .95, col(false));
  }
  // four open flaps
  const flap = (r, sx, sz) => { for (let a = 0; a < 4; a++) for (let b = 0; b < 3; b++) {
    const u = (a - 1.5) * 2, out = (b + .5) * 1.25, up = -out * .35;
    s.add(sx ? sx * (H + out) : u, H + .1 + up, sz ? sz * (H + out) : u, sx ? 1.18 : 1.9, .3, sx ? 1.9 : 1.18, sz && Math.abs(u) < 2 ? RED : pick([PAPER, FOG]), { r });
  } };
  flap([.34, 0, 0], 0, 1); flap([-.34, 0, 0], 0, -1); flap([0, 0, -.34], 1, 0); flap([0, 0, .34], -1, 0);
  // what comes out: pages, lessons, a play card
  [[0, 7.6, 0, 4.6, 6, RED, .1], [-4.2, 10.2, 1, 3, 3.9, PAPER, .32], [4.4, 11, -1, 3.2, 4.1, IRON, -.3], [-1.2, 14.2, -1, 3.6, 2.3, FOG, .16], [3, 15.8, 1.4, 2, 2, RED, -.4]].forEach(([x, y, z, w, h, c, t], i) => {
    const b = i + 1, r = [-.15, .5, t], q = new Quaternion().setFromEuler(E.set(...r));
    s.add(x, y, z, w, h, .3, c, { r, b, g: c === RED ? .2 : 0 });
    const put = (lx, ly, lw, lh, lc) => { const v = new Quaternion(lx, ly, .24, 0).premultiply(q).multiply(q.clone().conjugate()); s.add(x + v.x, y + v.y, z + v.z, lw, lh, .16, lc, { r, b }); };
    const ink = c === PAPER || c === FOG ? INK : PAPER;
    if (i === 0) { put(0, 1.3, 3.4, 2, INK); put(-.5, -.5, 2.4, .42, PAPER); put(-.1, -1.2, 3.2, .26, PAPER); put(-.1, -1.7, 3.2, .26, PAPER); }
    else if (i < 4) { put(-w * .1, h * .22, w * .6, .34, ink); put(0, -.1, w * .76, .2, ASH); put(0, -.55, w * .76, .2, ASH); }
  });
  return s.done([17, 25]);
}

// An audience: rings of people around one creator
export function crowd() {
  const s = new Shape({ rot: [.62, 0, 0], spin: .07, sway: .1 });
  const col = [INK, INK, COAL, IRON, ASH, PAPER];
  for (let k = 0; k < 6; k++) {
    const r = 5.4 + k * 2.15, n = Math.floor(2 * Math.PI * r / 2.05);
    for (let i = 0; i < n; i++) {
      if (rnd() < .07) continue;
      const a = i / n * Math.PI * 2 + k * .4 + (rnd() - .5) * .08, R = r + (rnd() - .5) * .5, c = pick(col), h = 1.25 + rnd() * .4;
      const x = Math.sin(a) * R, z = Math.cos(a) * R, b = 10 + k + rnd(), rr = [0, a, 0];
      s.add(x, h / 2, z, .92, h, .62, c, { r: rr, b }).add(x, h + .42, z, .64, .64, .64, c, { r: rr, b });
    }
  }
  for (let i = 0; i < 3; i++) s.add(0, .3 + i * .6, 0, 6 - i * 1.3, .58, 6 - i * 1.3, [INK, COAL, INK][i]);
  figure(s, 0, 1.85, 0, 1.7, RED, RED, { g: .3 });
  s.add(1.5, 5, .5, .8, 1.4, .2, INK, { r: [0, 0, -.2] }).add(1.2, 4.1, .2, .5, 1.5, .5, RED, { r: [0, 0, -.7], g: .3 });
  return s.done([35, 25]);
}

// A product page you can read from across the room
export function page() {
  const s = new Shape({ rot: [-.1, -.46, .05], sway: .28 });
  const W = 30, H = 34;
  s.add(0, 0, -.5, W, H, .8, PAPER);
  s.add(0, H / 2 - 1.3, .2, W, 2.6, 1, INK);
  [RED, ASH, ASH].forEach((c, i) => s.add(-W / 2 + 1.6 + i * 1.5, H / 2 - 1.3, .85, .9, .9, .5, c));
  s.add(3, H / 2 - 1.3, .85, 15, 1.1, .4, IRON);
  // product picture: the D, in blocks
  const g = GLYPH.D;
  for (let y = 0; y < 13; y++) for (let x = 0; x < 11; x++) {
    const on = g[y - 2]?.[x - 2] === '#', d = on ? 2.4 : .7 + rnd() * .5;
    s.add(-W / 2 + 2.6 + x * 1.08, H / 2 - 5.2 - y * 1.08, d / 2, 1.03, 1.03, d, on ? PAPER : pick([RED, RED, '#c20b18']), { g: on ? 0 : .18 });
  }
  const X = 7.6, line = (y, w, h, c, d = .6) => s.add(X - 6 + w / 2, y, d / 2, w, h, d, c);
  line(12, 12, 1.7, INK, 1); line(9.7, 8.4, 1.7, INK, 1);
  for (let i = 0; i < 5; i++) s.add(X - 5.6 + i * 1.3, 7.4, .4, .9, .9, .8, RED, { r: [0, 0, .78], g: .2 });
  [[5.6, 12], [4.5, 11], [3.4, 12.2], [2.3, 7]].forEach(([y, w]) => line(y, w, .5, FOG));
  s.add(X, -1, 1.3, 12.4, 3, 2.4, RED, { g: .35, b: 40 }); s.add(X, -1, 2.7, 5.6, .6, .3, PAPER, { b: 40 });
  for (let i = 0; i < 3; i++) {
    const x = (i - 1) * 9.2;
    s.add(x, -10.8, .3, 8.4, 9.4, .7, [FOG, INK, FOG][i]);
    for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) s.add(x - 2.6 + a * 1.3, -7.8 - b * 1.3, .9, 1.22, 1.22, .5 + rnd() * .9, i === 1 ? pick([RED, RED, PAPER]) : pick([PAPER, ASH, IRON]));
    s.add(x - .8, -12.7, .8, 5.2, .6, .4, i === 1 ? PAPER : INK); s.add(x - 1.6, -13.9, .8, 3.6, .4, .4, ASH);
  }
  return s.done();
}

export function stairs() {
  const s = new Shape({ rot: [.34, -.5, 0], sway: .3, flash: PAPER });
  const h = [1, 1, 2, 3, 4, 5, 7, 9, 12, 16, 21];
  h.forEach((n, i) => { for (let y = 0; y < n; y++) for (let z = 0; z < 3; z++) {
    const top = y === n - 1;
    s.add(i * 2.3, y + .5, (z - 1) * 1.7, 2.2, .95, 1.62, top ? PAPER : pick([INK, INK, COAL]));
  } });
  figure(s, 23, 21.1, 0, 1.6, INK, INK);
  s.add(24.6, 24.2, 0, .5, 2.4, .5, INK, { r: [0, 0, -.5] });
  return s.done([27, 27]);
}

// The application wall. k = the order blocks are placed in
export function wall() {
  const s = new Shape({ rot: [-.05, -.4, 0], sway: .3 }), g = GLYPH.D, cells = [];
  for (let y = 0; y < 18; y++) for (let x = 0; x < 14; x++) if (g[y >> 1][x >> 1] === '#') cells.push([x, y]);
  cells.sort((a, b) => b[1] - a[1] || a[0] - b[0]);
  cells.forEach(([x, y], k) => { const d = 1.8 + rnd() * 1.6; s.add(x, -y, d / 2, .95, .95, d, pick([PAPER, PAPER, FOG]), { k }); });
  return s.done();
}
