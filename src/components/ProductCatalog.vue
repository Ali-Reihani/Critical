<script setup lang="ts">
import type { Product } from '@/data/products'
import ProductCard from '@/components/ProductCard.vue'

defineProps<{
  title: string
  subtitle: string
  products: Product[]
  categories: string[]
  category: string
  search: string
  savedIds: string[]
  wishlist: boolean
}>()

const emit = defineEmits<{
  'update:category': [category: string]
  'update:search': [search: string]
  selectProduct: [productId: string]
  toggleSaved: [productId: string]
  continueShopping: []
}>()
</script>

<template>
  <section class="catalog-panel">
    <div class="panel-heading">
      <div>
        <p class="eyebrow">
          <span class="eyebrow-line"></span>
          {{ wishlist ? 'YOUR SAVED EDIT' : 'THE SHOWROOM' }}
        </p>
        <h1>{{ title }}</h1>
        <p class="panel-intro">{{ subtitle }}</p>
      </div>
      <span class="product-count">{{ products.length.toString().padStart(2, '0') }} PIECES</span>
    </div>

    <div v-if="!wishlist" class="catalog-tools">
      <label class="search-field">
        <span aria-hidden="true">⌕</span>
        <input
          :value="search"
          type="search"
          placeholder="Find your piece"
          aria-label="Search products"
          @input="emit('update:search', ($event.target as HTMLInputElement).value)"
        />
      </label>

      <div class="category-filters" aria-label="Filter by category">
        <button
          v-for="item in categories"
          :key="item"
          :class="{ selected: category === item }"
          :aria-pressed="category === item"
          @click="emit('update:category', item)"
        >
          {{ item }}
        </button>
      </div>
    </div>

    <div v-if="products.length" class="product-list">
      <ProductCard
        v-for="(product, index) in products"
        :key="product.id"
        :product="product"
        :index="index"
        :saved="savedIds.includes(product.id)"
        @select="emit('selectProduct', $event)"
        @toggle-saved="emit('toggleSaved', $event)"
      />
    </div>

    <div v-else class="empty-state">
      <span class="empty-mark">✳</span>
      <p>{{ wishlist ? 'Nothing saved just yet.' : 'No pieces found. Try another search.' }}</p>
      <button class="subtle-link" @click="emit('continueShopping')">Explore the showroom ↗</button>
    </div>

    <p class="catalog-note">
      A FEW GOOD THINGS, MADE WITH INTENTION <span>—</span> MOVE THROUGH THE ROOM TO EXPLORE
    </p>
  </section>
</template>
