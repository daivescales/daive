const EMAIL = /^[^@\s]+@[^@\s]+\.[^@\s]+$/;
const CHECK = {
  name: v => v ? '' : 'I need a name to put to this.',
  email: v => !v ? 'I need an email to get back to you.' : EMAIL.test(v) ? '' : "That email doesn't look right.",
  kind: v => v ? '' : 'Pick the one that fits best.',
  link: v => v.length > 1 ? '' : 'Give me one place to find you.',
  audience: v => v ? '' : 'Pick the closest one.',
  selling: v => v ? '' : 'Pick the closest one.',
  message: v => v.length >= 10 ? '' : 'Give me a bit more detail than that.',
};
export function createForm({ still, onProgress, onDone, onPlace, onTop }) {
  const f = document.querySelector('#form'), steps = [...f.querySelectorAll('[data-step]')], keys = Object.keys(CHECK);
  const err = f.querySelector('.err'), next = f.querySelector('#next'), back = f.querySelector('#back'), count = f.querySelector('.count'), sent = document.querySelector('#sent');
  const t0 = Date.now(); let i = 0, busy = false, timer = 0;
  const val = k => (new FormData(f).get(k) || '').toString().trim();
  const focus = () => steps[i].querySelector('input:checked,input,textarea')?.focus({ preventScroll: true });
  const progress = () => onProgress((i + (CHECK[keys[i]](val(keys[i])) ? 0 : .55)) / keys.length);
  function show(n, dir, grab = true) {
    clearTimeout(timer); f.classList.toggle('back', dir < 0); i = n; err.textContent = ''; steps.forEach((s, k) => s.classList.toggle('now', k === i));
    back.hidden = i === 0; next.textContent = i === steps.length - 1 ? 'Send my application' : 'Continue'; count.textContent = `${i + 1} of ${steps.length}`; progress(); if (grab) { focus(); onTop(); }
  }
  function bad(msg) { err.textContent = msg; const el = steps[i].querySelector('input,textarea'); el?.setAttribute('aria-invalid', 'true'); focus(); if (!still) next.animate([{ translate: '0' }, { translate: '-9px' }, { translate: '8px' }, { translate: '-4px' }, { translate: '0' }], 320); }
  async function go() {
    if (busy) return; const m = CHECK[keys[i]](val(keys[i])); if (m) return bad(m);
    steps[i].querySelectorAll('[aria-invalid]').forEach(e => e.removeAttribute('aria-invalid'));
    const r = next.getBoundingClientRect(); onPlace(r.left + r.width / 2, r.top);
    if (i < steps.length - 1) return show(i + 1, 1);
    busy = true; next.disabled = back.disabled = true; next.textContent = 'Sending'; err.textContent = '';
    try {
      const body = Object.fromEntries(keys.map(k => [k, val(k)])); body.company = val('company'); body.ms = Date.now() - t0;
      const res = await fetch('/api/apply', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      const out = await res.json().catch(() => ({})); if (!res.ok || !out.ok) throw new Error(out.error || '');
      onProgress(1); f.hidden = true; sent.hidden = false; sent.focus({ preventScroll: true }); onTop(); setTimeout(onDone, still ? 0 : 900);
    } catch (e) { next.disabled = back.disabled = false; next.textContent = 'Send my application'; err.textContent = e.message && e.message.length < 120 && !/fetch|network|load/i.test(e.message) ? e.message : "That didn't send. Your answers are still here, so give it another go."; }
    busy = false;
  }
  f.addEventListener('submit', e => { e.preventDefault(); go(); });
  f.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.type === 'radio') { e.preventDefault(); go(); } });
  f.addEventListener('input', () => { if (err.textContent) err.textContent = ''; progress(); });
  back.addEventListener('click', () => i && show(i - 1, -1));
  // tapping an option moves on by itself; arrow keys only choose
  f.querySelectorAll('.opts label').forEach(l => l.addEventListener('pointerup', () => { clearTimeout(timer); const at = i; timer = setTimeout(() => { if (i === at && val(keys[i])) go(); }, 420); }));
  show(0, 1, false);
  return { focus, pick(k) { const r = f.querySelector(`[name=kind][value=${k}]`); if (r) r.checked = true; } };
}
