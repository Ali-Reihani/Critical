<script setup lang="ts">
import { formatPrice } from '@/data/products'
import type { CartLineItem } from '@/stores/shop'

defineProps<{
  title: string
  subtitle: string
  lines: CartLineItem[]
  subtotal: number
}>()

const emit = defineEmits<{
  navigate: [path: string]
  selectProduct: [productId: string]
  changeQuantity: [productId: string, size: string, colorId: string, amount: number]
  removeLine: [productId: string, size: string, colorId: string]
}>()
</script>

<template>
  <section class="commerce-panel">
    <p class="eyebrow"><span class="eyebrow-line"></span> YOUR PRIVATE COLLECTION</p>
    <h1>{{ title }}</h1>
    <p class="panel-intro">{{ subtitle }}</p>

    <div v-if="lines.length" class="cart-content">
      <article
        v-for="line in lines"
        :key="`${line.productId}-${line.size}-${line.colorId}`"
        class="cart-line"
      >
        <button
          class="cart-thumbnail"
          :aria-label="`View ${line.product.name}`"
          @click="emit('selectProduct', line.productId)"
        >
          <img :src="line.product.images[0]" :alt="line.product.name" />
        </button>

        <div class="cart-product">
          <span class="product-category">
            {{ line.product.category }} · {{ line.size }} ·
            {{ line.product.colors.find((color) => color.id === line.colorId)?.name }}
          </span>
          <h2>{{ line.product.name }}</h2>
          <button
            class="remove-link"
            @click="emit('removeLine', line.productId, line.size, line.colorId)"
          >
            REMOVE
          </button>
        </div>

        <div class="quantity-control">
          <button
            :aria-label="`Decrease ${line.product.name} quantity`"
            @click="emit('changeQuantity', line.productId, line.size, line.colorId, -1)"
          >
            −
          </button>
          <span>{{ line.quantity }}</span>
          <button
            :disabled="line.quantity >= line.product.stock"
            :aria-label="`Increase ${line.product.name} quantity`"
            @click="emit('changeQuantity', line.productId, line.size, line.colorId, 1)"
          >
            +
          </button>
        </div>
        <span class="line-total">{{ formatPrice(line.product.price * line.quantity) }}</span>
      </article>

      <div class="cart-summary">
        <span>SUBTOTAL <small>COMPLIMENTARY DELIVERY INCLUDED</small></span>
        <strong>{{ formatPrice(subtotal) }}</strong>
      </div>
      <button class="primary-button checkout-button" @click="emit('navigate', '/checkout')">
        CONTINUE TO CHECKOUT <span>↗</span>
      </button>
      <button class="subtle-link" @click="emit('navigate', '/shop')">← CONTINUE EXPLORING</button>
    </div>

    <div v-else class="empty-state">
      <span class="empty-mark">◌</span>
      <p>Your collection is waiting to begin.</p>
      <button class="text-cta" @click="emit('navigate', '/shop')">
        Wander the showroom <span class="cta-arrow">↗</span>
      </button>
    </div>
  </section>
</template>
