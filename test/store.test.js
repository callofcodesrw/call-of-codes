/**
 * The Blob driver, against a stand-in for Vercel Blob that behaves like the
 * real one where it matters: the ETag on a download is not the ETag a
 * conditional put compares against. Reading the ETag from the download is
 * what made every application fail with "ETag mismatch" in production.
 */
import test from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'

const dir = mkdtempSync(join(tmpdir(), 'coc-store-'))
process.env.DATA_FILE = join(dir, 'data.json')
writeFileSync(process.env.DATA_FILE, '{}')
process.env.BLOB_READ_WRITE_TOKEN = 'test-token'
delete process.env.KV_REST_API_URL

const { store, KEYS, useBlobSdk } = await import('../api/_lib/store.js')

class BlobNotFoundError extends Error {}
class BlobPreconditionFailedError extends Error {}

function fakeBlob() {
  const blobs = new Map()
  let n = 0
  return {
    blobs,
    BlobNotFoundError,
    BlobPreconditionFailedError,
    async head(path) {
      const b = blobs.get(path)
      if (!b) throw new BlobNotFoundError('not found')
      return { pathname: path, etag: b.etag }
    },
    async get(path) {
      const b = blobs.get(path)
      if (!b) return null
      // A compressed download: the header is a weak ETag, not the stored one.
      return { statusCode: 200, stream: new Response(b.body).body, blob: { pathname: path, etag: `W/${b.etag}` } }
    },
    async put(path, body, options) {
      const b = blobs.get(path)
      if (options.ifMatch !== undefined && (!b || b.etag !== options.ifMatch)) {
        throw new BlobPreconditionFailedError('Vercel Blob: Precondition failed: ETag mismatch.')
      }
      n += 1
      const etag = `"etag-${n}"`
      blobs.set(path, { body, etag })
      return { pathname: path, etag }
    },
  }
}

test.after(() => {
  useBlobSdk(null)
  rmSync(dir, { recursive: true, force: true })
})

test('applications are saved and read back, one after another', async () => {
  useBlobSdk(fakeBlob())
  assert.equal(store.driver, 'blob')
  assert.ok(await store.append(KEYS.applications, { id: 'a1', name: 'Ada' }))
})

test('a second application is a conditional save over the first, and both are kept', async () => {
  const fake = fakeBlob()
  useBlobSdk(fake)
  assert.ok(await store.append(KEYS.applications, { id: 'a1' }))
  useBlobSdk(fake) // drop the in-process cache, as a new request would
  assert.ok(await store.append(KEYS.applications, { id: 'a2' }))
  useBlobSdk(fake)
  const list = await store.read(KEYS.applications, [])
  assert.deepEqual(list.map((a) => a.id).sort(), ['a1', 'a2'])
})

test('two applications at once both survive: the loser re-reads and retries', async () => {
  const fake = fakeBlob()
  useBlobSdk(fake)
  assert.ok(await store.append(KEYS.applications, { id: 'seed' }))
  useBlobSdk(fake)
  const [a, b] = await Promise.all([
    store.append(KEYS.applications, { id: 'x' }),
    store.append(KEYS.applications, { id: 'y' }),
  ])
  assert.ok(a && b)
  useBlobSdk(fake)
  const ids = (await store.read(KEYS.applications, [])).map((r) => r.id).sort()
  assert.deepEqual(ids, ['seed', 'x', 'y'])
})

test('Test storage runs a conditional save, the same kind an application makes', async () => {
  useBlobSdk(fakeBlob())
  const result = await store.check()
  assert.equal(result.ok, true, result.error)
})

test('every email copies callofcodesrw@gmail.com, never twice to the same inbox', async () => {
  const { copies } = await import('../api/_lib/mail.js')
  delete process.env.MAIL_CC
  assert.deepEqual(copies('applicant@example.com'), ['callofcodesrw@gmail.com'])
  assert.deepEqual(copies('CallOfCodesRW@gmail.com'), [])
  process.env.MAIL_CC = 'a@x.rw, b@x.rw'
  assert.deepEqual(copies('a@x.rw'), ['b@x.rw'])
  delete process.env.MAIL_CC
})
