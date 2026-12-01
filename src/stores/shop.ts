import { defineStore } from 'pinia'
import { computed, ref } from 'vue'
import { products, type Product } from '@/data/products'

export interface CartLine {
  productId: string
  quantity: number
  size: string
  colorId: string
}

export interface CartLineItem extends CartLine {
  product: Product
}

export const useShopStore = defineStore('shop', () => {
  const cart = ref<CartLine[]>([])
  const wishlist = ref<string[]>([])

  const cartItems = computed<CartLineItem[]>(() =>
    cart.value.flatMap((line) => {
      const product = products.find((item) => item.id === line.productId)
      return product ? [{ ...line, product }] : []
    }),
  )
  const cartCount = computed(() => cart.value.reduce((sum, line) => sum + line.quantity, 0))
  const subtotal = computed(() =>
    cartItems.value.reduce((sum, line) => sum + line.product.price * line.quantity, 0),
  )
  const wishlistItems = computed(() =>
    wishlist.value.flatMap((id) => {
      const product = products.find((item) => item.id === id)
      return product ? [product] : []
    }),
  )

  function addToCart(product: Product, size: string, colorId: string, quantity = 1) {
    const line = cart.value.find(
      (item) => item.productId === product.id && item.size === size && item.colorId === colorId,
    )
    if (line) line.quantity = Math.min(product.stock, line.quantity + quantity)
    else cart.value.push({ productId: product.id, quantity: Math.min(product.stock, quantity), size, colorId })
  }

  function updateQuantity(productId: string, size: string, colorId: string, quantity: number) {
    const line = cart.value.find(
      (item) => item.productId === productId && item.size === size && item.colorId === colorId,
    )
    const product = products.find((item) => item.id === productId)
    if (!line || !product) return
    if (quantity <= 0) removeFromCart(productId, size, colorId)
    else line.quantity = Math.min(product.stock, quantity)
  }

  function removeFromCart(productId: string, size: string, colorId: string) {
    cart.value = cart.value.filter(
      (line) => line.productId !== productId || line.size !== size || line.colorId !== colorId,
    )
  }

  function toggleWishlist(productId: string) {
    wishlist.value = wishlist.value.includes(productId)
      ? wishlist.value.filter((id) => id !== productId)
      : [...wishlist.value, productId]
  }

  return {
    cart,
    cartItems,
    cartCount,
    subtotal,
    wishlist,
    wishlistItems,
    addToCart,
    updateQuantity,
    removeFromCart,
    toggleWishlist,
  }
})
