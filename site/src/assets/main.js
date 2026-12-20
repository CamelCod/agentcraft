(() => {
  const S = window.SITE || {};
  const yr = document.getElementById('yr');
  if (yr) yr.textContent = String(new Date().getFullYear());

  // WhatsApp stays hidden until a validated number is set in site.config.json.
  const wa = (S.whatsappNumber || '').replace(/\D/g, '');
  if (wa) {
    document.querySelectorAll('[data-wa]').forEach(el => { el.hidden = false; });
    document.querySelectorAll('[data-wa-link]').forEach(a => {
      a.href = 'https://wa.me/' + wa; a.textContent = '+' + wa; a.rel = 'noopener';
    });
  }

  const f = document.getElementById('enquiry');
  if (!f) return;
  const out = document.getElementById('out');
  const btn = f.querySelector('button[type=submit]');

  const mailtoFallback = data => {
    const body = [data.message, '', 'Project type: ' + data.projectType,
      data.emirate && 'Emirate: ' + data.emirate, data.area && 'Area (sq ft): ' + data.area,
      data.stage && 'Stage: ' + data.stage, data.neededBy && 'Needed by: ' + data.neededBy, '',
      'From: ' + data.name + (data.company ? ', ' + data.company : ''),
      data.role && 'Role: ' + data.role, 'Email: ' + data.email, data.phone && 'Phone: ' + data.phone
    ].filter(Boolean).join('\n');
    return 'mailto:' + S.email + '?subject=' + encodeURIComponent('Scope enquiry: ' + data.projectType) +
      '&body=' + encodeURIComponent(body);
  };

  f.addEventListener('submit', async e => {
    e.preventDefault();
    out.className = '';
    const data = Object.fromEntries(new FormData(f).entries());
    for (const k in data) data[k] = String(data[k]).trim();
    if (!data.name || !data.company || !data.message || !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(data.email)) {
      out.textContent = 'Please add your name, company, a valid work email and a short description of the work.';
      return;
    }
    data.page = location.pathname;
    const p = new URLSearchParams(location.search);
    ['utm_source', 'utm_medium', 'utm_campaign'].forEach(k => { if (p.get(k)) data[k] = p.get(k); });
    btn.disabled = true; out.textContent = 'Sending…';
    try {
      const r = await fetch(S.enquiryEndpoint, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data) });
      const j = await r.json().catch(() => ({}));
      if (!r.ok || !j.ok) throw new Error(j.error || 'not recorded');
      f.reset(); out.className = 'ok';
      out.textContent = 'Thank you. Your enquiry is recorded (reference ' + j.id + '). We will reply by email.';
    } catch (err) {
      out.innerHTML = '';
      out.append('We could not send the form just now. ');
      const a = document.createElement('a'); a.href = mailtoFallback(data); a.textContent = 'Email it to ' + S.email;
      out.append(a, ' or call ' + S.phoneDisplay + '.');
    } finally { btn.disabled = false; }
  });
})();
