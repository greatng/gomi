import { createReadStream } from 'node:fs'
import { realpath, stat } from 'node:fs/promises'
import path from 'node:path'
import { pipeline } from 'node:stream/promises'

const mime = new Map([
  ['.html', 'text/html; charset=utf-8'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.css', 'text/css; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.woff2', 'font/woff2'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.ico', 'image/x-icon'],
])

function inside(root, file) {
  const relative = path.relative(root, file)
  return relative !== '' && relative !== '..' && !relative.startsWith('..' + path.sep) && !path.isAbsolute(relative)
}

export function staticFiles(directory) {
  const root = path.resolve(directory)
  return async (req, res) => {
    res.setHeader('X-Content-Type-Options', 'nosniff')
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { Allow: 'GET, HEAD' }).end()
      return
    }

    let filename
    let details
    try {
      const raw = req.url.split('?')[0]
      const pathname = decodeURIComponent(raw)
      if (!pathname.startsWith('/') || /[\\\0]/.test(pathname) || pathname.split('/').some((part) => part === '.' || part === '..')) {
        res.writeHead(400).end()
        return
      }
      const requestPath = pathname === '/' ? '/index.html' : pathname
      const dist = await realpath(root)
      const candidate = path.resolve(dist, '.' + requestPath)
      if (inside(dist, candidate)) {
        const actual = await realpath(candidate)
        if (inside(dist, actual)) {
          details = await stat(actual)
          if (details.isFile()) filename = actual
        }
      }
    } catch {
      res.writeHead(404).end()
      return
    }
    if (!filename) {
      res.writeHead(404).end()
      return
    }

    res.writeHead(200, {
      'Content-Type': mime.get(path.extname(filename)) ?? 'application/octet-stream',
      'Content-Length': details.size,
      'Cache-Control': 'no-cache',
    })
    if (req.method === 'HEAD') res.end()
    else await pipeline(createReadStream(filename), res).catch(() => res.destroy())
  }
}
