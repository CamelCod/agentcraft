// Cloudflare Pages Function: POST /api/enquiry
// Records each website enquiry. Nothing here sends email or messages on its own.
//
// Bindings and variables to set in the Cloudflare Pages project (placeholders, not yet configured):
//   ENQUIRIES            KV namespace binding. Each enquiry is stored as one JSON record.
//   ENQUIRY_FORWARD_URL  Optional. HTTPS endpoint that should also receive each enquiry
//                        (for example a mail or CRM webhook). DESTINATION NOT YET DECIDED.
//   ALLOWED_ORIGIN       Optional. Origin allowed to post, e.g. https://agentcraftconsultancy.com
//
// If neither ENQUIRIES nor ENQUIRY_FORWARD_URL is set, the function answers 503 and the page
// offers the visitor an email fallback, so no enquiry is silently lost.

const FIELDS = {
  name: 120, company: 160, email: 160, phone: 40, role: 120, projectType: 60, emirate: 40,
  area: 20, neededBy: 20, stage: 60, message: 4000, marketingConsent: 3, page: 200,
  utm_source: 100, utm_medium: 100, utm_campaign: 100,
};

const json = (body, status = 200, headers = {}) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json', ...headers } });

export async function onRequestPost({ request, env }) {
  const origin = request.headers.get('Origin') || '';
  if (env.ALLOWED_ORIGIN && origin && origin !== env.ALLOWED_ORIGIN) return json({ ok: false, error: 'origin' }, 403);

  let input;
  try { input = await request.json(); } catch { return json({ ok: false, error: 'bad request' }, 400); }
  if (input.website) return json({ ok: true, id: 'thanks' }); // honeypot filled: quietly drop

  const rec = {};
  for (const [k, max] of Object.entries(FIELDS)) {
    if (input[k] != null) rec[k] = String(input[k]).trim().slice(0, max);
  }
  if (!rec.name || !rec.company || !rec.message || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(rec.email || '')) {
    return json({ ok: false, error: 'missing fields' }, 422);
  }
  rec.marketingConsent = rec.marketingConsent === 'yes' ? 'yes' : 'no';

  const now = new Date();
  const id = 'AC-' + now.toISOString().slice(0, 10).replace(/-/g, '') + '-' + crypto.randomUUID().slice(0, 6).toUpperCase();
  const record = { id, receivedAt: now.toISOString(), ...rec, status: 'new' };

  if (!env.ENQUIRIES && !env.ENQUIRY_FORWARD_URL) return json({ ok: false, error: 'not configured' }, 503);

  let stored = false;
  if (env.ENQUIRIES) {
    await env.ENQUIRIES.put('enquiry:' + record.receivedAt + ':' + id, JSON.stringify(record));
    stored = true;
  }
  if (env.ENQUIRY_FORWARD_URL) {
    try {
      const r = await fetch(env.ENQUIRY_FORWARD_URL, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(record) });
      stored = stored || r.ok;
    } catch { /* keep the KV copy if there is one */ }
  }
  return stored ? json({ ok: true, id }) : json({ ok: false, error: 'not recorded' }, 502);
}

