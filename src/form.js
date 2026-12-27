// A Typeform-style questionnaire: one question at a time.
// Enter goes on, A B C pick an answer, Escape closes. Answers are sent to /api/apply.
const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const pick = v => v ? '' : 'Pick the one that fits best.';
const CHECK = {
  name: v => v ? '' : 'I need a name to put to this.',
  email: v => !v ? 'I need an email to get back to you.' : EMAIL.test(v) ? '' : "That email doesn't look right.",
  kind: pick, audience: pick, selling: pick,
  link: v => v.length > 1 ? '' : 'Give me one place to find you.',
  message: v => v.length >= 10 ? '' : 'Give me a bit more detail than that.',
};
export function createForm({ still, onClose }) {
  const root = document.querySelector('#apply'), $ = s => root.querySelector(s), f = $('#form'), sent = $('#sent'), bar = $('.bar'), count = $('.count'), prev = $('#prev'), skip = $('#skip');
  const steps = [...f.querySelectorAll('[data-step]')], keys = steps.map(s => s.dataset.step), t0 = Date.now(), desk = matchMedia('(hover:hover)').matches;
  let i = 0, busy = false, timer = 0, done = false;
  const val = k => (new FormData(f).get(k) || '').toString().trim();

  bar.append(...steps.map(() => document.createElement('i')));
  steps.forEach((s, n) => {
    s.querySelectorAll('.opts label').forEach((l, k) => { const b = document.createElement('kbd'); b.textContent = 'ABCD'[k]; b.ariaHidden = 'true'; l.querySelector('span').prepend(b); });
    const last = n === steps.length - 1, row = document.createElement('div'); row.className = 'ok';
    row.innerHTML = `<p class="err" role="alert"></p><button type="submit" class="btn red">${last ? 'Send' : 'OK'}</button>${desk ? `<span class="tip">press <b>Enter</b>${last ? ', or Shift + Enter for a new line' : ''}</span>` : ''}`;
    s.append(row);
  });
  const err = () => steps[i].querySelector('.err'), btn = () => steps[i].querySelector('.btn');
  const focus = () => done ? sent.focus() : (steps[i].querySelector('input:checked') || steps[i].querySelector('input,textarea')).focus({ preventScroll: true });
  function show(n, dir = 1, grab = true) {
    clearTimeout(timer); const old = steps[i]; i = n; const now = steps[i];
    steps.forEach(s => { s.classList.toggle('now', s === now); s.inert = s !== now; s.getAnimations().forEach(a => a.cancel()); });
    if (!still && grab && old !== now) {
      const ease = 'cubic-bezier(.16,1,.3,1)';
      old.animate([{ visibility: 'visible', opacity: 1, transform: 'none' }, { visibility: 'visible', opacity: 0, transform: `translateY(${-90 * dir}px)` }], { duration: 260, easing: 'ease-in' });
      now.animate([{ opacity: 0, transform: `translateY(${110 * dir}px)` }, { opacity: 1, transform: 'none' }], { duration: 620, delay: 120, easing: ease, fill: 'backwards' });
    }
    root.scrollTop = 0; err().textContent = ''; paint(); if (grab) focus();
  }
  function paint() {
    [...bar.children].forEach((b, n) => b.className = n < i || done ? 'full' : n === i ? 'half' : '');
    count.textContent = `${i + 1} of ${steps.length}`; prev.disabled = i === 0; skip.disabled = i === steps.length - 1;
    const first = val('name').split(/\s+/)[0]; root.querySelectorAll('[data-first]').forEach(e => e.textContent = first ? `, ${first.slice(0, 24)}` : '');
  }
  function bad(m) { err().textContent = m; steps[i].querySelector('input,textarea').setAttribute('aria-invalid', 'true'); focus(); if (!still) btn().animate([{ translate: '0' }, { translate: '-9px' }, { translate: '8px' }, { translate: '-4px' }, { translate: '0' }], 320); }
  async function go() {
    if (busy || done) return; const m = CHECK[keys[i]](val(keys[i])); if (m) return bad(m);
    if (i < steps.length - 1) return show(i + 1);
    const wrong = keys.findIndex(k => CHECK[k](val(k))); if (wrong >= 0) { show(wrong, -1); return bad(CHECK[keys[wrong]](val(keys[wrong]))); }
    const b = btn(); busy = b.disabled = prev.disabled = true; b.textContent = 'Sending'; err().textContent = '';
    try {
      const body = Object.fromEntries(keys.map(k => [k, val(k)])); body.company = val('company'); body.ms = Date.now() - t0;
      const res = await fetch('/api/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) }), out = await res.json().catch(() => ({}));
      if (!res.ok || !out.ok) throw Object.assign(new Error(), { say: out.error });
      done = true; paint(); f.hidden = true; $('.steps-nav').hidden = true; sent.hidden = false; root.classList.add('done'); sent.focus({ preventScroll: true });
    } catch (e) { b.disabled = false; prev.disabled = false; b.textContent = 'Send'; err().textContent = e.say || "That didn't send. Your answers are still here, so try again."; }
    busy = false;
  }
  f.addEventListener('submit', e => { e.preventDefault(); go(); });
  f.addEventListener('input', () => { err().textContent = ''; steps[i].querySelectorAll('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid')); });
  prev.addEventListener('click', () => i && show(i - 1, -1)); skip.addEventListener('click', go); $('#close').addEventListener('click', onClose);
  const later = () => { clearTimeout(timer); const at = i; timer = setTimeout(() => { if (i === at) go(); }, 380); };
  // a tap answers and moves on; arrow keys only choose
  f.querySelectorAll('.opts label').forEach(l => l.addEventListener('pointerup', later));
  root.addEventListener('keydown', e => {
    if (e.key === 'Escape') return onClose();
    if (done || e.metaKey || e.ctrlKey || e.altKey || e.isComposing) return;
    const opts = [...steps[i].querySelectorAll('.opts input')], n = opts.length && e.key.length === 1 ? 'abcd'.indexOf(e.key.toLowerCase()) : -1;
    if (n >= 0 && opts[n]) { e.preventDefault(); opts[n].checked = true; opts[n].focus(); err().textContent = ''; later(); }
    else if (e.key === 'Enter' && (e.target.type === 'radio' || (e.target.tagName === 'TEXTAREA' && desk && !e.shiftKey))) { e.preventDefault(); go(); }
  });
  show(0, 1, false); return { focus };
}
