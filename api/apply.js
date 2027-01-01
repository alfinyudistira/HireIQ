const hits = new Map();

export default async function handler(req, res) {
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });
  const url = (process.env.VITE_SUPABASE_URL || '').trim().replace(/\/+$/, '');
  const key = (process.env.SUPABASE_SECRET_KEY || '').trim();
  const secret = (process.env.TURNSTILE_SECRET_KEY || '').trim();
  if (!url || !key || !secret) return res.status(500).json({ error: 'Server belum dikonfigurasi.' });
  const ip = String(req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const recent = (hits.get(ip) || []).filter(t => Date.now() - t < 60000);
  if (recent.length >= 5) return res.status(429).json({ error: 'Terlalu sering. Coba lagi sebentar.' });
  hits.set(ip, [...recent, Date.now()]);
  const { job_id, name, email, cv_url, consent, token } = req.body || {};
  if (!/^[0-9a-f-]{36}$/i.test(job_id) || [name, email, cv_url, token].some(v => typeof v !== 'string') || consent !== true)
    return res.status(400).json({ error: 'Data tidak lengkap.' });
  try {
    const check = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
    });
    if (!(await check.json()).success) {
      console.warn('captcha gagal', ip);
      return res.status(403).json({ error: 'Verifikasi gagal, coba lagi.' });
    }
    const headers = {
      apikey: key,
      'Content-Type': 'application/json',
      ...(key.startsWith('eyJ') && { Authorization: `Bearer ${key}` }),
    };
    const jobRes = await fetch(`${url}/rest/v1/jobs?id=eq.${job_id}&open=is.true&select=id`, { headers });
    const jobText = await jobRes.text();
    let job;
    try { job = JSON.parse(jobText); } catch { job = null; }
    if (!jobRes.ok || !Array.isArray(job)) {
      console.error('cek job gagal', jobRes.status, jobText);
      return res.status(502).json({ error: `Gagal cek lowongan (HTTP ${jobRes.status}).` });
    }
    if (!job.length) return res.status(404).json({ error: 'Lowongan sudah ditutup.' });
    const r = await fetch(`${url}/rest/v1/applications`, {
      method: 'POST',
      headers,
      body: JSON.stringify({
        job_id,
        name: name.trim(),
        email: email.trim().toLowerCase(),
        cv_url: cv_url.trim(),
        consent,
      }),
    });
    if (r.ok) return res.status(200).json({ ok: true });
    console.error('simpan lamaran gagal', r.status, await r.text());
    return res.status(r.status === 409 ? 409 : 400).json({
      error: r.status === 409 ? 'Email ini sudah melamar posisi ini.' : 'Data ditolak.',
    });
  } catch (e) {
    console.error('apply error', e);
    return res.status(502).json({ error: 'Gagal mengirim, coba lagi.' });
  }
}
