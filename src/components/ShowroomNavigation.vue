<script setup lang="ts">
defineProps<{
  room: string
}>()

const emit = defineEmits<{
  navigate: [path: string]
}>()

const destinations = [
  { room: 'home', path: '/shop', label: 'Showroom', ariaLabel: 'Enter the showroom' },
  { room: 'discover', path: '/discover', label: 'Discover', ariaLabel: 'Discover' },
  { room: 'collections', path: '/collections', label: 'Collections', ariaLabel: 'Collections' },
  { room: 'wishlist', path: '/wishlist', label: 'Saved', ariaLabel: 'Wishlist' },
  { room: 'account', path: '/account', label: 'Account', ariaLabel: 'Your account' },
]

function isActive(destinationRoom: string, currentRoom: string) {
  if (destinationRoom === 'account') return ['account', 'orders'].includes(currentRoom)
  if (destinationRoom === 'home') return ['home', 'shop'].includes(currentRoom)
  return currentRoom === destinationRoom
}
</script>

<template>
  <aside class="wayfinder" aria-label="Explore the showroom">
    <span class="wayfinder-label">WAYFINDER</span>
    <button
      v-for="destination in destinations"
      :key="destination.room"
      class="waypoint"
      :class="{ active: isActive(destination.room, room) }"
      :aria-label="destination.ariaLabel"
      @click="emit('navigate', destination.path)"
    >
      <span class="waypoint-dot"></span>
      <span class="waypoint-name">{{ destination.label }}</span>
    </button>
    <div class="wayfinder-line"></div>
  </aside>
</template>
