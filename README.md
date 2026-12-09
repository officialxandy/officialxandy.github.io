# OFFICIAL XANDY

**Francis Chinonso Ikedinobi — officialxandy.github.io**

A personal digital exhibition: a curved 3D gallery of original project artworks, an editorial
story, a press archive and a set of working projects. Built with React + TypeScript + CSS 3D
transforms, and deployed to GitHub Pages (with a Netlify/Vercel config included).

---

## 1. What this is

- **The curved gallery** — the signature experience. Seven framed artworks hang on a panoramic
  wall: each frame is a real 3D plane on an arc, projected through one shared perspective, so the
  recession you see is geometry rather than a scale trick. Drag, scroll, swipe, click a frame or
  use the arrow keys; the selected work is lit and centred, and opens its own exhibition page.
- **Project pages** — large artwork on the left, title, category, status, description, development
  story, stack and live links on the right, with clearly stated statuses.
- **My story** — an editorial biography with a visual timeline of verifiable moments only.
- **The creative archive** — folklore pieces, visual studies and sound; a gallery built to grow.
- **Press** — Neusroom and The Nations News, with real headlines, dates, authors and links.
- **Contact** — a working form (FormSubmit, no backend), email, and social placeholders that never
  guess a URL.

Nothing on the site is invented: no fake screenshots, statistics, awards or dates. Works in
progress say so.

---

## 2. Repository layout

```
├── index.html                 # built site entry (GitHub Pages serves this)
├── 404.html                   # bounces deep links back into the app
├── assets/                    # built JS, CSS, fonts, artwork, og image…
├── sitemap.xml · robots.txt   # SEO
├── licenses/                  # SIL OFL licenses for the self-hosted typefaces
├── xandy-drive/               # standalone Three.js experiment (unchanged, kept)
├── pine-clothings/            # standalone concept storefront (unchanged, kept)
├── tesla-roadster/            # standalone concept page (unchanged, kept)
└── web/                       # the source project
    ├── src/
    │   ├── data/site.ts       # ← ALL CONTENT LIVES HERE
    │   ├── components/        # Gallery, chrome, primitives, curtain
    │   ├── pages/             # Home, About, Gallery, Detail, Archive, Press, Projects, Contact, 404
    │   ├── styles/            # tokens, base, fonts, app
    │   └── assets/            # portraits, covers, thumbnails (WebP)
    ├── design/                # the artwork pipeline (SVG → Chromium → WebP)
    ├── public/                # favicon, manifest, sitemap, robots, og image
    └── scripts/publish.mjs    # builds and publishes to the repository root
```

The repository root is what GitHub Pages serves. `web/` is the source; the publish script keeps the
root in sync.

---

## 3. Run it locally

```bash
cd web
npm install
npm run dev          # http://localhost:5173
```

Build and preview the production bundle:

```bash
cd web
npm run build
npm run preview      # http://localhost:4173
```

---

## 4. Updating content

Everything editable is in **`web/src/data/site.ts`**.

| What | Where |
| --- | --- |
| Name, email, tagline, location | `SITE` |
| Projects on the curved wall and in the index | `PROJECTS` (add `featured: true` to hang it in the gallery) |
| Creative archive pieces | `ARCHIVE` |
| Press clippings | `PRESS` |
| Social links | `SOCIALS` — leave `href: ''` for “profile link pending”; fill it in when you have the exact URL |
| Timeline | `TIMELINE` |
| Headline stats on the projects page | `STATS` |

Adding a project needs **one entry** in `PROJECTS` plus a cover artwork file. The gallery, the
catalogue, the project index and the detail page are all generated from it. No layout work.

### Replacing the portrait

The site ships with the provided portrait as an **honest placeholder**, labelled as such on the home
page and on the About page. Replace either file and the whole site updates:

- `web/src/assets/portrait-square.jpg` — square crop used on the home page and About page
- `web/public/assets/og-image.jpg` — social sharing card (optional)

### Adding a cover artwork

```bash
cd web
npm run artwork -- <name>      # renders design/artworks.mjs entry → dist images
```

Artwork is produced by `web/design/artworks.mjs` (original SVG compositions using the site's
typefaces), rendered by `design/render.mjs` through headless Chromium, then exported to
`src/assets/artwork/` and `src/assets/thumbs/`. To add a new piece, write a function in
`artworks.mjs`, add it to the `ARTWORKS` map, render, and reference the file name in the project's
`artwork` / `thumb` fields.

---

## 5. Deploying

### GitHub Pages (the live setup for this repo)

Pages is configured to serve the **`main` branch, `/` (root)**. So:

```bash
cd web
npm run publish       # builds and copies dist/ into the repository root
cd ..
git add -A && git commit -m "Site: <what changed>" && git push origin main
```

`npm run publish -- --no-build` republishes without rebuilding. The script only replaces the
files it generated before: it never touches `xandy-drive/`, `pine-clothings/`, `tesla-roadster/`,
`web/`, `README.md`, `.gitignore` or repository metadata.

`index.html` includes GitHub Pages' SPA fallback, and `404.html` sends unknown paths back into the
app — so `/gallery/xandycore` and `/archive/ozidi-saga` work as direct links.

### Netlify / Vercel

`netlify.toml` and `vercel.json` are included:

- Netlify: base `web`, publish `web/dist`, SPA redirect.
- Vercel: import this repository with **no build command and no output directory** — the root
  `vercel.json` serves the committed build as static files and rewrites app routes. A `web/`
  project (root `web`, output `dist`) also works.

---

## 6. Design notes

- **Palette** — pale lavender-grey rooms (`#eae6ee`), warm white mounts (`#f6f4f0`), ivory, charcoal
  (`#1b1e1d`), muted grey, and one quiet green (`#4f6b58`). Clay appears only on living things.
- **Type** — Instrument Sans (variable, 400–700, condensed axis for labels) and Instrument Serif for
  editorial italics. Both self-hosted and subset; OFL licensed in `licenses/`.
- **Motion** — one shared IntersectionObserver for reveals, a single transition curve family, no
  animation libraries. Every effect respects `prefers-reduced-motion`.
- **Accessibility** — semantic landmarks, skip link, visible focus states, labelled controls, the
  gallery exposed as a carousel with tab-style navigation, keyboard support (←/→, Home, End) and
  honest alt text. No cookies, no analytics, no tracking.

---

## 7. Credits and honesty

- Artwork, copy and code: Francis Chinonso Ikedinobi (OFFICIAL XANDY).
- The portrait is a placeholder until a real photograph is supplied.
- Press imagery is not reproduced; the site shows its own original covers and says so.
- `xandy-drive/` uses three.js, PeerJS and a model credited in its own README; `pine-clothings/`
  and `tesla-roadster/` are concept pages with their own attribution notes. They are unchanged.

© OFFICIAL XANDY — Francis Chinonso Ikedinobi.
