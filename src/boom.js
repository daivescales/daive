// "BOOMS" in loose squares. They scatter from the pointer and from every click, then find their way back.
const G = {
  B: ['######.', '#######', '##...##', '##...##', '######.', '##...##', '##...##', '#######', '######.'],
  O: ['.#####.', '#######', '##...##', '##...##', '##...##', '##...##', '##...##', '#######', '.#####.'],
  M: ['##.....##', '###...###', '####.####', '#########', '##.###.##', '##..#..##', '##.....##', '##.....##', '##.....##'],
  S: ['.######', '#######', '##.....', '######.', '.######', '.....##', '.....##', '#######', '######.'],
};
export function createBoom(cv, { still }) {
  const c = cv.getContext('2d'); let W = 0, H = 0, u = 1, P = [], raf = 0, on = false, seen = false;
  const ptr = { x: -9999, y: 0, on: false };
  function layout() {
    const r = cv.getBoundingClientRect(); if (!r.width || (r.width === W && Math.abs(r.height - H) < 90)) return;
    W = r.width; H = r.height; const d = Math.min(devicePixelRatio, 2); cv.width = W * d; cv.height = H * d; c.setTransform(d, 0, 0, d, 0, 0);
    const tall = W < H * .85, rows = tall ? ['BO', 'OM', 'S'] : ['BOOMS'], k = tall ? 2 : 3;
    const wide = Math.max(...rows.map(s => [...s].reduce((a, l) => a + G[l][0].length + 1, -1))), high = rows.length * 10 - 1;
    const cell = Math.min(W * .9 / wide, H * .62 / high); u = cell / k;
    const y0 = tall ? H * .1 : (H * .78 - high * cell) / 2 + H * .06; P = [];
    rows.forEach((s, ri) => {
      let x0 = tall ? (W - wide * cell) / 2 : (W - wide * cell) / 2;
      for (const l of s) { G[l].forEach((row, y) => [...row].forEach((ch, x) => { if (ch === '#') for (let a = 0; a < k; a++) for (let b = 0; b < k; b++) {
        const hx = x0 + x * cell + (a + .5) * u, hy = y0 + (ri * 10 + y) * cell + (b + .5) * u, q = Math.random();
        P.push({ hx, hy, x: hx, y: hy, vx: 0, vy: 0, r: 0, vr: 0, s: .8 + Math.random() * .4, c: q < .05 ? '#f7f7f9' : q < .16 ? '#2a0407' : '#0a0a0b' });
      } })); x0 += (G[l][0].length + 1) * cell; }
    });
    draw();
  }
  function blast(x, y, p) { const R = Math.max(W, H) * .42; for (const o of P) { const dx = o.x - x, dy = o.y - y, d = Math.hypot(dx, dy) + 1, f = Math.exp(-d / R * 2.4) * p * (.5 + Math.random()); o.vx += dx / d * f; o.vy += dy / d * f; o.vr += (Math.random() - .5) * f * .02; } }
  function draw() { c.clearRect(0, 0, W, H); for (const o of P) { const s = u * .88 * o.s; c.fillStyle = o.c; if (Math.abs(o.r) < .01) c.fillRect(o.x - s / 2, o.y - s / 2, s, s); else { c.save(); c.translate(o.x, o.y); c.rotate(o.r); c.fillRect(-s / 2, -s / 2, s, s); c.restore(); } } }
  let last = 0;
  function tick(t) {
    if (!on) return; raf = requestAnimationFrame(tick); const f = Math.min((t - last) / 16.67, 2.5) || 1; last = t; const R = Math.max(70, W * .075);
    const damp = .9 ** f;
    for (const o of P) {
      if (ptr.on) { const dx = o.x - ptr.x, dy = o.y - ptr.y, d2 = dx * dx + dy * dy; if (d2 < R * R) { const d = Math.sqrt(d2) + .1, k = (1 - d / R) * 5 * f; o.vx += dx / d * k; o.vy += dy / d * k; o.vr += (Math.random() - .5) * .05; } }
      o.vx = (o.vx + (o.hx - o.x) * .022 * f) * damp; o.vy = (o.vy + (o.hy - o.y) * .022 * f) * damp; o.vr = (o.vr - o.r * .03 * f) * damp;
      o.x += o.vx * f; o.y += o.vy * f; o.r += o.vr * f;
    }
    draw();
  }
  const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  if (!still) {
    const host = cv.parentElement;
    host.addEventListener('pointermove', e => { [ptr.x, ptr.y] = at(e); ptr.on = true; }, { passive: true });
    host.addEventListener('pointerleave', () => ptr.on = false); host.addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') ptr.on = false; }); host.addEventListener('pointercancel', () => ptr.on = false);
    host.addEventListener('pointerdown', e => { if (!e.target.closest('a')) blast(...at(e), 90); }, { passive: true });
    new IntersectionObserver(([e]) => {
      on = e.isIntersecting; if (on) { last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(tick); }
      if (e.intersectionRatio > .45 && !seen) { seen = true; blast(W / 2, H * .45, 110); } else if (!e.isIntersecting) seen = false;
    }, { threshold: [0, .5] }).observe(cv);
  }
  layout(); return { resize: layout };
}
