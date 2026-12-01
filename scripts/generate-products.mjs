import { mkdir, writeFile } from 'node:fs/promises'

const categories = [
  'womens-bags',
  'mens-watches',
  'womens-watches',
  'fragrances',
  'sunglasses',
  'womens-jewellery',
  'mens-shoes',
  'womens-shoes',
  'beauty',
]

const categoryLabel = {
  'womens-bags': 'Designer Bags',
  'mens-watches': 'Watches',
  'womens-watches': 'Watches',
  fragrances: 'Perfumes',
  sunglasses: 'Premium Accessories',
  'womens-jewellery': 'Premium Accessories',
  'mens-shoes': 'Premium Accessories',
  'womens-shoes': 'Premium Accessories',
  beauty: 'Premium Accessories',
}

const shapeByCategory = {
  'womens-bags': 'box',
  'mens-watches': 'torus',
  'womens-watches': 'torus',
  fragrances: 'cylinder',
  sunglasses: 'torus',
  'womens-jewellery': 'sphere',
  'mens-shoes': 'box',
  'womens-shoes': 'box',
  beauty: 'cylinder',
}

const colorByCategory = {
  'womens-bags': ['#a58970', 'Noir', '#2b2a27'],
  'mens-watches': ['#b79a62', 'Champagne', '#c7a96f'],
  'womens-watches': ['#c8a56d', 'Gold', '#d1b57d'],
  fragrances: ['#d8c8a5', 'Glass', '#b9a889'],
  sunglasses: ['#4d504b', 'Black', '#252725'],
  'womens-jewellery': ['#b7bdc1', 'Silver', '#aeb5b8'],
  'mens-shoes': ['#7d6857', 'Leather', '#55483e'],
  'womens-shoes': ['#b59a79', 'Warm leather', '#8f7357'],
  beauty: ['#9a5f5f', 'Velvet red', '#7d4646'],
}

const responseProducts = []
for (const category of categories) {
  const response = await fetch(`https://dummyjson.com/products/category/${category}`)
  if (!response.ok) throw new Error(`Unable to load ${category}: ${response.status}`)
  const data = await response.json()
  responseProducts.push(...data.products.map((product) => ({ ...product, sourceCategory: category })))
}

const curated = []
const take = (category, count) =>
  responseProducts.filter((product) => product.sourceCategory === category).slice(0, count)

curated.push(...take('womens-bags', 5))
curated.push(...take('mens-watches', 6))
curated.push(...take('womens-watches', 5))
curated.push(...take('fragrances', 5))
curated.push(...take('sunglasses', 5))
curated.push(...take('womens-jewellery', 3))
curated.push(...take('mens-shoes', 5))
curated.push(...take('womens-shoes', 5))
curated.push(...take('beauty', 1))

const products = curated.map((product) => {
  const [hex, colorName, secondHex] = colorByCategory[product.sourceCategory]
  const isShoes = product.sourceCategory.includes('shoes')
  const isPerfume = product.sourceCategory === 'fragrances'
  const isBag = product.sourceCategory === 'womens-bags'
  const isWatch = product.sourceCategory.includes('watches')
  const isJewellery = product.sourceCategory.includes('jewellery')

  let sizes = ['One size']
  if (isShoes) sizes = ['38', '39', '40', '41', '42', '43', '44']
  if (isBag) sizes = ['Small', 'Medium', 'Large']
  if (isPerfume) sizes = ['30 ml', '50 ml', '100 ml']
  if (isWatch) sizes = ['36 mm', '40 mm', '42 mm']

  const specifications = [
    product.brand ? `Brand: ${product.brand}` : `Category: ${categoryLabel[product.sourceCategory]}`,
    `Stock: ${product.stock}`,
    product.dimensions
      ? `Dimensions: ${product.dimensions.width} × ${product.dimensions.height} × ${product.dimensions.depth} mm`
      : product.weight
        ? `Weight: ${product.weight} g`
        : 'Original catalog specification',
  ]

  return {
    id: `dummy-${product.id}`,
    name: product.title,
    brand: product.brand || null,
    category: categoryLabel[product.sourceCategory],
    price: Math.round(product.price * 1.8),
    color: hex,
    description: product.description,
    sizes,
    stock: product.stock,
    shape: shapeByCategory[product.sourceCategory],
    colors: [
      { id: 'primary', name: colorName, hex },
      { id: 'secondary', name: isJewellery ? 'Polished silver' : 'Secondary finish', hex: secondHex },
    ],
    images: product.images?.length ? product.images : [product.thumbnail],
    thumbnail: product.thumbnail,
    specifications,
    rating: product.rating,
    sku: product.sku,
    source: 'DummyJSON',
    sourceUrl: `https://dummyjson.com/products/${product.id}`,
  }
})

await mkdir('src/data', { recursive: true })
await writeFile('src/data/products.json', `${JSON.stringify(products, null, 2)}\n`)
console.log(`Generated ${products.length} local luxury products`)
