import { readFileSync, writeFileSync } from 'node:fs'
import { newestTags, services, updateImage } from './portal-images.mjs'

const tags = await newestTags()
for (const service of services) {
  const tag = tags.get(service)?.name
  if (!tag) throw new Error('No published image for ' + service)
  const path = 'portals/' + service + '/deployment.yaml'
  const content = readFileSync(path, 'utf8')
  const updated = updateImage(content, service, tag)
  if (updated !== content) {
    console.log(path, '->', tag)
    writeFileSync(path, updated)
  }
}
