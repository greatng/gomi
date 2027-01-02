import { test } from 'node:test'
import assert from 'node:assert/strict'
import { playLink } from '../src/community/share-model.ts'

test('a shared game link leaves out the room, credentials, and fragment', () => {
  assert.equal(playLink('https://player:secret@example.com/gomi/?room=code#invite'), 'https://example.com/gomi/')
})

test('local downloads and test servers do not leak a local link', () => {
  for (const url of ['file:///home/name/Gomi.html', 'http://localhost:4173/', 'http://127.0.0.1:4173/', 'http://192.168.1.2/', 'http://[::1]/']) {
    assert.equal(playLink(url), '')
  }
})
