import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { newestTags, services, updateImage } from './portal-images.mjs'

test('select by push time across pages, ignoring mutable tags and other services', async () => {
  const tag = (name, day) => ({ name, tag_last_pushed: '2026-12-0' + day + 'T00:00:00Z' })
  const pages = [
    [tag('supplier-service-latest', 5), tag('supplier-service-' + 'f'.repeat(40), 1)],
    [tag('supplier-service-' + 'a'.repeat(64), 3), tag('sales-service-' + 'b'.repeat(40), 2)]
  ]
  const tags = await newestTags(async url => {
    assert.equal(url.pathname, '/v2/namespaces/sharma92/repositories/godaampe-portals/tags')
    const page = Number(url.searchParams.get('page') ?? 1)
    return Response.json({ results: pages[page - 1], next: page < pages.length })
  })
  assert.equal(tags.size, 2)
  assert.equal(tags.get('supplier-service').name, pages[1][0].name)
  assert.equal(tags.get('sales-service').name, pages[1][1].name)
})

for (const service of services) {
  test(service + ' changes only its image and is idempotent', () => {
    const content = readFileSync('portals/' + service + '/deployment.yaml', 'utf8')
    const tag = service + '-' + 'b'.repeat(40)
    const updated = updateImage(content, service, tag)
    assert.equal(updated, content.replace(/-service-[a-f0-9]{40,64}/, '-service-' + 'b'.repeat(40)))
    assert.ok(updated.includes('image: sharma92/godaampe-portals:' + tag))
    assert.equal(updateImage(updated, service, tag), updated)
    assert.throws(() => updateImage(content, service, 'wrong-service-latest'))
    assert.throws(() => updateImage(content + '\n' + content, service, tag))
  })
}
