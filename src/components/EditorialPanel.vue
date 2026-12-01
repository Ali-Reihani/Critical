<script setup lang="ts">
defineProps<{
  room: string
  title: string
  subtitle: string
}>()

const emit = defineEmits<{
  navigate: [path: string]
}>()

const roomCopy: Record<string, string> = {
  account: 'Your account space is ready for your next visit. Your saved pieces and bag are always close by.',
  orders: 'Your order history will live here. Start with one unforgettable piece.',
  about: 'We bring together independent makers and enduring design, then give each piece room to speak.',
  discover: 'Step through the portals. Each room reveals a different corner of the CRITICAL universe.',
}
</script>

<template>
  <section class="editorial-panel">
    <p class="eyebrow">
      <span class="eyebrow-line"></span>
      {{ room === 'discover' ? 'FOLLOW YOUR CURIOSITY' : `${room.toUpperCase()} / CRITICAL` }}
    </p>
    <h1>{{ title }}</h1>

    <template v-if="room === 'contact'">
      <p class="editorial-copy">{{ subtitle }}</p>
      <a class="contact-phone" href="tel:+905825601404">
        CALL <span>+90 582 560 14 04</span>
      </a>
    </template>
    <p v-else class="editorial-copy">{{ subtitle }} {{ roomCopy[room] }}</p>

    <div class="editorial-links">
      <button class="text-cta" @click="emit('navigate', room === 'orders' ? '/cart' : '/shop')">
        {{ room === 'orders' ? 'View your bag' : 'Explore the showroom' }}
        <span class="cta-arrow">↗</span>
      </button>
      <button class="subtle-link" @click="emit('navigate', '/collections')">
        THE CONSIDERED EDIT ↗
      </button>
    </div>
  </section>
</template>
