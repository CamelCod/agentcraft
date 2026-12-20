// Static build for the Agent Craft site. Run: npm run build (staging) or npm run build:prod.
// Staging builds are noindex everywhere and include draft posts with a draft banner.
// Production builds include only posts with status "approved" or "published".
import fs from 'node:fs';
import path from 'node:path';
import { marked } from 'marked';
import { faq } from './content/faq.mjs';

const ROOT = path.dirname(new URL(import.meta.url).pathname);
const OUT = path.join(ROOT, 'dist');
const cfg = JSON.parse(fs.readFileSync(path.join(ROOT, 'site.config.json'), 'utf8'));
const PROD = process.env.SITE_ENV === 'production';
const read = p => fs.readFileSync(path.join(ROOT, p), 'utf8');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fill = (tpl, vars) => tpl.replace(/\{\{(\w+)\}\}/g, (m, k) => (k in vars ? vars[k] : m));

const layout = read('src/layout.html');
const contactSection = fill(read('src/contact.html'), cfg);
const org = {
  '@context': 'https://schema.org', '@type': 'ProfessionalService', name: cfg.siteName, legalName: cfg.legalName,
  url: cfg.baseUrl + '/', telephone: cfg.phoneDisplay, email: cfg.email,
  address: { '@type': 'PostalAddress', addressLocality: 'Abu Dhabi', addressCountry: 'AE' },
  areaServed: 'AE',
};
const ld = o => `<script type="application/ld+json">${JSON.stringify(o)}</script>`;

const sitemap = [];
function writePage({ url, title, description, body, noindex = false, ogType = 'website', jsonld = [] }) {
  const robots = !PROD || noindex ? 'noindex, nofollow' : 'index, follow';
  const html = fill(layout, {
    ...cfg, title: esc(title), description: esc(description), robots, ogType,
    canonical: cfg.baseUrl + url, body: fill(body, { ...cfg, contactSection }),
    jsonld: jsonld.map(ld).join('\n'),
    stagingBar: PROD ? '' : '<div class="staging">Staging preview, not the live site. Marked items need confirmation before release.</div>',
    siteJson: JSON.stringify({ email: cfg.email, phoneDisplay: cfg.phoneDisplay, whatsappNumber: cfg.whatsappNumber, enquiryEndpoint: cfg.enquiryEndpoint }),
  });
  const file = url === '/404.html' ? path.join(OUT, '404.html') : path.join(OUT, url, 'index.html');
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, html);
  if (!noindex && url !== '/404.html') sitemap.push(url);
}

fs.rmSync(OUT, { recursive: true, force: true });
fs.cpSync(path.join(ROOT, 'src/assets'), path.join(OUT, 'assets'), { recursive: true });

// ---- Static pages ----
const pages = [
  { url: '/', src: 'index.html', title: 'MEP Production Support for UAE Buildings | Agent Craft',
    description: 'MEP drawings and project coordination for UAE engineering consultancies and contractors, returned under your title block for your review. Abu Dhabi based.', jsonld: [org] },
  { url: '/services/mep-for-buildings/', src: 'services/mep-for-buildings.html', title: 'MEP Production Support for Buildings in the UAE | Agent Craft',
    description: 'What an outsourced MEP production package for a UAE building can include, the formats we work in and what we need to give you a scoped quotation.',
    jsonld: [{ '@context': 'https://schema.org', '@type': 'Service', name: 'MEP production support for buildings', serviceType: 'MEP drawing production support', areaServed: 'AE', provider: { '@type': 'Organization', name: cfg.siteName, url: cfg.baseUrl + '/' } }] },
  { url: '/about/', src: 'about.html', title: 'About Agent Craft and Its Founder | Agent Craft',
    description: 'Agent Craft is an Abu Dhabi project management practice supporting UAE consultancies and contractors on MEP work for buildings. Meet the founder.', jsonld: [org] },
  { url: '/privacy/', src: 'privacy.html', title: 'Privacy Notice | Agent Craft', description: 'How Agent Craft handles the details you send through this website.', noindex: true },
  { url: '/terms/', src: 'terms.html', title: 'Website Terms of Use | Agent Craft', description: 'Terms for using the Agent Craft website.', noindex: true },
  { url: '/404.html', src: '404.html', title: 'Page Not Found | Agent Craft', description: 'This page could not be found.', noindex: true },
];
for (const p of pages) writePage({ ...p, body: read('src/pages/' + p.src) });

// ---- FAQ (HTML and FAQPage structured data from one source) ----
const faqHtml = `<section class="band"><div class="wrap prose faq"><h1>Frequently asked questions</h1>
<p class="lead" style="font-size:18px;color:var(--mut);margin-bottom:24px">How MEP production support works with Agent Craft, who is responsible for what, and how to get a quotation.</p>
${faq.map(q => `<details><summary>${esc(q.q)}</summary>${marked.parse(q.a)}</details>`).join('\n')}
<div class="acts"><a class="btn p" href="/#contact">Send us a scope</a></div></div></section>`;
writePage({ url: '/faq/', title: 'MEP Production Support FAQ | Agent Craft',
  description: 'Answers on scope, responsibility, stamping, pricing, confidentiality and timing for MEP production support for UAE building projects.', body: faqHtml,
  jsonld: [{ '@context': 'https://schema.org', '@type': 'FAQPage', mainEntity: faq.map(q => ({ '@type': 'Question', name: q.q, acceptedAnswer: { '@type': 'Answer', text: marked.parse(q.a).replace(/<[^>]+>/g, '').trim() } })) }] });

// ---- Blog: one Markdown file per post in content/blog (files starting with _ are ignored) ----
function frontMatter(src) {
  const m = src.match(/^\\?---\s*\n([\s\S]*?)\n\\?---\s*\n/);
  if (!m) return [{}, src];
  const data = {};
  for (const line of m[1].split('\n')) {
    const kv = line.match(/^([a-z_]+):\s*(.*?)\s*(#.*)?$/);
    if (kv && kv[2] !== '') data[kv[1]] = kv[2].replace(/^"(.*)"$/, '$1');
  }
  return [data, src.slice(m[0].length)];
}
function publicBody(md) {
  const cut = md.search(/<!--\s*Everything below this line is internal/);
  if (cut >= 0) md = md.slice(0, cut).replace(/\n-{3,}\s*$/, '');
  return md.replace(/<!--[\s\S]*?-->/g, '').split('\n')
    .filter(l => !/^\s*\{[^}]*\}\s*$/.test(l))      // drop leftover {placeholder} lines
    .filter(l => !/^\*\{.*\}.*\*$/.test(l.trim()))   // drop template byline
    .join('\n').replace(/^#\s+.*\n/, '');            // H1 comes from the title field
}
const blogDir = path.join(ROOT, 'content/blog');
const posts = fs.readdirSync(blogDir).filter(f => f.endsWith('.md') && !f.startsWith('_')).map(f => {
  const [d, body] = frontMatter(fs.readFileSync(path.join(blogDir, f), 'utf8'));
  return { ...d, slug: d.slug || f.replace(/\.md$/, ''), body };
}).filter(p => p.status !== 'withdrawn' && (!PROD || ['approved', 'published'].includes(p.status)))
  .sort((a, b) => String(b.published_date || b.last_updated || '').localeCompare(String(a.published_date || a.last_updated || '')));

for (const p of posts) {
  const live = ['approved', 'published'].includes(p.status);
  const words = p.body.split(/\s+/).length;
  const byline = [p.author && !/^TBC/.test(p.author) ? esc(p.author) : null, p.published_date || null, Math.max(1, Math.round(words / 220)) + ' min read'].filter(Boolean).join(' · ');
  const body = `<section class="band"><article class="wrap prose">
${live ? '' : `<p class="draftnote"><b>Draft, not approved.</b> Status: ${esc(p.status || 'draft')}. This post is shown only in the staging preview and is left out of production builds.</p>`}
<h1>${esc(p.title)}</h1><p class="meta">${byline}</p>
${marked.parse(publicBody(p.body))}
<div class="acts" style="margin-top:32px"><a class="btn p" href="/#contact">Request a scoped quotation</a></div>
</article></section>`;
  writePage({ url: `/blog/${p.slug}/`, title: `${p.title} | Agent Craft`, description: p.meta_description || '', body, noindex: !live, ogType: 'article',
    jsonld: [{ '@context': 'https://schema.org', '@type': 'Article', headline: p.title, description: p.meta_description || '', datePublished: p.published_date || undefined, dateModified: p.last_updated || undefined, author: p.author && !/^TBC/.test(p.author) ? { '@type': 'Person', name: p.author } : undefined, publisher: { '@type': 'Organization', name: cfg.siteName }, mainEntityOfPage: cfg.baseUrl + `/blog/${p.slug}/` }] });
}
const list = posts.length
  ? posts.map(p => `<a href="/blog/${p.slug}/"><h3>${esc(p.title)}</h3><p>${esc(p.meta_description || '')}</p>${['approved', 'published'].includes(p.status) ? '' : '<p><span class="tbc">Draft</span></p>'}</a>`).join('\n')
  : '<p style="color:var(--mut)">Articles are on the way.</p>';
writePage({ url: '/blog/', title: 'Insights on MEP Production for UAE Buildings | Agent Craft',
  description: 'Practical articles for UAE engineering consultancies on scoping, coordinating and reviewing outsourced MEP production work.',
  body: `<section class="band"><div class="wrap"><h1 style="margin-bottom:12px">Insights</h1><p style="color:var(--mut);font-size:18px;margin-bottom:32px;max-width:40em">Practical notes for UAE consultancies on scoping, coordinating and reviewing MEP production work.</p><div class="cards">${list}</div></div></section>` });

// ---- robots.txt, sitemap.xml, _headers ----
fs.writeFileSync(path.join(OUT, 'robots.txt'), PROD
  ? `User-agent: *\nAllow: /\n\nSitemap: ${cfg.baseUrl}/sitemap.xml\n`
  : 'User-agent: *\nDisallow: /\n');
const today = new Date().toISOString().slice(0, 10);
fs.writeFileSync(path.join(OUT, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${sitemap.map(u => `  <url><loc>${cfg.baseUrl}${u}</loc><lastmod>${today}</lastmod></url>`).join('\n')}\n</urlset>\n`);
fs.writeFileSync(path.join(OUT, '_headers'), `/*\n  X-Content-Type-Options: nosniff\n  Referrer-Policy: strict-origin-when-cross-origin\n  Permissions-Policy: camera=(), microphone=(), geolocation=()\n${PROD ? '' : '  X-Robots-Tag: noindex, nofollow\n'}`);

console.log(`Built ${PROD ? 'production' : 'staging'} site: ${sitemap.length} indexable pages, ${posts.length} posts -> dist/`);
