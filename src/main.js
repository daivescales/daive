import { createForm } from './form.js';

const $ = s => document.querySelector(s), root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Sections settle in once as they come into view
const seen = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('seen'); seen.unobserve(e.target); } }), { rootMargin: '0px 0px -8% 0px' });
document.querySelectorAll('.reveal').forEach(e => seen.observe(e));

// ---- The top bar turns solid once the opening screen has gone by
const nav = $('#nav'), hero = $('.hero');
const paint = () => nav.classList.toggle('solid', scrollY > hero.offsetHeight - nav.offsetHeight);
addEventListener('scroll', paint, { passive: true }); addEventListener('resize', paint); paint();

// ---- The application has its own address, /apply, so it can be linked from a bio
const site = $('#site'), apply = $('#apply'), form = createForm({ still, onClose: () => close() });
let backY = 0, came = false;
const jump = y => scrollTo({ top: y, behavior: 'instant' });
function open(push) {
  if (!apply.hidden) return; backY = scrollY; apply.hidden = false; site.inert = true; root.classList.add('applying');
  if (push) { history.pushState({ apply: 1 }, '', '/apply'); came = true; }
  form.focus();
}
function shut() { if (apply.hidden) return; apply.hidden = true; site.inert = false; root.classList.remove('applying', 'direct'); jump(backY); }
function close() { if (came) { came = false; history.back(); } else { history.replaceState(null, '', '/'); shut(); } }
addEventListener('popstate', () => { if (location.pathname === '/apply') open(false); else { came = false; shut(); } });
document.addEventListener('click', e => {
  const a = e.target.closest('a[href="/apply"],a[href="/"]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault();
  if (a.getAttribute('href') === '/apply') open(true); else if (!apply.hidden) close(); else scrollTo({ top: 0, behavior: still ? 'instant' : 'smooth' });
});
if (/^\/apply\/?$/.test(location.pathname)) open(false);
