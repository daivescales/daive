import Lenis from 'lenis';
import { createBoom } from './boom.js';
import { createForm } from './form.js';

const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v)), smooth = t => t * t * (3 - 2 * t);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.documentElement;

// Split headings into words, keeping the sentence readable for screen readers
$$('[data-split]').forEach(h => {
  const words = h.textContent.trim().split(/\s+/);
  h.setAttribute('aria-label', words.join(' ')); if (!/^H\d$/.test(h.tagName)) h.setAttribute('role', 'text');
  h.replaceChildren(...words.flatMap((w, i) => { const o = document.createElement('span'), n = document.createElement('i'); o.className = 'w'; o.ariaHidden = 'true'; n.textContent = w; n.style.setProperty('--i', i); o.append(n); return i ? [' ', o] : [o]; }));
});

const lenis = still ? null : new Lenis({ lerp: .11, wheelMultiplier: 1 });
const goTo = (el, instant) => lenis && !instant ? lenis.scrollTo(el, { duration: 1.6, force: true, easing: t => 1 - (1 - t) ** 4 }) : el.scrollIntoView();
document.addEventListener('click', e => {
  const a = e.target.closest('a[href^="#"]'); if (!a) return;
  const el = $(a.hash === '#top' ? 'main' : a.hash); if (!el) return;
  e.preventDefault(); history.replaceState(null, '', a.hash === '#top' ? '/' : a.hash);
  if (a.dataset.kind) form.pick(a.dataset.kind);
  goTo(a.hash === '#top' ? document.body : el, a.classList.contains('skip'));
  if (a.hash === '#apply') setTimeout(() => form.focus(), still || a.classList.contains('skip') ? 50 : 1500);
});

// ---- The 3D blocks load after the words are on screen
const scenes = $$('.scene'), stops = scenes.map(s => ({ shape: s.dataset.shape, place: s.dataset.place, ground: s.dataset.ground }));
let world = null;
const load = async () => {
  try {
    const { createWorld } = await import('./world.js');
    world = createWorld($('#world'), { still }); world.setStops(stops); measure();  update(true); world.start(); root.classList.add('gl');
    (window.requestIdleCallback || (f => setTimeout(f, 600)))(() => world.warm());
  } catch (err) { console.warn('3D is off:', err.message); root.classList.add('no-gl'); update(true); }
};

const form = createForm({ still, onProgress: p => world?.form(p), onDone: () => world?.done(), onTop: () => { if (Math.abs(scrollY - T[wallAt].y) > vh * .12) goTo($('#apply')); }, onPlace: (x, y) => world?.shock(x, y, .5) });
const boom = createBoom($('#boom'), { still });

// ---- Scroll
let vh = 1, T = [], solid = {}, savi = {}, big = [];
const top = el => el.getBoundingClientRect().top + scrollY;
const heroTop = () => { const p = $('.hero .pin'); return p.offsetHeight - $('.hero-row').offsetHeight - parseFloat(getComputedStyle(p).paddingBottom); };
function measure() {
  vh = innerHeight; T = scenes.map(s => ({ y: top(s), h: s.offsetHeight }));
  const w = $('#work'), d = $('#deal'), s = $('#savi'); solid = { a: top(w), b: top(d) + d.offsetHeight }; savi = { y: top(s), h: s.offsetHeight };
  world?.headline(heroTop());
  big = scenes.map((s, i) => [s, i, $('.stretch', s)]).filter(b => b[2]);
}
const wallAt = scenes.findIndex(s => s.id === 'apply'), stage = $('.stage'), video = $('.film video'), links = $$('.nav nav a').map(a => [a, $(a.hash)]);
let lastY = 0, ground = '';
function update(force) {
  const y = scrollY, covered = y > solid.a + 4 && y + vh < solid.b - 4;
  let to = 0;
  for (let i = 1; i < T.length; i++) to += i === wallAt ? (y > (solid.a + solid.b) / 2 ? 1 : 0) : i > wallAt ? clamp((y + vh * .7 - T[i].y) / (vh * .7)) : clamp((y + vh * .95 - T[i].y) / (vh * .9));
  if (still) to = Math.round(to);
  if (world) {
    world.st.lift = clamp((y - T[wallAt].y) / vh, -1, 1.2); // the wall moves with the form
    world.st.to = to; world.st.on = !covered; world.st.vel += clamp((y - lastY) / vh, -.2, .2);
    if (covered || force) world.st.at = to;
    if (force && to > .5) world.st.intro = 1;
  }
  scenes.forEach((s, i) => s.classList.toggle('on', Math.abs(to - i) < .5 || i === wallAt));
  const g = covered ? (y + vh / 2 > solid.b ? 'black' : y + vh / 2 > top_deal() ? 'light' : 'black') : stops[Math.round(to)].ground;
  if (g !== ground) { ground = g; const c = { red: '#d40d1a', black: '#0a0a0b', light: '#e4e4e8' }[g]; $('meta[name=theme-color]').content = c; root.style.background = c; root.dataset.g = g; }
  for (const [, i, el] of big) el.style.setProperty('--x', still ? 1 : smooth(clamp((y - T[i].y + vh * .75) / (T[i].h * .55))).toFixed(3));
  if (y > savi.y - vh && y < savi.y + savi.h) {
    const q = (y - savi.y) / (savi.h - vh);
    stage.style.setProperty('--a', smooth(clamp((q - .02) / .3)).toFixed(4)); stage.style.setProperty('--b', smooth(clamp((q - .4) / .32)).toFixed(4)); stage.style.setProperty('--c', clamp((q - .6) / .5).toFixed(4));
    if (!still && q < .75) { if (video.paused) video.play().catch(() => {}); } else if (!video.paused) video.pause();
  } else if (!video.paused) video.pause();
  let cur = null; for (const [a, el] of links) if (top0(el) <= y + vh * .5) cur = a; if (y > solid.b - vh * .5) cur = null;
  for (const [a] of links) a === cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current');
  lastY = y;
}
const pos = new Map(), top0 = el => pos.get(el) ?? (pos.set(el, top(el)), pos.get(el)), top_deal = () => top0($('#deal'));

const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting || e.boundingClientRect.top > 0) e.target.classList.toggle('on', e.isIntersecting); }), { rootMargin: '0px 0px -12% 0px' });
$$('.io, .film-t').forEach(e => io.observe(e));

addEventListener('scroll', () => update(), { passive: true });
let w0 = innerWidth;
const relayout = () => { pos.clear(); measure(); if (innerWidth !== w0 || matchMedia('(hover:hover)').matches) world?.resize(); w0 = innerWidth; boom.resize(); update(); };
addEventListener('resize', relayout);
new ResizeObserver(() => { pos.clear(); measure(); update(); }).observe($('main'));
document.fonts?.ready.then(relayout);

addEventListener('pointermove', e => world?.pointer(e.clientX, e.clientY, e.pointerType === 'mouse' || e.buttons), { passive: true });
addEventListener('pointerdown', e => { world?.pointer(e.clientX, e.clientY, true); if (!e.target.closest('a,button,input,textarea,label,summary')) world?.shock(e.clientX, e.clientY); }, { passive: true });
addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') world?.pointer(e.clientX, e.clientY, false); }, { passive: true });
document.documentElement.addEventListener('pointerleave', () => world?.pointer(innerWidth / 2, innerHeight / 2, false));

measure(); update(true); scenes[0].classList.add('on');
if (lenis) { const tick = t => { lenis.raf(t); requestAnimationFrame(tick); }; requestAnimationFrame(tick); }
requestAnimationFrame(() => setTimeout(load, 0));
if (import.meta.env.DEV) window.__daive = { get world() { return world; }, form, boom, lenis };
