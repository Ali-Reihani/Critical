<script setup lang="ts">
import { formatPrice, type Product, type ProductColor } from '@/data/products'

const props = defineProps<{
  product: Product
  activeColor?: ProductColor
  selectedColor: string
  selectedSize: string
  selectedImage: number
  quantity: number
  confirmation: boolean
  saved: boolean
}>()

const emit = defineEmits<{
  'update:selectedColor': [colorId: string]
  'update:selectedSize': [size: string]
  'update:selectedImage': [imageIndex: number]
  'update:quantity': [quantity: number]
  addToCart: []
  toggleSaved: []
  back: []
}>()

function formatStock(stock: number) {
  return stock === 1 ? 'Only one remaining' : `${stock} available`
}

function hideBrokenImage(event: Event) {
  if (event.currentTarget instanceof HTMLImageElement) {
    event.currentTarget.hidden = true
  }
}
</script>

<template>
  <section class="detail-panel">
    <button class="back-link" @click="emit('back')">← BACK TO THE SHOWROOM</button>

    <div class="detail-gallery">
      <div class="gallery-main" :style="{ '--product-color': activeColor?.hex ?? product.color }">
        <img
          :src="product.images[selectedImage]"
          :alt="`${product.name}, view ${selectedImage + 1}`"
          :key="`${product.id}-${selectedImage}`"
          loading="lazy"
          @error="hideBrokenImage"
        />
      </div>
      <div class="gallery-thumbnails" aria-label="Product images">
        <button
          v-for="(image, index) in product.images"
          :key="image"
          :class="{ active: selectedImage === index }"
          :aria-label="`Show product image ${index + 1}`"
          :aria-pressed="selectedImage === index"
          @click="emit('update:selectedImage', index)"
        >
          <img :src="image" alt="" loading="lazy" @error="hideBrokenImage" />
        </button>
      </div>
    </div>

    <h1>{{ product.name }}</h1>
    <p class="detail-price">{{ formatPrice(product.price) }}</p>
    <p class="detail-description">{{ product.description }}</p>
    <p class="stock-status"><span class="stock-dot"></span>{{ formatStock(product.stock) }} · COMPLIMENTARY DELIVERY</p>

    <div class="form-divider"></div>
    <span class="field-label">
      SELECT FINISH <span class="selected-color-name">{{ activeColor?.name }}</span>
    </span>
    <div class="color-options" role="group" aria-label="Select product finish">
      <button
        v-for="color in product.colors"
        :key="color.id"
        class="color-swatch"
        :class="{ selected: selectedColor === color.id }"
        :style="{ '--swatch-color': color.hex }"
        :aria-label="color.name"
        :aria-pressed="selectedColor === color.id"
        @click="emit('update:selectedColor', color.id)"
      >
        <span></span>
      </button>
    </div>

    <div class="form-divider"></div>
    <span class="field-label">SELECT SIZE</span>
    <div class="size-options">
      <button
        v-for="size in product.sizes"
        :key="size"
        :class="{ selected: selectedSize === size }"
        :aria-pressed="selectedSize === size"
        @click="emit('update:selectedSize', size)"
      >
        {{ size }}
      </button>
    </div>

    <details class="product-specifications">
      <summary>PRODUCT SPECIFICATIONS</summary>
      <ul>
        <li v-for="specification in product.specifications" :key="specification">
          {{ specification }}
        </li>
      </ul>
    </details>

    <div class="detail-actions">
      <div class="quantity-control">
        <button
          aria-label="Decrease quantity"
          :disabled="quantity <= 1"
          @click="emit('update:quantity', Math.max(1, quantity - 1))"
        >
          −
        </button>
        <span>{{ quantity }}</span>
        <button
          aria-label="Increase quantity"
          :disabled="quantity >= product.stock"
          @click="emit('update:quantity', Math.min(product.stock, quantity + 1))"
        >
          +
        </button>
      </div>
      <button class="primary-button" :disabled="!selectedSize" @click="emit('addToCart')">
        {{ confirmation ? 'ADDED TO YOUR BAG ✓' : `ADD TO BAG — ${formatPrice(product.price * quantity)}` }}
      </button>
      <button
        class="heart-button"
        :aria-label="saved ? 'Remove from wishlist' : 'Add to wishlist'"
        :aria-pressed="saved"
        @click="emit('toggleSaved')"
      >
        {{ saved ? '♥' : '♡' }}
      </button>
    </div>
    <p v-if="!selectedSize" class="inline-hint">Choose a size to continue.</p>
  </section>
</template>
