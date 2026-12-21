import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { runInNewContext } from 'node:vm'

test('PWA provides both icon purposes in installable sizes', () => {
  const manifest = JSON.parse(readFileSync('public/manifest.webmanifest', 'utf8'))
  assert.equal(manifest.display, 'standalone')
  for (const purpose of ['any', 'maskable']) {
    for (const size of [192, 512]) {
      const icon = manifest.icons.find((entry: { purpose: string; sizes: string }) =>
        entry.purpose === purpose && entry.sizes === `${size}x${size}`)
      assert.ok(icon)
      const png = readFileSync(`public${icon.src}`)
      assert.equal(png.readUInt32BE(16), size)
      assert.equal(png.readUInt32BE(20), size)
    }
  }
})

test('service worker caches only the public offline fallback', async () => {
  const handlers: Record<string, (event: unknown) => void> = {}
  const cached: string[] = []
  const origin = 'https://example.org'
  const offline = new Response('Sin conexión')
  runInNewContext(readFileSync('public/sw.js', 'utf8'), {
    self: { location: { origin }, addEventListener: (name: string, handler: () => void) => { handlers[name] = handler } },
    URL,
    caches: {
      open: async () => ({ add: async (path: string) => { cached.push(path) } }),
      match: async (path: string) => path === '/offline.html' ? offline : undefined,
    },
    fetch: async () => { throw new Error('offline') },
  })
  let work: Promise<unknown> | undefined
  handlers.install({ waitUntil: (promise: Promise<unknown>) => { work = promise } })
  await work
  assert.deepEqual(cached, ['/offline.html'])

  function request(url: string, method = 'GET', mode = 'navigate') {
    let result: Promise<Response> | undefined
    handlers.fetch({ request: { url, method, mode }, respondWith: (response: Promise<Response>) => { result = response } })
    return result
  }
  assert.equal(await request(origin + '/'), offline)
  assert.equal(request(origin + '/', 'POST'), undefined)
  assert.equal(request(origin + '/api/reports'), undefined)
  assert.equal(request(origin + '/admin'), undefined)
  assert.equal(request(origin + '/storage/evidence.webp'), undefined)
  assert.equal(request('https://storage.example.net/'), undefined)
  assert.equal(request(origin + '/', 'GET', 'cors'), undefined)
  assert.deepEqual(cached, ['/offline.html'])
})
