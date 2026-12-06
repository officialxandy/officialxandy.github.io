# OFFICIAL XANDY — Personal Portfolio

Premium redesign of the OFFICIAL XANDY personal brand site
**Francis Chinonso Ikedinobi · Official Xandy · officialxandy.github.io**

Built as a fast, dependency-free static site (semantic HTML + modern CSS + vanilla JS) so it runs
perfectly on GitHub Pages. No build step, no frameworks, no secrets in the frontend.

---

## 1. What's inside

```
official-xandy-portfolio/
├── index.html            # Home — hero, focus areas, featured project, innovations,
│                         #   XandyCore episodes, press strip, CTA
├── about.html            # Biography, portrait, capabilities, Skills & Technologies
├── projects.html         # UNICAL Life 3D, Zan D, Xandy 404 Bot, Xandy AI,
│                         #   XandyCore, this site — with honest statuses
├── media.html            # Media & Recognition — Neusroom feature + expandable log
├── journey.html          # Experience & Journey timeline (no invented dates)
├── contact.html          # Contact form (FormSubmit) + all verified channels
├── 404.html              # Custom not-found page (served automatically by GitHub Pages)
├── bot/                  # Telegram store bot — separate Vercel project, see bot/README.md
├── assets/
│   ├── css/style.css     # Design system (dark ink + ivory + champagne gold)
│   ├── js/main.js        # Nav, scroll progress, back-to-top, reveal-on-scroll, form UX
│   └── img/              # Optimized hero, portrait, OG image, app icons
├── favicon.svg           # Primary favicon (vector monogram)
├── favicon.ico           # Legacy multi-size fallback
├── site.webmanifest      # PWA/manifest metadata
├── robots.txt            # Crawl rules + sitemap reference
├── sitemap.xml           # All indexable pages
├── .nojekyll             # Serve files as-is on GitHub Pages
└── README.md             # This file
```

Original (pre-redesign) source is preserved, untouched, at **`/home/user/portfolio-backup/`**.

---

## 1b. The Telegram store bot (`bot/`)

A money-making bot that lives beside the site and deploys separately on Vercel: it sells
digital products inside Telegram, takes **Stars / Paystack / bank transfer**, delivers
instantly, and runs a **referral program**.

```bash
cd bot
node scripts/dev-server.js     # storefront :3000 · chat simulator :3000/simulator
npm test                       # 15 end-to-end flows
```

Full setup, pricing knobs and the go-live checklist live in **[`bot/README.md`](bot/README.md)**.
Nothing here changes the static site — GitHub Pages never serves `bot/`.

---

## 2. Run it locally

Any static server works. Pick one:

```bash
# Python (already installed on most systems)
cd official-xandy-portfolio
python3 -m http.server 8080
# → http://127.0.0.1:8080

# or Node
npx serve .
```

Then open the site in a browser. Test every page: Home, About, Projects, Media, Journey, Contact, and a
deliberately wrong URL (e.g. `/nope.html`) to see the custom 404.

---

## 3. Deploy to GitHub Pages (when YOU approve)

Nothing has been pushed. Your live site at https://officialxandy.github.io is untouched.

When you're happy with the result, deployment looks like this:

1. Clone your existing repo locally (it already backs the live site):
   ```bash
   git clone https://github.com/officialxandy/officialxandy.github.io.git
   cd officialxandy.github.io
   ```
2. Copy the **new** files in, replacing the old ones **but keeping the repository** (never delete `.git`):
   ```bash
   # from the backup folder, keep originals if you want history — Git already keeps them
   rsync -av --exclude='.git' /path/to/official-xandy-portfolio/ ./
   ```
   This replaces `index.html`, `about.html`, the CSS/JS and images, and adds the new pages and SEO files.
   The legacy files `hark.css`, `hark-hero.css`, `site.css`, `hark.js` are no longer referenced — delete
   them only after you confirm the new site works, e.g.:
   ```bash
   git rm hark.css hark-hero.css site.css hark.js
   ```
3. Commit and push:
   ```bash
   git add -A
   git commit -m "Redesign: premium OFFICIAL XANDY portfolio"
   git push origin main
   ```
4. GitHub → **Settings → Pages** → ensure source is "Deploy from a branch", branch `main`, folder `/ (root)`.
   Jekyll is bypassed via `.nojekyll`. Deploys in ~1 minute.
5. Hard-refresh https://officialxandy.github.io (Ctrl/Cmd + Shift + R).

**Rollback:** `git revert` the commit, or restore any file from `/home/user/portfolio-backup/`.

---

## 4. Post-deploy checklist

- [ ] https://officialxandy.github.io loads with the new design (all 6 pages + 404)
- [ ] **Contact form:** submit a real test message. FormSubmit emails you an *activation*
      link the first time — click it. After that, every form message lands in
      francischinonso2009@gmail.com. (Until activated, the site falls back gracefully to
      "use email directly".)
- [ ] Google Search Console: property `officialxandy.github.io` is already verified
      (the verification meta tag was carried over). Submit `sitemap.xml` and request indexing
      for the homepage.
- [ ] Verify Open Graph cards with the Facebook Sharing Debugger / opengraph.xyz
- [ ] Lighthouse pass (Performance / SEO / Accessibility / Best Practices)

**Honest SEO note:** metadata, Person schema (JSON-LD), canonical URLs, sitemap and sameAs links are
all implemented — they make the site legible to search engines. No one can or should promise a specific
ranking or a Google Knowledge Panel; those are Google's decisions, driven by coverage, links and
notability over time. What you control — technical excellence and consistent identity — is done.

---

## 5. Editing guide (no build step needed)

- **Add a press mention:** open `media.html`, find the `<div class="card press-card reveal">…</div>`
  block, duplicate it, and replace outlet, date, author, headline, quote, tags and the Neusroom-style
  link. Add it inside the `#press` section. Done.
- **Mark a series complete** (e.g. Emere finishes): in `media.html` and `index.html` change that
  `.pill--wip` chip to `.pill--done` / text "Complete".
- **Add a project:** duplicate a `.project-card` block in `projects.html`; swap the inline SVG cover,
  name, status, description, tags and link. Keep the honesty rule: no live link until it exists.
- **Update the footer year / back-to-top / nav:** handled automatically by `assets/js/main.js`.
- **Change colors/typography:** everything lives in the token block at the top of `assets/css/style.css`.

---

## 6. The contact form — how it works, no backend, no keys

- **Delivery:** [FormSubmit](https://formsubmit.co/) — a free relay that POSTs the form and emails it
  to francischinonso2009@gmail.com. **No API keys are in the code** and no paid plan is required.
- **Spam protection:** hidden `_honey` honeypot field + client-side validation (name ≥ 2 chars,
  email pattern, message ≥ 20 chars). Bots that fill hidden fields are silently dropped.
- **UX states:** loading (button becomes "Sending…"), success (inline green confirmation, form resets),
  error (inline red notice with a mailto fallback). Without JavaScript, the form still submits natively
  and FormSubmit shows its own thank-you page — the site never breaks.
- **Privacy:** no cookies, no fingerprinting, no trackers anywhere on the site.

---

## 7. Optional: privacy-conscious analytics (off by default)

If you want visitor numbers later, use something cookieless. Example — [GoatCounter](https://www.goatcounter.com/)
(free for personal sites): create an account, then paste this before `</body>` on each page:

```html
<script data-goatcounter="https://YOURCODE.goatcounter.com/count" async src="//gc.zgo.at/count.js"></script>
```

(Or Plausible / Cloudflare Web Analytics — all work without cookie banners.)
Replace `YOURCODE` with your own; do not commit someone else's ID.

---

## 8. What was preserved vs. improved vs. NOT invented

**Preserved (from the live site / public sources):**
- All identity & contact info: name, email, location (Calabar), Ora-Eri/Anambra origin, Pure Chemistry at UNICAL
- All social URLs: GitHub, YouTube @xandy_core, TikTok @official_xandy, Telegram @official_xandy, Facebook page
- UNICAL Life 3D (live link), XandyCore (series list + status), the Sikan finale episode links, the email CTA
- The Google site-verification meta tag, hero artwork, portrait, and the existing About narrative
- Footer back-navigation spirit (kept as quick links + back-to-top button)

**Improved:** information architecture (multi-page), design system, performance (images 1.6 MB → ~170 KB),
accessibility (skip link, ARIA, focus styles, reduced-motion), SEO (canonical, OG/Twitter cards,
JSON-LD Person/WebSite/ItemList/NewsArticle, sitemap, robots, manifest), contact UX (real form),
404 page, honest project statuses.

**Deliberately NOT invented** (per your brief):
- No dates for UNICAL Life 3D's launch (not publicly verifiable → undated)
- No tech-stack claims beyond what's public (e.g. no "Three.js" claim for the game)
- No live/source links for Zan D, Xandy 404 Bot, Xandy AI (not public yet → marked "coming soon")
- No WhatsApp link (no public number on file)
- No fake awards, press logos, partnerships or follower counts

---

## 9. Still needed from you (to finish the loop)

1. **WhatsApp number** (if you want a `wa.me` button) — or approve keeping email-only contact.
2. **One click:** the FormSubmit activation email after your first form submission.
3. **Repo/demo URLs** for Zan D, Xandy 404 Bot and Xandy AI when they go public.
4. **Real screenshots** for the three AI projects (current covers are tasteful generative placeholders).
5. **A better portrait** (even a phone shot in soft natural light, plain background) — the current
   one works, but a pro headshot would complete the "established entrepreneur" read.
6. **Your call** on adding analytics (see §7) — otherwise the site ships tracker-free.
7. **Approval to deploy** (§3) — I will not push anything without your go-ahead.

---

## 10. Image credits & licensing

All XandyCore artwork (including `assets/img/hero.jpg`) is your own AI-generated series artwork,
reused here with your existing usage. Portrait `assets/img/portrait.jpg` is your existing public site photo.
If any artwork predates your rights to it, swap the file — same filename, same layout.

© OFFICIAL XANDY — Francis Chinonso Ikedinobi. All rights reserved.
