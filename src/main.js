import { createForm } from './form.js';

const $ = (s, r = document) => r.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const still = matchMedia('(prefers-reduced-motion: reduce)').matches, root = document.documentElement;

// Headings arrive a word at a time, but read as one sentence
$$('[data-split]').forEach(h => {
  const words = h.textContent.trim().split(/\s+/); h.setAttribute('aria-label', words.join(' '));
  h.replaceChildren(...words.flatMap((w, i) => { const o = document.createElement('span'), n = document.createElement('i'); o.className = 'w'; o.ariaHidden = 'true'; n.textContent = w; n.style.setProperty('--i', i); o.append(n); return i ? [' ', o] : [o]; }));
});

// ---- The questionnaire has its own address, /apply, so it can be linked from a bio
const site = $('#site'), apply = $('#apply'), form = createForm({ still, onClose: () => close() });
let backY = 0, came = false;
function open(push) {
  if (!apply.hidden) return; backY = scrollY; apply.hidden = false; site.inert = true; root.classList.add('applying');
  if (push) { history.pushState({ apply: 1 }, '', '/apply'); came = true; }
  form.focus(); if (world) setTimeout(() => { if (!apply.hidden) world.st.on = false; }, 700);
}
function shut() { if (apply.hidden) return; apply.hidden = true; site.inert = false; root.classList.remove('applying'); if (world) world.st.on = true; scrollTo(0, backY); measure(); update(); }
function close() { if (came) { came = false; history.back(); } else { history.replaceState(null, '', '/'); shut(); } }
addEventListener('popstate', () => { if (location.pathname === '/apply') open(false); else { came = false; shut(); } });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href="/apply"],a[href="/"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault();
  if (a.getAttribute('href') === '/apply') open(true); else if (!apply.hidden) close(); else scrollTo({ top: 0, behavior: still ? 'auto' : 'smooth' });
});

// ---- 3D blocks: two shapes, one per section
const scenes = $$('[data-shape]'), stops = scenes.map(s => ({ shape: s.dataset.shape, place: s.dataset.place, ground: s.dataset.ground }));
let world = null, vh = 1, aboutY = 0, lastY = 0, ground = '';
function measure() {
  vh = innerHeight; aboutY = scenes[1].offsetTop; const p = $('.hero .pin');
  world?.headline(p.offsetHeight - $('.hero-row').offsetHeight - parseFloat(getComputedStyle(p).paddingBottom));
}
function update(force) {
  const y = scrollY; let to = clamp((y + vh * .95 - aboutY) / (vh * .9)); if (still) to = Math.round(to);
  if (world) { world.st.to = to; world.st.lift = Math.max(0, (y - aboutY) / vh); world.st.vel += clamp((y - lastY) / vh, -.2, .2); if (force) { world.st.at = to; if (to > .5) world.st.intro = 1; } }
  scenes.forEach((s, i) => s.classList.toggle('on', i ? to > .5 : to <= .5));
  const g = to > .5 ? '#0a0a0b' : '#d40d1a'; if (g !== ground) { ground = g; $('meta[name=theme-color]').content = root.style.background = g; }
  lastY = y;
}
async function load() {
  try { const { createWorld } = await import('./world.js'); world = createWorld($('#world'), { still }); world.setStops(stops); measure(); update(true); world.start(); world.st.on = apply.hidden; (window.requestIdleCallback || (f => setTimeout(f, 600)))(() => world.warm()); }
  catch (err) { console.warn('3D is off:', err.message); root.classList.add('no-gl'); }
}
addEventListener('scroll', () => update(), { passive: true });
let w0 = innerWidth;
const relayout = () => { if (!apply.hidden) return; measure(); if (innerWidth !== w0 || matchMedia('(hover:hover)').matches) world?.resize(); w0 = innerWidth; update(); };
addEventListener('resize', relayout); document.fonts?.ready.then(relayout);
addEventListener('pointermove', e => world?.pointer(e.clientX, e.clientY, e.pointerType === 'mouse' || e.buttons), { passive: true });
addEventListener('pointerdown', e => { world?.pointer(e.clientX, e.clientY, true); if (!e.target.closest('a,button')) world?.shock(e.clientX, e.clientY); }, { passive: true });
addEventListener('pointerup', e => { if (e.pointerType !== 'mouse') world?.pointer(e.clientX, e.clientY, false); }, { passive: true });

measure(); update(true); if (/^\/apply\/?$/.test(location.pathname) || location.hash === '#apply') open(false);
requestAnimationFrame(() => setTimeout(load, 0));
