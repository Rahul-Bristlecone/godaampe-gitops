const repo = 'sharma92/godaampe-portals'
export const services = ['supplier-service', 'retailer-service', 'sales-service']

export async function newestTags(request = fetch) {
  const latest = new Map()
  const url = new URL('https://hub.docker.com/v2/namespaces/' + repo.replace('/', '/repositories/') + '/tags?page_size=100')
  for (let page = 1; ; page++) {
    if (page > 1) url.searchParams.set('page', page)
    const response = await request(url, { signal: AbortSignal.timeout(30000) })
    if (!response.ok) throw new Error('Docker Hub returned ' + response.status)
    const { results, next } = await response.json()
    for (const { name, tag_last_pushed } of results) {
      const service = services.find(s => name.startsWith(s + '-'))
      if (!service || !/^(?:[0-9a-f]{40}|[0-9a-f]{64})$/.test(name.slice(service.length + 1))) continue
      const time = Date.parse(tag_last_pushed)
      if (!Number.isFinite(time)) throw new Error('Missing push time for ' + name)
      if (!latest.has(service) || time > latest.get(service).time) latest.set(service, { name, time })
    }
    if (!next) return latest
  }
}

export function updateImage(content, service, tag) {
  const prefix = repo + ':' + service + '-'
  const lines = content.match(/^[ \t]*image:[ \t]*\S+/gm) ?? []
  const images = lines.map(line => line.split(/image:\s*/)[1]).filter(image => image.startsWith(prefix))
  if (images.length !== 1 || !tag.startsWith(service + '-')) throw new Error('Unexpected image for ' + service)
  return content.replace(/^([ \t]*image:[ \t]*)(\S+)/gm, (line, space, image) =>
    image === images[0] ? space + repo + ':' + tag : line)
}
