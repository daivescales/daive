import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';
import { createForm } from './form.js';
gsap.registerPlugin(ScrollTrigger, SplitText);

const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)], root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Top bar: out of the way going down, back when you scroll up. On phones it holds the menu.
const nav = $('#nav'), burger = $('#burger');
const menu = on => { nav.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); };
burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('nav a')) menu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });
nav.addEventListener('focusin', () => nav.classList.remove('away'));
let last = scrollY;
addEventListener('scroll', () => {
  const y = scrollY; nav.classList.toggle('moved', y > 8);
  if (Math.abs(y - last) > 6) { nav.classList.toggle('away', y > last && y > 300 && !nav.classList.contains('open')); last = y; }
}, { passive: true });

// ---- What we build: pick one, see it
const kinds = $$('#kinds > li'), wide = matchMedia('(min-width: 981px)');
const choose = li => kinds.forEach(k => { const on = k === li; k.classList.toggle('on', on); k.querySelector('button').setAttribute('aria-expanded', on); });
kinds.forEach(li => li.querySelector('button').addEventListener('click', () => { choose(!wide.matches && li.classList.contains('on') ? null : li); setTimeout(() => ScrollTrigger.refresh(), 650); }));

// ---- The story scene, drawn in the same em units as style.css. `t` runs 0 to 4, one per step.
function story(pinned) {
  const q = gsap.utils.selector('#stage'), steps = $$('#tell li'), tl = gsap.timeline({ paused: !pinned, defaults: { ease: 'power2.inOut', duration: .5 } });
  const cover = '.s-cover', c = (left, top, width, height, borderRadius) => ({ left: `${left}em`, top: `${top}em`, width: `${width}em`, height: `${height}em`, borderRadius });
  gsap.set(q('.s-cover'), c(18.5, 5, 23, 52, '3.5em'));
  tl.fromTo(q('.s-say'), { autoAlpha: 0, scale: .6, y: 20, transformOrigin: '0% 100%' }, { autoAlpha: 1, scale: 1, y: 0, duration: .22, stagger: .2, ease: 'back.out(1.6)' }, .08)
    // the video leaves the phone and becomes lesson three
    .to(q('.s-say'), { autoAlpha: 0, scale: .8, duration: .2, stagger: .04 }, .9)
    .to(q('.s-phone'), { autoAlpha: 0, scale: .92, duration: .3 }, .95).to(q('.s-cap'), { autoAlpha: 0, duration: .15 }, .92)
    .to(q(cover), c(3.5, 17.6, 33.5, 20.5, '1.2em'), .95)
    .fromTo(q('.s-course'), { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0 }, 1)
    .fromTo(q('.s-course .m-less li'), { autoAlpha: 0, x: 40 }, { autoAlpha: 1, x: 0, duration: .25, stagger: .05, ease: 'power2.out' }, 1.1)
    .fromTo(q('.s-cover .m-play'), { opacity: 0, scale: .5 }, { opacity: 1, scale: 1, duration: .2, ease: 'back.out(2)' }, 1.38)
    // the same picture opens the page that sells it
    .to(q('.s-course'), { autoAlpha: 0, scale: .94, duration: .3 }, 1.95).to(q('.s-cover .m-play'), { opacity: 0, duration: .12 }, 1.95)
    .to(q(cover), c(10, 7, 40, 26, '0em'), 1.98)
    .fromTo(q('.s-page'), { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0 }, 2.02)
    .fromTo(q('.s-page > :not(.m-url)'), { autoAlpha: 0, y: 24 }, { autoAlpha: 1, y: 0, duration: .25, stagger: .06, ease: 'power2.out' }, 2.1)
    // then it's the thing in the basket
    .to(q('.s-page .m-btn'), { scale: .92, duration: .08, yoyo: true, repeat: 1 }, 2.86)
    .to(q('.s-page'), { autoAlpha: 0, scale: .94, duration: .3 }, 2.98).to(q(cover), c(15, 17, 9.5, 9.5, '1em'), 3)
    .fromTo(q('.s-pay'), { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0 }, 3.02)
    .to(q('.s-go'), { scale: .94, duration: .07, yoyo: true, repeat: 1 }, 3.56)
    .fromTo(q('.s-in'), { autoAlpha: 0, y: 50, scale: .9 }, { autoAlpha: 1, y: 0, scale: 1, duration: .25, ease: 'back.out(1.5)' }, 3.66)
    .to({}, { duration: .1 }, 3.9);
  if (!pinned) { tl.time(1.8); return () => tl.revert(); }
  const mark = p => steps.forEach((s, i) => { s.classList.toggle('on', i === Math.min(3, Math.floor(p * 4))); s.style.setProperty('--p', Math.min(1, Math.max(0, p * 4 - i)).toFixed(3)); });
  const st = ScrollTrigger.create({ trigger: '#story', start: 'top top', end: 'bottom bottom', scrub: .5, animation: tl, onUpdate: s => mark(s.progress), onRefresh: s => mark(s.progress) });
  return () => { st.kill(); tl.revert(); };
}

const mm = gsap.matchMedia();
mm.add({ pin: '(prefers-reduced-motion: no-preference) and (min-height: 560px)', flat: '(prefers-reduced-motion: reduce), (max-height: 559px)' }, c => {
  $('#story').classList.toggle('flat', !c.conditions.pin); return story(c.conditions.pin);
});

mm.add('(prefers-reduced-motion: no-preference)', () => {
  // ---- The opening pictures drift at different speeds as the page moves
  const drift = (el, y) => gsap.to(el, { y, ease: 'none', scrollTrigger: { trigger: '#dstage', start: 'top 70%', end: 'bottom top', scrub: .4 } });
  drift('.h-course', -36); drift('.h-phone', 70); drift('.h-book', -90);

  // ---- Headings come up line by line, once
  const up = (el, more) => SplitText.create(el, { type: 'lines', mask: 'lines', linesClass: 'sl', autoSplit: true, onSplit: s => gsap.from(s.lines, { yPercent: 110, duration: 1.1, ease: 'expo.out', stagger: .09, scrollTrigger: { trigger: el, start: 'top 86%', once: true }, ...more }) });
  document.fonts.ready.then(() => { $$('.up').forEach(e => up(e)); up($('#say')); up($('.end h2')); ScrollTrigger.refresh(); });

  // ---- How it works: the red line fills as you read, and each step lights when it gets there
  const line = $('#line'), li = [...line.children];
  const tail = () => line.style.setProperty('--tail', `${li.at(-1).offsetHeight - 30}px`); tail();
  ScrollTrigger.addEventListener('refreshInit', tail);
  ScrollTrigger.create({ trigger: line, start: 'top 62%', end: () => `bottom-=${li.at(-1).offsetHeight} 62%`, onUpdate: s => line.style.setProperty('--p', s.progress.toFixed(4)), onRefresh: s => line.style.setProperty('--p', s.progress.toFixed(4)) });
  li.forEach(l => { ScrollTrigger.create({ trigger: l, start: 'top 62%', onEnter: () => l.classList.add('lit'), onLeaveBack: () => l.classList.remove('lit') }); gsap.from(l.children, { autoAlpha: 0, y: 30, duration: .9, stagger: .08, ease: 'power3.out', scrollTrigger: { trigger: l, start: 'top 84%', once: true } }); });

  // ---- Panels open from their flat side, like the logo's D being drawn
  const open = (el, r) => gsap.fromTo(el, { clipPath: `inset(0% 100% 0% 0% round ${r})` }, { clipPath: `inset(0% 0% 0% 0% round ${r})`, duration: 1.3, ease: 'power3.inOut', clearProps: 'clipPath', scrollTrigger: { trigger: el, start: 'top 78%', once: true } });
  open('.dcard', '16px 400px 400px 16px'); $$('.job-pic').forEach(p => open(p, '12px 400px 400px 12px'));
  gsap.from('.sign > *', { autoAlpha: 0, y: 20, duration: .8, stagger: .1, delay: .5, scrollTrigger: { trigger: '.sign', start: 'top 90%', once: true } });
  gsap.from('details', { autoAlpha: 0, y: 26, duration: .8, stagger: .08, ease: 'power3.out', clearProps: 'all', scrollTrigger: { trigger: '.asks', start: 'top 65%', once: true } });

  // ---- The two letters come together at the end
  const ends = { trigger: '#end', start: 'top bottom', end: 'bottom bottom', scrub: .5 };
  gsap.from('.end > .mark path:first-child', { x: -16, ease: 'none', scrollTrigger: ends }); gsap.from('.end > .mark path:last-child', { x: 22, ease: 'none', scrollTrigger: ends });
});
if (still) $$('#line li').forEach(l => l.classList.add('lit'));

// ---- The application has its own address, /apply, so it can be linked from a bio
const site = $('#site'), apply = $('#apply'), form = createForm({ still, onClose: () => close() });
let backY = 0, came = false;
function open(push) {
  if (!apply.hidden) return; menu(false); backY = scrollY; apply.hidden = false; site.inert = true; root.classList.add('applying');
  if (push) { history.pushState({ apply: 1 }, '', '/apply'); came = true; }
  form.focus();
}
function shut() { if (apply.hidden) return; apply.hidden = true; site.inert = false; root.classList.remove('applying', 'direct'); scrollTo({ top: backY, behavior: 'instant' }); }
function close() { if (came) { came = false; history.back(); } else { history.replaceState(null, '', '/'); shut(); } }
addEventListener('popstate', () => { if (location.pathname === '/apply') open(false); else { came = false; shut(); } });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href="/apply"],a[href="/"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault();
  if (a.getAttribute('href') === '/apply') open(true); else if (!apply.hidden) close(); else scrollTo({ top: 0, behavior: still ? 'instant' : 'smooth' });
});
if (/^\/apply\/?$/.test(location.pathname)) open(false);
