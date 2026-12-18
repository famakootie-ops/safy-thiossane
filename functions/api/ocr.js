// Cloudflare Pages Function : POST /api/ocr
// Vérifie que l'utilisatrice est connectée (Supabase), puis envoie la photo à Claude.
// Variables à définir dans Cloudflare : SUPABASE_URL, SUPABASE_ANON_KEY, ANTHROPIC_API_KEY, (option) OCR_MODEL
const json = (o, status = 200) => new Response(JSON.stringify(o), { status, headers: { 'Content-Type': 'application/json' } });

export async function onRequestPost({ request, env }) {
  const token = (request.headers.get('Authorization') || '').replace(/^Bearer\s+/i, '');
  if (!token) return json({ error: 'Non connectée' }, 401);
  const u = await fetch(`${env.SUPABASE_URL}/auth/v1/user`, { headers: { Authorization: `Bearer ${token}`, apikey: env.SUPABASE_ANON_KEY } });
  if (!u.ok) return json({ error: 'Session expirée : reconnectez-vous' }, 401);

  let body;
  try { body = await request.json(); } catch { return json({ error: 'Requête invalide' }, 400); }
  const { image, mediaType = 'image/jpeg', prompt } = body || {};
  if (!image || typeof image !== 'string' || image.length > 7_000_000) return json({ error: 'Photo manquante ou trop lourde' }, 400);
  if (!prompt || typeof prompt !== 'string' || prompt.length > 12000) return json({ error: 'Requête invalide' }, 400);
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(mediaType)) return json({ error: 'Format de photo non pris en charge' }, 400);
  if (!env.ANTHROPIC_API_KEY) return json({ error: 'Lecture automatique pas encore activée : saisie manuelle' }, 503);

  const r = await fetch('https://api.anthropic.com/v1/messages', {
    method: 'POST',
    headers: { 'x-api-key': env.ANTHROPIC_API_KEY, 'anthropic-version': '2023-06-01', 'content-type': 'application/json' },
    body: JSON.stringify({
      model: env.OCR_MODEL || 'claude-sonnet-5-5',
      max_tokens: 2500,
      messages: [{ role: 'user', content: [
        { type: 'image', source: { type: 'base64', media_type: mediaType, data: image } },
        { type: 'text', text: prompt },
      ] }],
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) {
    const msg = j?.error?.message || '';
    const credit = /credit|balance|billing/i.test(msg);
    return json({ error: credit ? 'Crédit de lecture épuisé : prévenez Fama (saisie manuelle en attendant)' : 'Lecture impossible : saisie manuelle' }, 502);
  }
  const text = (j.content || []).filter(c => c.type === 'text').map(c => c.text).join('\n');
  return json({ text });
}
