export interface Product {
  id: string
  name: string
  category: string
  price: number
  color: string
  description: string
  sizes: string[]
  stock: number
  shape: 'sphere' | 'torus' | 'box' | 'cylinder' | 'vase' | 'pendant' | 'chair' | 'lamp' | 'table'
  colors: ProductColor[]
  images: string[]
  specifications: string[]
}

export interface ProductColor {
  id: string
  name: string
  hex: string
}

import productsCatalog from './products.json'

const validShapes: Product['shape'][] = [
  'sphere',
  'torus',
  'box',
  'cylinder',
  'vase',
  'pendant',
  'chair',
  'lamp',
  'table',
]

export const products: Product[] = productsCatalog.map((product) => ({
  ...product,
  shape: validShapes.includes(product.shape as Product['shape'])
    ? (product.shape as Product['shape'])
    : 'box',
}))

export const formatPrice = (price: number) =>
  new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD', maximumFractionDigits: 0 }).format(price)
