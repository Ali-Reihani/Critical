<script setup lang="ts">
import { computed, defineAsyncComponent, onBeforeUnmount, ref, watch } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { formatPrice, products } from '@/data/products'
import { useShopStore } from '@/stores/shop'
import CartDrawer from '@/components/CartDrawer.vue'
import CheckoutPanel from '@/components/CheckoutPanel.vue'
import EditorialPanel from '@/components/EditorialPanel.vue'
import ProductCatalog from '@/components/ProductCatalog.vue'
import ProductDetail from '@/components/ProductDetail.vue'
import ShowroomNavigation from '@/components/ShowroomNavigation.vue'
import ShoppingCartPanel from '@/components/ShoppingCartPanel.vue'
import StoreHeader from '@/components/StoreHeader.vue'

const WorldCanvas = defineAsyncComponent(() => import('@/components/WorldCanvas.vue'))
const route = useRoute()
const router = useRouter()
const shop = useShopStore()
const search = ref('')
const category = ref('All')
const selectedSize = ref('')
const selectedColor = ref('')
const selectedImage = ref(0)
const quantity = ref(1)
const confirmation = ref(false)
const cartOpen = ref(false)
const sceneReady = ref(false)
const sceneError = ref('')
let confirmationTimeout: number | undefined

const room = computed(() => String(route.meta.room ?? 'home'))
const selectedProduct = computed(() => products.find((item) => item.id === route.params.id))
const activeColor = computed(() =>
  selectedProduct.value?.colors.find((color) => color.id === selectedColor.value) ?? selectedProduct.value?.colors[0],
)
const categories = ['All', ...Array.from(new Set(products.map((product) => product.category)))]
const filteredProducts = computed(() => {
  const query = search.value.trim().toLowerCase()
  return products.filter((product) => {
    const matchesCategory = category.value === 'All' || product.category === category.value
    const matchesSearch = !query || `${product.name} ${product.category}`.toLowerCase().includes(query)
    return matchesCategory && matchesSearch
  })
})
const displayedProducts = computed(() =>
  room.value === 'wishlist' ? shop.wishlistItems : filteredProducts.value,
)
const title = computed(() => {
  if (selectedProduct.value) return selectedProduct.value.name
  const titles: Record<string, string> = {
    home: 'A world, well considered.',
    discover: 'Discover the unexpected.',
    shop: 'A world of enduring objects.',
    collections: 'The considered edit.',
    wishlist: 'Things worth keeping.',
    cart: 'Your private collection.',
    checkout: 'A final, considered detail.',
    account: 'Your account, elsewhere.',
    orders: 'A history of good choices.',
    about: 'Made for a different perspective.',
    contact: 'We’re just around the corner.',
  }
  return titles[room.value] ?? 'A world, well considered.'
})
const subtitle = computed(() => {
  if (selectedProduct.value) return selectedProduct.value.description
  const subtitles: Record<string, string> = {
    home: 'Objects for the spaces between.',
    discover: 'Move through the mall. See where the light takes you.',
    shop: 'Real pieces from a curated 40-item collection.',
    collections: 'Distinct forms. A singular point of view.',
    wishlist: 'Your saved pieces, gathered in one place.',
    cart: 'Everything you have chosen, together.',
    checkout: 'Your pieces are ready when you are.',
    account: 'A little more personal.',
    orders: 'Your previous discoveries.',
    about: 'An independent world of thoughtful design.',
    contact: 'Questions, ideas, or just a hello.',
  }
  return subtitles[room.value] ?? 'Objects for the spaces between.'
})

function go(path: string) {
  if (route.fullPath !== path) router.push(path)
}

function reloadExperience() {
  window.location.reload()
}

function selectProduct(id: string) {
  go(`/product/${id}`)
}

function addSelectedToCart() {
  if (!selectedProduct.value || !selectedSize.value || !activeColor.value) return
  shop.addToCart(selectedProduct.value, selectedSize.value, activeColor.value.id, quantity.value)
  confirmation.value = true
  window.clearTimeout(confirmationTimeout)
  confirmationTimeout = window.setTimeout(() => (confirmation.value = false), 2400)
}

function changeQuantity(productId: string, size: string, colorId: string, amount: number) {
  const line = shop.cartItems.find(
    (item) => item.productId === productId && item.size === size && item.colorId === colorId,
  )
  if (line) shop.updateQuantity(productId, size, colorId, line.quantity + amount)
}

function updateMetadata(name: string, value: string, attribute = 'name') {
  const selector = `meta[${attribute}="${name}"]`
  const element = document.head.querySelector<HTMLMetaElement>(selector)
  element?.setAttribute('content', value)
}

watch(
  () => selectedProduct.value?.id,
  () => {
    selectedSize.value = selectedProduct.value?.sizes.length === 1 ? selectedProduct.value.sizes[0] ?? '' : ''
    selectedColor.value = selectedProduct.value?.colors[0]?.id ?? ''
    selectedImage.value = 0
    quantity.value = 1
  },
  { immediate: true },
)

watch(
  () => route.fullPath,
  () => {
    cartOpen.value = false
    window.scrollTo({ top: 0, behavior: 'smooth' })
  },
)

watch([title, subtitle], () => {
  const documentTitle = `${title.value} | CRITICAL`
  const description = subtitle.value.slice(0, 155)
  const isPrivatePage = ['cart', 'checkout', 'account', 'orders'].includes(room.value)
  document.title = documentTitle
  updateMetadata('description', description)
  updateMetadata('robots', isPrivatePage ? 'noindex, nofollow' : 'index, follow')
  updateMetadata('og:title', documentTitle, 'property')
  updateMetadata('og:description', description, 'property')
  updateMetadata('twitter:title', documentTitle)
  updateMetadata('twitter:description', description)
}, { immediate: true })

onBeforeUnmount(() => window.clearTimeout(confirmationTimeout))
</script>

<template>
  <div class="experience">
    <WorldCanvas
      class="world"
      :location="room"
      :selected-product="selectedProduct?.id"
      :selected-color-hex="activeColor?.hex"
      :cart-items="shop.cartItems.map((line) => ({ productId: line.productId, quantity: line.quantity, colorHex: line.product.colors.find((color) => color.id === line.colorId)?.hex ?? line.product.color }))"
      @ready="sceneReady = true"
      @error="sceneError = $event"
      @navigate="(destination) => go(`/${destination}`)"
      @select="selectProduct"
    />

    <div class="grain" aria-hidden="true"></div>
    <div v-if="!sceneReady && !sceneError" class="scene-loader" role="status"><span class="loader-orbit"></span><span>PREPARING THE SHOWROOM</span></div>
    <div v-if="sceneError" class="scene-error" role="alert">{{ sceneError }} <button @click="reloadExperience">Reload</button></div>
    <StoreHeader :cart-count="shop.cartCount" :cart-open="cartOpen" @home="go('/')" @open-cart="cartOpen = true" />
    <ShowroomNavigation :room="room" @navigate="go" />

    <main class="scene-ui">
      <section v-if="room === 'home' && !selectedProduct" class="hero-copy">
        <p class="eyebrow"><span class="eyebrow-line"></span> STEP INTO THE EXTRAORDINARY</p>
        <h1>A world,<br /><em>well considered.</em></h1>
        <p class="hero-description">A virtual destination for pieces that make a space feel like yours. Wander a little. Find something lasting.</p>
        <button class="text-cta" @click="go('/shop')"><span>Enter the showroom</span><span class="cta-arrow">↗</span></button>
        <div class="hero-tagline"><span class="index-rule"></span><span>THE SPACES BETWEEN</span></div>
      </section>

      <ProductCatalog
        v-else-if="!selectedProduct && (room === 'shop' || room === 'collections' || room === 'wishlist')"
        v-model:search="search"
        v-model:category="category"
        :title="title"
        :subtitle="subtitle"
        :products="displayedProducts"
        :categories="categories"
        :saved-ids="shop.wishlist"
        :wishlist="room === 'wishlist'"
        @select-product="selectProduct"
        @toggle-saved="shop.toggleWishlist"
        @continue-shopping="go('/shop')"
      />

      <ProductDetail
        v-else-if="selectedProduct"
        v-model:selected-color="selectedColor"
        v-model:selected-size="selectedSize"
        v-model:selected-image="selectedImage"
        v-model:quantity="quantity"
        :product="selectedProduct"
        :active-color="activeColor"
        :confirmation="confirmation"
        :saved="shop.wishlist.includes(selectedProduct.id)"
        @add-to-cart="addSelectedToCart"
        @toggle-saved="shop.toggleWishlist(selectedProduct.id)"
        @back="go('/shop')"
      />

      <ShoppingCartPanel
        v-else-if="room === 'cart'"
        :title="title"
        :subtitle="subtitle"
        :lines="shop.cartItems"
        :subtotal="shop.subtotal"
        @navigate="go"
        @select-product="selectProduct"
        @change-quantity="changeQuantity"
        @remove-line="shop.removeFromCart"
      />

      <CheckoutPanel
        v-else-if="room === 'checkout'"
        :title="title"
        :subtitle="subtitle"
        :cart-items="shop.cartItems"
        :subtotal="shop.subtotal"
        @navigate="go"
      />

      <EditorialPanel
        v-else-if="['discover', 'about', 'contact', 'account', 'orders'].includes(room)"
        :room="room"
        :title="title"
        :subtitle="subtitle"
        @navigate="go"
      />

      <div v-if="room === 'home' && !selectedProduct" class="scene-caption"><span>AN INTERCONNECTED WORLD OF OBJECTS</span><span>SCROLL TO MOVE <b>·</b> DRAG TO ORIENT</span></div>
      <div v-else class="room-caption"><span>{{ room.toUpperCase() }} / CRITICAL UNIVERSE</span><span>MOVE THROUGH THE ARCHITECTURE <b>·</b> {{ String(shop.cartCount).padStart(2, '0') }} IN YOUR BAG</span></div>
    </main>

    <footer class="footer"><button @click="go('/about')">OUR WORLD</button><span>© CRITICAL 2024</span><button @click="go('/contact')">SAY HELLO ↗</button></footer>
    <CartDrawer
      :open="cartOpen"
      :lines="shop.cartItems"
      :cart-count="shop.cartCount"
      :subtotal="shop.subtotal"
      @close="cartOpen = false"
      @navigate="go"
      @select-product="selectProduct"
      @change-quantity="changeQuantity"
      @remove-line="shop.removeFromCart"
    />
    <div class="sr-only" aria-live="polite">{{ title }}. {{ shop.cartCount }} items in your bag.</div>
  </div>
</template>
