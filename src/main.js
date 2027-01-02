import { createForm } from './form.js';

const $ = s => document.querySelector(s), root = document.documentElement;
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;

// ---- Top bar: see-through over the opening picture, solid after that. On phones it holds the menu.
const nav = $('#nav'), burger = $('#burger');
const menu = on => { nav.classList.toggle('open', on); burger.setAttribute('aria-expanded', on); };
burger.addEventListener('click', () => menu(!nav.classList.contains('open')));
nav.addEventListener('click', e => { if (e.target.closest('nav a')) menu(false); });
addEventListener('keydown', e => { if (e.key === 'Escape' && nav.classList.contains('open')) { menu(false); burger.focus(); } });
const moved = () => nav.classList.toggle('moved', scrollY > 24); moved(); addEventListener('scroll', moved, { passive: true });

// ---- The sample course
{
  const box = $('#course'), tabs = [...box.querySelectorAll('li button')], pages = [...box.querySelectorAll('.lesson')], done = $('#done'), did = new Set(); let at = 0;
  const show = (n, move) => {
    at = n; const all = did.size === tabs.length;
    tabs.forEach((t, i) => { t.setAttribute('aria-pressed', i === n); t.parentElement.classList.toggle('did', did.has(i)); pages[i].hidden = i !== n; });
    box.querySelector('.course-count span').textContent = all ? 'All done' : `${did.size} of ${tabs.length} done`;
    box.style.setProperty('--p', did.size / tabs.length); done.textContent = all ? 'Start again' : did.has(n) ? 'Mark as not done' : 'Mark as done';
    if (move) pages[n].querySelector('h4').focus({ preventScroll: true });
  };
  tabs.forEach((t, i) => t.addEventListener('click', () => show(i)));
  done.addEventListener('click', () => {
    if (did.size === tabs.length) { did.clear(); return show(0, true); }
    if (did.delete(at)) return show(at);
    did.add(at); const next = tabs.findIndex((_, i) => !did.has(i)); show(next < 0 ? at : next, next >= 0);
  });
}

// ---- The sample product page
{
  const box = $('#shop'), buy = $('#buy'), qty = $('#qty'), add = $('#add'), cart = box.querySelector('.shop-cart b'); let n = 1, inCart = 0, timer;
  const paint = () => {
    const c = buy.querySelector('[name=colour]:checked'), each = +buy.querySelector('[name=size]:checked').value;
    box.querySelectorAll('.shop-pics img').forEach(i => i.hidden = i.dataset.colour !== c.value);
    $('#colour').textContent = c.dataset.name; $('#price').textContent = `$${each}`; qty.textContent = n; add.textContent = n > 1 ? `Add to cart, $${each * n}` : 'Add to cart';
    buy.querySelector('[data-by="-1"]').disabled = n === 1; buy.querySelector('[data-by="1"]').disabled = n === 9;
  };
  buy.addEventListener('change', paint);
  buy.addEventListener('click', e => { const b = e.target.closest('[data-by]'); if (b) { n = Math.min(9, Math.max(1, n + +b.dataset.by)); paint(); } });
  buy.addEventListener('submit', e => { e.preventDefault(); inCart += n; cart.textContent = inCart; n = 1; paint(); add.textContent = 'Added'; clearTimeout(timer); timer = setTimeout(paint, 1400); });
  buy.reset(); paint();
}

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
