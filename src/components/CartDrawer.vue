<script setup lang="ts">
import { nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { formatPrice } from '@/data/products'
import type { CartLineItem } from '@/stores/shop'

const props = defineProps<{
  open: boolean
  lines: CartLineItem[]
  cartCount: number
  subtotal: number
}>()

const emit = defineEmits<{
  close: []
  navigate: [path: string]
  selectProduct: [productId: string]
  changeQuantity: [productId: string, size: string, colorId: string, amount: number]
  removeLine: [productId: string, size: string, colorId: string]
}>()

const dialog = ref<HTMLElement>()
const closeButton = ref<HTMLButtonElement>()
let previousFocus: HTMLElement | null = null

watch(
  () => props.open,
  async (open, wasOpen) => {
    if (open) {
      previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null
      await nextTick()
      closeButton.value?.focus()
    } else if (wasOpen) {
      previousFocus?.focus()
      previousFocus = null
    }
  },
  { flush: 'post' },
)

function onKeydown(event: KeyboardEvent) {
  if (!props.open) return

  if (event.key === 'Escape') {
    emit('close')
    return
  }

  if (event.key !== 'Tab') return

  const focusable = dialog.value?.querySelectorAll<HTMLElement>(
    'button:not([disabled]), a[href], input, select, [tabindex]:not([tabindex="-1"])',
  )
  if (!focusable?.length) return

  const first = focusable[0]
  const last = focusable[focusable.length - 1]
  if (event.shiftKey && document.activeElement === first) {
    event.preventDefault()
    last?.focus()
  } else if (!event.shiftKey && document.activeElement === last) {
    event.preventDefault()
    first?.focus()
  }
}

onMounted(() => document.addEventListener('keydown', onKeydown))
onBeforeUnmount(() => document.removeEventListener('keydown', onKeydown))
</script>

<template>
  <Transition name="drawer">
    <div v-if="open" class="cart-scrim" @click.self="emit('close')">
      <aside
        ref="dialog"
        class="cart-drawer"
        role="dialog"
        aria-modal="true"
        aria-labelledby="cart-drawer-title"
      >
        <div class="drawer-header">
          <div>
            <p class="eyebrow"><span class="eyebrow-line"></span> YOUR SELECTION</p>
            <h2 id="cart-drawer-title">
              <svg class="drawer-bag-icon" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M5 8.5h14l1 12H4l1-12Z" />
                <path d="M9 9V6a3 3 0 0 1 6 0v3" />
              </svg>
              The bag <span>({{ cartCount }})</span>
            </h2>
          </div>
          <button ref="closeButton" class="drawer-close" aria-label="Close shopping bag" @click="emit('close')">
            ×
          </button>
        </div>

        <div v-if="lines.length" class="drawer-lines">
          <article
            v-for="line in lines"
            :key="`${line.productId}-${line.size}-${line.colorId}`"
            class="drawer-line"
          >
            <button
              class="cart-thumbnail"
              :aria-label="`View ${line.product.name}`"
              @click="emit('selectProduct', line.productId)"
            >
              <img :src="line.product.images[0]" :alt="line.product.name" />
            </button>

            <div class="drawer-product">
              <span class="product-category">
                {{ line.size }} · {{ line.product.colors.find((color) => color.id === line.colorId)?.name }}
              </span>
              <h3>{{ line.product.name }}</h3>
              <span class="drawer-price">{{ formatPrice(line.product.price * line.quantity) }}</span>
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
              <button
                class="remove-link"
                @click="emit('removeLine', line.productId, line.size, line.colorId)"
              >
                REMOVE
              </button>
            </div>
          </article>
        </div>

        <div v-else class="drawer-empty">
          <span class="empty-mark">◌</span>
          <p>Your collection is waiting to begin.</p>
          <button class="subtle-link" @click="emit('close')">CONTINUE EXPLORING ↗</button>
        </div>

        <div v-if="lines.length" class="drawer-footer">
          <div class="drawer-total">
            <span>SUBTOTAL</span>
            <strong>{{ formatPrice(subtotal) }}</strong>
          </div>
          <p>Complimentary delivery included</p>
          <button class="primary-button checkout-button" @click="emit('navigate', '/checkout')">
            CONTINUE TO CHECKOUT <span>↗</span>
          </button>
          <button class="subtle-link" @click="emit('navigate', '/cart')">
            ENTER THE SHOPPING CHAMBER
          </button>
        </div>
      </aside>
    </div>
  </Transition>
</template>
