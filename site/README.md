# Agent Craft website (staging rebuild)

A new build of agentcraftconsultancy.com, started from the current homepage. It lives in its own folder and does not change the existing `website/` blog, its GitHub Pages workflow, `wrangler.toml` at the repo root, DNS or Cloudflare settings.

## Build

```bash
cd site
npm install
npm run build        # staging: every page noindex, robots.txt blocks crawling, draft posts shown with a banner
npm run build:prod   # production: indexable, only approved/published posts
npm run preview      # serve dist/ locally
```

Output goes to `site/dist/`. Deploy target is a Cloudflare Pages project (`site/wrangler.toml`), which is not connected yet.

## What is where

| Path | What |
|---|---|
| `site.config.json` | Phone, email, licence, enquiry endpoint, WhatsApp number (empty until validated) |
| `src/layout.html` | Shared head (title, description, canonical, Open Graph, Twitter), header, footer |
| `src/pages/` | Home, MEP for buildings, About and founder, Privacy, Terms, 404 |
| `src/contact.html` | Enquiry form section used on the home page |
| `content/faq.mjs` | Services FAQ, used for `/faq/` and its FAQPage structured data |
| `content/blog/*.md` | One Markdown file per post. Copy `_template.md`. Files starting with `_` are ignored |
| `functions/api/enquiry.js` | Cloudflare Pages Function that records each enquiry |
| `build.mjs` | Builds pages, blog, `sitemap.xml`, `robots.txt` and `_headers` |

## Blog workflow

1. Copy `content/blog/_template.md` to `content/blog/<slug>.md` and write the post.
2. Keep `status: draft` or `review` until the founder approves it. Drafts appear only in staging builds, marked as drafts.
3. On approval set `status: approved` (or `published`) and fill `published_date`. The internal section below the "internal" comment is stripped from the built page.

## Enquiries

The form posts JSON to `/api/enquiry`. The function validates the fields, drops honeypot spam and stores each enquiry as one record in a KV namespace bound as `ENQUIRIES`. It can also forward each record to `ENQUIRY_FORWARD_URL`. **Where enquiries should go is not decided yet**, so neither is configured. Until one is, the function answers 503 and the page offers the visitor an email fallback, so nothing is lost silently.

## Placeholders to settle before release

- Enquiry destination (KV binding and/or forward URL)
- WhatsApp number (`whatsappNumber` in `site.config.json`; hidden while empty)
- Founder background, photo and LinkedIn link on `/about/`
- Privacy notice and terms: drafts for legal review
- First approved blog post (the placeholder post is never built for production)
