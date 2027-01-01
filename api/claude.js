const hits = new Map(); // per instance only

// Hanya anggota tim (tabel team_members) yang boleh memakai AI
async function isTeam(req) {
  const url = process.env.VITE_SUPABASE_URL, key = process.env.VITE_SUPABASE_ANON_KEY;
  const auth = req.headers.authorization || '';
  if (!url || !key || !auth.startsWith('Bearer ')) return false;
  try {
    const r = await fetch(`${url}/rest/v1/rpc/is_member`, { method: 'POST', headers: { apikey: key, Authorization: auth, 'Content-Type': 'application/json' }, body: '{}' });
    return r.ok && (await r.json()) === true;
  } catch { return false; }
}

export default async function handler(req, res) {
  const ip = String(req.headers['x-forwarded-for'] || 'unknown').split(',')[0];
  const recent = (hits.get(ip) || []).filter(t => Date.now() - t < 60000);
  if (recent.length >= 10) { console.warn('rate limit', ip); return res.status(429).json({ content: [{ text: 'Terlalu banyak permintaan. Coba lagi sebentar.' }] }); }
  hits.set(ip, [...recent, Date.now()]);
  if (req.method !== 'POST') return res.status(405).json({ error: 'Method not allowed' });

  if (!(await isTeam(req))) { console.warn('AI ditolak: bukan anggota tim'); return res.status(200).json({ content: [{ text: 'Fitur AI khusus tim. Masuk dulu lewat menu Lowongan.' }] }); }
  const userPrompt = req.body?.messages?.[0]?.content;
  if (typeof userPrompt !== 'string' || !userPrompt || userPrompt.length > 20000) return res.status(400).json({ error: 'Invalid prompt' });
  const apiKey = process.env.GEMINI_API_KEY;

  async function callGemini(modelName) {
    const resp = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/models/${modelName}:generateContent?key=${apiKey}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ contents: [{ parts: [{ text: userPrompt }] }] }),
      }
    );
    return resp;
  }

  try {
    // Ubah ke model versi terbaru yang aktif saat ini
    let response = await callGemini("gemini-2.5-flash");
    let data = await response.json();

    // Kalau Flash gagal, fallback ke versi Pro terbaru
    if (!response.ok && data.error?.message?.includes("not found")) {
      response = await callGemini("gemini-2.5-pro");
      data = await response.json();
    }

    if (!response.ok) {
      return res.status(200).json({ content: [{ text: `Google Error: ${data.error?.message}` }] });
    }

    const aiText = data.candidates?.[0]?.content?.parts?.[0]?.text;
    res.status(200).json({ content: [{ text: aiText || "Respon AI kosong." }] });

  } catch (error) {
    res.status(200).json({ content: [{ text: `System Error: ${error.message}` }] });
  }
}
