import { createRouter, createWebHistory } from 'vue-router'
import ShopExperience from '@/views/ShopExperience.vue'

const rooms = [
  { path: '/', name: 'home', room: 'home' },
  { path: '/discover', name: 'discover', room: 'discover' },
  { path: '/shop', name: 'shop', room: 'shop' },
  { path: '/collections', name: 'collections', room: 'collections' },
  { path: '/wishlist', name: 'wishlist', room: 'wishlist' },
  { path: '/cart', name: 'cart', room: 'cart' },
  { path: '/checkout', name: 'checkout', room: 'checkout' },
  { path: '/account', name: 'account', room: 'account' },
  { path: '/orders', name: 'orders', room: 'orders' },
  { path: '/about', name: 'about', room: 'about' },
  { path: '/contact', name: 'contact', room: 'contact' },
]

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    ...rooms.map(({ path, name, room }) => ({
      path,
      name,
      component: ShopExperience,
      meta: { room },
    })),
    {
      path: '/product/:id',
      name: 'product',
      component: ShopExperience,
      meta: { room: 'shop' },
    },
    { path: '/:pathMatch(.*)*', redirect: '/' },
  ],
  scrollBehavior: () => ({ top: 0 }),
})

export default router
