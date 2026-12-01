<script setup lang="ts">
import type { Product } from '@/data/products'
import { formatPrice } from '@/data/products'

defineProps<{
  product: Product
  saved: boolean
  index: number
}>()

const emit = defineEmits<{
  select: [productId: string]
  toggleSaved: [productId: string]
}>()

function hideBrokenImage(event: Event) {
  if (event.currentTarget instanceof HTMLImageElement) {
    event.currentTarget.hidden = true
  }
}
</script>

<template>
  <article
    class="product-card"
    :style="{ '--product-color': product.color, '--delay': `${index * 70}ms` }"
  >
    <button class="product-visual" :aria-label="`View ${product.name}`" @click="emit('select', product.id)">
      <img
        class="product-photo"
        :src="product.images[0]"
        :alt="product.name"
        loading="lazy"
        @error="hideBrokenImage"
      />
      <span class="visual-explore" aria-hidden="true">↗</span>
    </button>

    <div class="product-card-info">
      <div>
        <span class="product-category">{{ product.category }}</span>
        <h2>{{ product.name }}</h2>
      </div>
      <span class="product-price">{{ formatPrice(product.price) }}</span>
    </div>

    <div class="product-card-foot">
      <span>SCULPTED TO LAST</span>
      <button
        class="save-button"
        :aria-label="saved ? 'Remove from saved pieces' : 'Save piece'"
        :aria-pressed="saved"
        @click="emit('toggleSaved', product.id)"
      >
        {{ saved ? '♥ SAVED' : '♡ SAVE' }}
      </button>
    </div>
  </article>
</template>
