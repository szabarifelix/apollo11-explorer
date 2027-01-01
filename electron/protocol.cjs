const { readFile } = require('node:fs/promises')
const path = require('node:path')

const origin = 'apollo://explorer/'
const root = path.join(__dirname, '..', 'dist')
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css',
  '.js': 'text/javascript',
  '.json': 'application/json',
  '.wasm': 'application/wasm',
  '.bin': 'application/octet-stream',
  '.woff2': 'font/woff2',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.txt': 'text/plain; charset=utf-8',
  '.gz': 'application/gzip',
  '': 'text/plain; charset=utf-8', // yaagc/COPYING
}

const policy = [
  "default-src 'none'", "script-src 'self' 'wasm-unsafe-eval'",
  "style-src 'self' 'unsafe-inline'", "font-src 'self'", "img-src 'self' data:",
  "worker-src 'self'", "connect-src 'self'", "base-uri 'none'", "frame-ancestors 'none'",
].join('; ')

async function serve(request) {
  const url = new URL(request.url)
  if (request.method !== 'GET' || !url.href.startsWith(origin)) return new Response(null, { status: 403 })
  // Only serve the flat directories Vite emits. Encoded separators, dot
  // segments, alternate hosts and paths into the rest of the app are invalid.
  const file = url.pathname.slice(1) || 'index.html'
  if (file !== 'index.html' && !/^(assets|images|notices|yaagc)\/[\w-][\w.-]*$/.test(file)) {
    return new Response(null, { status: 404 })
  }
  try {
    const data = await readFile(path.join(root, file))
    return new Response(data, { headers: {
      'Content-Type': types[path.extname(file)] ?? 'application/octet-stream',
      'Content-Security-Policy': policy,
      'X-Content-Type-Options': 'nosniff',
      'X-DNS-Prefetch-Control': 'off',
    } })
  } catch (error) {
    return new Response(null, { status: error.code === 'ENOENT' ? 404 : 500 })
  }
}

module.exports = { origin, serve }
