'use strict'

const http = require('http')
const fs = require('fs')
const path = require('path')
const { spawn } = require('child_process')

const MIME_TYPES = {
  '.html': 'text/html',
  '.htm': 'text/html',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.map': 'application/json',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
  '.pdf': 'application/pdf',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
}

function openBrowser (url) {
  const platform = process.platform
  let command
  let args
  if (platform === 'darwin') {
    command = 'open'
    args = [url]
  } else if (platform === 'win32') {
    command = 'cmd'
    args = ['/c', 'start', '', url]
  } else {
    command = 'xdg-open'
    args = [url]
  }
  try {
    const child = spawn(command, args, { detached: true, stdio: 'ignore' })
    child.unref()
  } catch (err) {
    console.error(`Could not open browser automatically: ${err.message}`)
    console.log(`Open this URL manually: ${url}`)
  }
}

function createServer (rootDir) {
  const resolvedRoot = path.resolve(rootDir)
  return http.createServer((req, res) => {
    let urlPath = decodeURIComponent(req.url.split('?')[0])
    if (urlPath === '/') {
      urlPath = '/index.html'
    }
    const filePath = path.normalize(path.join(resolvedRoot, urlPath))
    if (!filePath.startsWith(resolvedRoot)) {
      res.writeHead(403)
      res.end('Forbidden')
      return
    }
    fs.stat(filePath, (err, stats) => {
      if (err || !stats.isFile()) {
        res.writeHead(404)
        res.end('Not found')
        return
      }
      const ext = path.extname(filePath).toLowerCase()
      res.writeHead(200, { 'Content-Type': MIME_TYPES[ext] || 'application/octet-stream' })
      fs.createReadStream(filePath).pipe(res)
    })
  })
}

exports.showReport = (options) => {
  const dir = options.dir || options._ && options._[1] || 'coverage'
  const host = options.host || 'localhost'
  const port = options.port || 9877

  if (!fs.existsSync(dir)) {
    console.error(`Report directory not found: ${dir}`)
    console.error('Run your tests with the HTML reporter first, or pass the report directory as an argument.')
    process.exit(1)
  }

  const server = createServer(dir)
  server.listen(port, host, () => {
    const url = `http://${host}:${port}/`
    console.log(`Karma report server running at ${url}`)
    console.log('Press Ctrl+C to stop.')
    openBrowser(url)
  })

  return server
}
