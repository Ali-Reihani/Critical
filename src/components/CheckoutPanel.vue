<script setup lang="ts">
import { reactive, ref } from 'vue'
import { formatPrice } from '@/data/products'
import { useShopStore, type CartLineItem } from '@/stores/shop'

defineProps<{
  title: string
  subtitle: string
  cartItems: CartLineItem[]
  subtotal: number
}>()

const emit = defineEmits<{
  navigate: [path: string]
}>()

const shop = useShopStore()
const orderPlaced = ref(false)
const orderReference = ref('')
const checkout = reactive({
  name: '',
  email: '',
  address: '',
  city: '',
  postal: '',
  delivery: 'Complimentary delivery',
  payment: 'Secure payment link',
})

function placeOrder() {
  if (!shop.cartItems.length) return

  orderReference.value = `CR-${Math.random().toString(36).slice(2, 8).toUpperCase()}`
  orderPlaced.value = true
  shop.cart.splice(0)
}
</script>

<template>
  <section class="checkout-panel">
    <template v-if="orderPlaced">
      <p class="eyebrow"><span class="eyebrow-line"></span> IT’S YOURS</p>
      <span class="success-mark">✳</span>
      <h1>Consider it<br /><em>on its way.</em></h1>
      <p class="panel-intro">
        Order {{ orderReference }} is confirmed. We’ll send the details to {{ checkout.email }}.
      </p>
      <button class="text-cta" @click="emit('navigate', '/shop')">
        Return to the showroom <span class="cta-arrow">↗</span>
      </button>
    </template>

    <template v-else>
      <p class="eyebrow"><span class="eyebrow-line"></span> CHECKOUT</p>
      <h1>{{ title }}</h1>
      <p class="panel-intro">{{ subtitle }}</p>

      <form v-if="cartItems.length" class="checkout-form" @submit.prevent="placeOrder">
        <div class="form-section">
          <h2>YOUR DETAILS</h2>
          <label class="input-label">
            Full name
            <input v-model.trim="checkout.name" required autocomplete="name" placeholder="Name on the order" />
          </label>
          <label class="input-label">
            Email address
            <input
              v-model.trim="checkout.email"
              required
              type="email"
              autocomplete="email"
              placeholder="you@example.com"
            />
          </label>
        </div>

        <div class="form-section">
          <h2>DELIVERY ADDRESS</h2>
          <label class="input-label">
            Street address
            <input
              v-model.trim="checkout.address"
              required
              autocomplete="street-address"
              placeholder="Street and number"
            />
          </label>
          <div class="input-row">
            <label class="input-label">
              City
              <input v-model.trim="checkout.city" required autocomplete="address-level2" placeholder="City" />
            </label>
            <label class="input-label">
              Postal code
              <input
                v-model.trim="checkout.postal"
                required
                autocomplete="postal-code"
                placeholder="Postal code"
              />
            </label>
          </div>
        </div>

        <div class="form-section">
          <h2>DELIVERY & PAYMENT</h2>
          <label class="input-label">
            Delivery method
            <select v-model="checkout.delivery">
              <option>Complimentary delivery</option>
              <option>Express delivery — $25</option>
            </select>
          </label>
          <label class="input-label">
            Payment method
            <select v-model="checkout.payment">
              <option>Secure payment link</option>
              <option>Bank transfer</option>
            </select>
          </label>
          <p class="payment-note">
            Your selected payment method: {{ checkout.payment }}. We’ll send the secure instructions with your confirmation.
          </p>
        </div>

        <div class="checkout-total">
          <span>ORDER TOTAL</span>
          <strong>{{ formatPrice(subtotal + (checkout.delivery.startsWith('Express') ? 25 : 0)) }}</strong>
        </div>
        <button class="primary-button checkout-button" type="submit">
          PLACE YOUR ORDER <span>↗</span>
        </button>
      </form>

      <div v-else class="empty-state">
        <p>Your chamber is empty.</p>
        <button class="text-cta" @click="emit('navigate', '/shop')">
          Find something lasting <span class="cta-arrow">↗</span>
        </button>
      </div>
    </template>
  </section>
</template>
