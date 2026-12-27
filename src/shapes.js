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
    this.items.push({ x, y, z, w, h, d, c: rgb(c), q, g: o.g || 0 });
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
