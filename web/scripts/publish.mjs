#!/usr/bin/env node
/**
 * Publish the built site to the repository root, which is what GitHub Pages
 * serves (main / root, legacy builder).
 *
 *   npm run publish            # build + publish
 *   npm run publish -- --no-build
 *
 * The root index.html gets GitHub Pages' SPA fallback: the built copy of
 * 404.html is re-pointed at index.html with the missing path preserved, so
 * deep links such as /gallery/unicallife3d resolve to the React router.
 *
 * Directories that are separate experiences (xandy-drive, pine-clothings,
 * tesla-roadster) and repository metadata are never touched.
 */

import { execSync } from 'node:child_process'
import { cpSync, existsSync, readdirSync, readFileSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const webRoot = resolve(here, '..')
const repoRoot = resolve(webRoot, '..')
const dist = join(webRoot, 'dist')

const KEEP = new Set([
  'xandy-drive',
  'pine-clothings',
  'tesla-roadster',
  'web',
  'README.md',
  '.git',
  '.github',
  '.nojekyll',
  '.gitignore',
  'CNAME',
  'vercel.json',
  'netlify.toml',
])

if (!process.argv.includes('--no-build')) {
  console.log('› building…')
  execSync('npm run build', { cwd: webRoot, stdio: 'inherit' })
}

if (!existsSync(join(dist, 'index.html'))) {
  console.error('No dist/index.html — run the build first.')
  process.exit(1)
}

// 1. clear previously published site files from the root (keep standalone apps)
for (const entry of readdirSync(repoRoot)) {
  if (KEEP.has(entry)) continue
  rmSync(join(repoRoot, entry), { recursive: true, force: true })
}

// 2. copy the build
for (const entry of readdirSync(dist)) {
  cpSync(join(dist, entry), join(repoRoot, entry), { recursive: true })
}
if (!existsSync(join(repoRoot, '.nojekyll'))) writeFileSync(join(repoRoot, '.nojekyll'), '')

// 3. GitHub Pages SPA fallback inside index.html
const indexPath = join(repoRoot, 'index.html')
let html = readFileSync(indexPath, 'utf8')
const fallback = `<script>
  (function () {
    var l = window.location;
    if (l.search[1] === '/') {
      var decoded = l.search.slice(1).split('&').map(function (s) {
        return s.replace(/~and~/g, '&');
      }).join('?');
      window.history.replaceState(null, '', l.pathname.slice(0, -1) + decoded + l.hash);
    }
  })();
</script>`
html = html.replace('</head>', `${fallback}\n  </head>`)
writeFileSync(indexPath, html)

// 4. 404.html bounces unknown paths back into the app (SPA fallback for Pages)
const redirect = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <title>OFFICIAL XANDY</title>
    <meta name="robots" content="noindex">
    <script>
      sessionStorage.setItem('xandy:redirect', location.pathname + location.search + location.hash);
      location.replace('/');
    </script>
  </head>
  <body></body>
</html>
`
writeFileSync(join(repoRoot, '404.html'), redirect)

// 5. report
const total = (dir) =>
  readdirSync(dir, { withFileTypes: true }).reduce((sum, d) => {
    if (d.name === '.git') return sum
    const p = join(dir, d.name)
    return sum + (d.isDirectory() ? total(p) : statSync(p).size)
  }, 0)

console.log(`› published ${(total(repoRoot) / 1_000_000).toFixed(1)} MB to ${repoRoot}`)
