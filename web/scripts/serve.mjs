#!/usr/bin/env node
/**
 * Previews the published site exactly as GitHub Pages serves it:
 * static files from the repository root, unknown paths falling back to the
 * app via 404.html (which the client uses to restore the deep link).
 *
 *   node scripts/serve.mjs [port]
 */
import { createServer } from 'node:http'
import { existsSync, readFileSync, statSync } from 'node:fs'
import { extname, join, normalize, resolve, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const root = resolve(here, '../..')
const port = Number(process.argv[2] || process.env.PORT || 4180)

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.glb': 'model/gltf-binary',
  '.wasm': 'application/wasm',
  '.md': 'text/markdown; charset=utf-8',
}

const server = createServer((req, res) => {
  const url = decodeURIComponent((req.url || '/').split('?')[0])
  let file = join(root, normalize(url).replace(/^(\.\.[/\\])+/, ''))
  if (!file.startsWith(root)) {
    res.writeHead(403).end('Forbidden')
    return
  }
  if (existsSync(file) && statSync(file).isDirectory()) {
    file = join(file, 'index.html')
  }
  const missing = !existsSync(file) || statSync(file).isDirectory()
  const target = missing ? join(root, '404.html') : file
  if (!existsSync(target)) {
    res.writeHead(404, { 'content-type': 'text/plain' }).end('Not found')
    return
  }
  const body = readFileSync(target)
  res.writeHead(missing ? 404 : 200, {
    'content-type': TYPES[extname(target)] || 'application/octet-stream',
    'cache-control': 'no-store',
    'service-worker-allowed': '/',
  })
  res.end(body)
})

server.listen(port, '0.0.0.0', () => {
  console.log(`OFFICIAL XANDY — preview of the published site on http://0.0.0.0:${port}`)
})
