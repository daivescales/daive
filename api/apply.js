// Saves an application. The key below is Supabase's public key: it can add an application and nothing else
// (see supabase/migrations). Reading them needs the owner's Supabase login.
const URL_ = process.env.SUPABASE_URL || 'https://ihmyudsyktrrkttepryg.supabase.co';
const KEY = process.env.SUPABASE_PUBLISHABLE_KEY || 'sb_publishable_tXVC08rZStN_XbVjCLnybw_JCGa__y7';
const ONE_OF = { kind: ['creator', 'brand', 'both'], audience: ['under-5k', '5k-25k', '25k-100k', '100k-plus'], selling: ['selling', 'not-converting', 'not-yet'] };
const TEXT = { name: [1, 120, 'your name'], email: [5, 200, 'your email'], link: [2, 300, 'one place to find you'], message: [10, 3000, 'what you want to build'] };

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method !== 'POST') { res.setHeader('Allow', 'POST'); return res.status(405).json({ ok: false }); }
  const b = req.body && typeof req.body === 'object' ? req.body : {};
  if (b.company || Number(b.ms) < 4000) return res.status(200).json({ ok: true }); // bots
  const row = {};
  for (const [k, [min, max, label]] of Object.entries(TEXT)) {
    const v = typeof b[k] === 'string' ? b[k].trim() : '';
    if (v.length < min || v.length > max) return res.status(400).json({ ok: false, error: `Please check ${label}.` });
    row[k] = v;
  }
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(row.email)) return res.status(400).json({ ok: false, error: 'Please check your email.' });
  for (const [k, list] of Object.entries(ONE_OF)) { if (!list.includes(b[k])) return res.status(400).json({ ok: false, error: 'Please go back and answer every question.' }); row[k] = b[k]; }
  try {
    const r = await fetch(`${URL_}/rest/v1/applications`, { method: 'POST', headers: { apikey: KEY, 'Content-Type': 'application/json', Prefer: 'return=minimal' }, body: JSON.stringify(row), signal: AbortSignal.timeout(8000) });
    if (!r.ok) { console.error('[apply] not saved', r.status, (await r.text()).slice(0, 300)); return res.status(502).json({ ok: false }); }
    return res.status(200).json({ ok: true });
  } catch (e) { console.error('[apply] not saved', e.message); return res.status(502).json({ ok: false }); }
}
