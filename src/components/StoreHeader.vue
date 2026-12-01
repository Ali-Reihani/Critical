<script setup lang="ts">
defineProps<{
  cartCount: number
  cartOpen: boolean
}>()

const emit = defineEmits<{
  home: []
  openCart: []
}>()
</script>

<template>
  <header class="topbar">
    <button class="brand" aria-label="CRITICAL home" @click="emit('home')">
      <span class="brand-symbol">C</span>
      <span>CRITICAL<span class="brand-dot">.</span></span>
    </button>

    <div class="top-meta">
      <span class="live-dot"></span>
      A WORLD OF ITS OWN <span class="meta-divider">/</span> EST. MMXXIV
    </div>

    <button
      class="cart-link"
      aria-label="Open shopping bag"
      :aria-expanded="cartOpen"
      @click="emit('openCart')"
    >
      <svg class="bag-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
        <path d="M5 8.5h14l1 12H4l1-12Z" />
        <path d="M9 9V6a3 3 0 0 1 6 0v3" />
        <path d="M9.5 13.5h5" />
      </svg>
      <span>Bag</span>
      <span class="cart-count">{{ String(cartCount).padStart(2, '0') }}</span>
    </button>
  </header>
</template>
