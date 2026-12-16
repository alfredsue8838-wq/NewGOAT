import { preview } from 'vite'

// Reuse the running game when checking a specific preview port. Only a server
// created by the suite should ever be closed by it.
export async function testSite(port) {
  if (process.env.TEST_PORT) {
    const existing = Number(process.env.TEST_PORT)
    if (!Number.isInteger(existing) || existing < 1 || existing > 65535) {
      throw new Error('TEST_PORT must be a local port number')
    }
    return { url: 'http://127.0.0.1:' + existing + '/' }
  }
  const server = await preview({ preview: { host: '127.0.0.1', port, open: false } })
  return { url: server.resolvedUrls.local[0], close: () => server.close() }
}
