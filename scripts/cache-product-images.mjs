import { mkdir, writeFile } from 'node:fs/promises'
import { readFile } from 'node:fs/promises'
import { dirname, join } from 'node:path'

const catalogPath = 'src/data/products.json'
const products = JSON.parse(await readFile(catalogPath, 'utf8'))

for (const product of products) {
  const folder = join('public', 'products', product.id)
  await mkdir(folder, { recursive: true })

  const localImages = []
  for (let index = 0; index < product.images.length; index += 1) {
    const sourceUrl = product.images[index]
    const response = await fetch(sourceUrl)
    if (!response.ok) throw new Error(`Image failed: ${product.id} ${sourceUrl} (${response.status})`)

    const contentType = response.headers.get('content-type') || ''
    if (!contentType.startsWith('image/')) throw new Error(`Not an image: ${product.id} ${sourceUrl}`)

    const bytes = new Uint8Array(await response.arrayBuffer())
    const extension = contentType.includes('png') ? 'png' : contentType.includes('jpeg') ? 'jpg' : 'webp'
    const localPath = join(folder, `${index + 1}.${extension}`)
    await writeFile(localPath, bytes)
    localImages.push(`/${localPath.replace(/^public[\\/]/, '').replaceAll('\\', '/')}`)
  }

  const thumbnailSource = product.thumbnail
  const thumbnailResponse = await fetch(thumbnailSource)
  if (thumbnailResponse.ok) {
    const thumbnailBytes = new Uint8Array(await thumbnailResponse.arrayBuffer())
    await writeFile(join(folder, 'thumbnail.webp'), thumbnailBytes)
  }

  product.images = localImages
  product.thumbnail = `/${join(folder, 'thumbnail.webp').replace(/^public[\\/]/, '').replaceAll('\\', '/')}`
}

await writeFile(catalogPath, `${JSON.stringify(products, null, 2)}\n`)
console.log(`Cached ${products.reduce((count, product) => count + product.images.length, 0)} product images`)
