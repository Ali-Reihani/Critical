<script setup lang="ts">
import { onBeforeUnmount, onMounted, watch } from 'vue'
import * as THREE from 'three'
import { gsap } from 'gsap'
import { products, type Product } from '@/data/products'

interface CartSceneLine {
  productId: string
  quantity: number
  colorHex: string
}

const props = defineProps<{
  location: string
  selectedProduct?: string
  selectedColorHex?: string
  cartItems: CartSceneLine[]
}>()
const emit = defineEmits<{
  navigate: [location: string]
  select: [productId: string]
  ready: []
  error: [message: string]
}>()

let renderer: THREE.WebGLRenderer | undefined
let scene: THREE.Scene | undefined
let camera: THREE.PerspectiveCamera | undefined
let keyLight: THREE.DirectionalLight | undefined
let rimLight: THREE.PointLight | undefined
let frame = 0
let resizeObserver: ResizeObserver | undefined
let animationTime = 0
let lastFrameTime = 0
let lastRenderTime = 0
let lastWheelNavigation = 0
let isMobile = false
let reducedMotion = false
let readyEmitted = false
let dragStart: { id: number; x: number; y: number; cameraX: number; cameraY: number; rotationX: number; rotationY: number } | undefined
let dragged = false
const interactive = new THREE.Group()
const cartContents = new THREE.Group()
const productPositions = new Map<string, THREE.Vector3>()
const productFinishMaterials = new Map<string, THREE.MeshPhysicalMaterial[]>()
const productPlatformMaterials = new Map<string, THREE.MeshStandardMaterial[]>()
const raycaster = new THREE.Raycaster()
const pointer = new THREE.Vector2()

const rooms: Record<string, number> = {
  home: 0,
  discover: -15,
  shop: 0,
  collections: 15,
  wishlist: 15,
  cart: 30,
  checkout: 30,
  account: -30,
  orders: -30,
  about: 45,
  contact: 45,
}
const lightMoods: Record<string, { key: string; rim: string }> = {
  home: { key: '#f5ddbc', rim: '#9bb4a8' },
  discover: { key: '#e5d4bd', rim: '#a3b3a5' },
  shop: { key: '#f5ddbc', rim: '#9bb4a8' },
  collections: { key: '#e9cdb1', rim: '#b48f91' },
  wishlist: { key: '#e9cdb1', rim: '#b48f91' },
  cart: { key: '#f0c992', rim: '#ad785a' },
  checkout: { key: '#f0c992', rim: '#ad785a' },
  account: { key: '#cfdfd4', rim: '#7fa196' },
  orders: { key: '#cfdfd4', rim: '#7fa196' },
  about: { key: '#ead9bc', rim: '#9caa9d' },
  contact: { key: '#ead9bc', rim: '#9caa9d' },
}

function material(color: string | number, metalness = 0.3, roughness = 0.32) {
  return new THREE.MeshStandardMaterial({ color, metalness, roughness })
}

function addRoom(x: number, accent: string | number) {
  if (!scene) return
  const room = new THREE.Group()
  room.position.x = x
  const gold = material(accent, 0.7, 0.24)
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(8, 10, 0.38, 96), material('#191b1a', 0.72, 0.36))
  floor.position.y = -2.7
  floor.receiveShadow = true
  room.add(floor)

  const halo = new THREE.Mesh(new THREE.TorusGeometry(6.6, 0.035, 8, 120), gold)
  halo.rotation.x = Math.PI / 2
  halo.position.y = -2.47
  room.add(halo)

  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(3.1, 0.16, 16, 80),
    new THREE.MeshStandardMaterial({ color: accent, metalness: 0.8, roughness: 0.2, emissive: accent, emissiveIntensity: 0.12 }),
  )
  arch.position.set(0, 0.65, -4.4)
  room.add(arch)
  const innerPortal = new THREE.Mesh(
    new THREE.CircleGeometry(2.94, 64),
    new THREE.MeshBasicMaterial({ color: '#202827', transparent: true, opacity: 0.72, side: THREE.DoubleSide }),
  )
  innerPortal.position.set(0, 0.65, -4.45)
  room.add(innerPortal)

  for (let i = 0; i < 10; i += 1) {
    const angle = (i / 10) * Math.PI * 2
    const column = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.22, 4.2 + (i % 3) * 0.75, 12),
      material(i % 2 ? '#373937' : '#272a28', 0.62, 0.3),
    )
    column.position.set(Math.cos(angle) * 7.1, -0.5, Math.sin(angle) * 6.4 - 1)
    column.rotation.z = Math.sin(angle) * 0.08
    room.add(column)
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.25, 16, 12), gold)
    cap.position.copy(column.position).add(new THREE.Vector3(0, 2.2, 0))
    room.add(cap)
  }

  for (let i = 0; i < 3; i += 1) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(4.5 + i * 0.8, 0.018, 6, 120), gold)
    ring.position.set(0, 4.5 + i * 0.4, -1.5)
    ring.rotation.x = Math.PI / 2.9 + i * 0.12
    room.add(ring)
  }
  scene.add(room)
}

function productShape(shape: Product['shape'], color: string, category = '') {
  const finish = new THREE.MeshPhysicalMaterial({
    color,
    metalness: 0.72,
    roughness: 0.2,
    clearcoat: 0.58,
    clearcoatRoughness: 0.18,
  })
  if (category === 'Watches') {
    const group = new THREE.Group()
    const strapTop = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.05, 0.12), finish)
    strapTop.position.y = 0.84
    const strapBottom = new THREE.Mesh(new THREE.BoxGeometry(0.44, 1.05, 0.12), finish)
    strapBottom.position.y = -0.84
    const caseBody = new THREE.Mesh(new THREE.CylinderGeometry(0.72, 0.72, 0.22, 40), finish)
    caseBody.rotation.x = Math.PI / 2
    const face = new THREE.Mesh(
      new THREE.CylinderGeometry(0.58, 0.58, 0.08, 40),
      new THREE.MeshPhysicalMaterial({ color: '#e7dfd1', metalness: 0.15, roughness: 0.12, clearcoat: 0.8 }),
    )
    face.rotation.x = Math.PI / 2
    face.position.z = 0.14
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.16, 16), finish)
    crown.rotation.z = Math.PI / 2
    crown.position.set(0.78, 0, 0)
    group.add(strapTop, strapBottom, caseBody, face, crown)
    group.userData.finishMaterial = finish
    return group
  }
  if (category === 'Designer Bags') {
    const group = new THREE.Group()
    const bag = new THREE.Mesh(new THREE.BoxGeometry(1.45, 1.05, 0.42, 4, 3, 2), finish)
    bag.position.y = -0.22
    const handle = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.055, 10, 32, Math.PI), finish)
    handle.position.set(0, 0.48, 0)
    handle.rotation.z = Math.PI
    const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.16, 0.09), material('#d1b58a', 0.85, 0.18))
    clasp.position.set(0, -0.08, 0.24)
    const emblemMaterial = material('#d1b58a', 0.88, 0.18)
    const emblem = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.025, 8, 36), emblemMaterial)
    emblem.position.set(0, -0.2, 0.245)
    const monogram = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.025, 8, 28, Math.PI * 1.55), emblemMaterial)
    monogram.position.set(0, -0.2, 0.275)
    monogram.rotation.z = Math.PI * 0.23
    group.add(bag, handle, clasp, emblem, monogram)
    group.userData.finishMaterial = finish
    return group
  }
  if (category === 'Perfumes') {
    const group = new THREE.Group()
    const glass = new THREE.MeshPhysicalMaterial({
      color,
      metalness: 0.05,
      roughness: 0.12,
      transparent: true,
      opacity: 0.78,
      clearcoat: 1,
    })
    const bottle = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.68, 1.35, 40), glass)
    bottle.position.y = -0.28
    const shoulders = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.58, 0.32, 40), glass)
    shoulders.position.y = 0.55
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.22, 24), finish)
    neck.position.y = 0.78
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.34, 32), finish)
    cap.position.y = 1.02
    group.add(bottle, shoulders, neck, cap)
    group.userData.finishMaterial = finish
    return group
  }
  if (category === 'Premium Accessories') {
    if (shape === 'torus') {
      const group = new THREE.Group()
      for (const x of [-0.58, 0.58]) {
        const frame = new THREE.Mesh(new THREE.TorusGeometry(0.42, 0.055, 10, 32), finish)
        frame.position.set(x, 0.15, 0)
        frame.scale.y = 0.72
        group.add(frame)
      }
      const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.055, 0.055), finish)
      bridge.position.y = 0.18
      for (const x of [-0.58, 0.58]) {
        const arm = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.95), finish)
        arm.position.set(x, 0.15, -0.45)
        arm.rotation.x = -0.12
        group.add(arm)
      }
      group.add(bridge)
      group.userData.finishMaterial = finish
      return group
    }
    if (shape === 'sphere') {
      const group = new THREE.Group()
      for (const x of [-0.5, 0.5]) {
        const earring = new THREE.Mesh(new THREE.SphereGeometry(0.38, 28, 20), finish)
        earring.position.set(x, 0, 0)
        const stone = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.22, 0),
          new THREE.MeshPhysicalMaterial({ color: '#d9d2bf', metalness: 0.18, roughness: 0.08, clearcoat: 1 }),
        )
        stone.position.set(x, -0.48, 0)
        group.add(earring, stone)
      }
      group.userData.finishMaterial = finish
      return group
    }
    const group = new THREE.Group()
    for (const side of [-1, 1]) {
      const shoe = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.32, 1.28, 3, 2, 3), finish)
      shoe.position.set(side * 0.48, -0.22, 0)
      shoe.rotation.y = side * 0.08
      const toe = new THREE.Mesh(new THREE.SphereGeometry(0.38, 24, 16), finish)
      toe.scale.set(1, 0.55, 1.15)
      toe.position.set(side * 0.48, -0.18, 0.68)
      group.add(shoe, toe)
    }
    group.userData.finishMaterial = finish
    return group
  }
  if (shape === 'sphere') {
    const object = new THREE.Mesh(new THREE.SphereGeometry(0.95, 40, 28), finish)
    object.userData.finishMaterial = finish
    return object
  }
  if (shape === 'torus') {
    const group = new THREE.Group()
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.78, 0.24, 20, 56), finish)
    ring.rotation.x = Math.PI / 3.2
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.4, 24, 18), material('#ede0cb', 0.35, 0.22))
    group.add(ring, core)
    group.userData.finishMaterial = finish
    return group
  }
  if (shape === 'vase') {
    const profile = [
      new THREE.Vector2(0.06, -0.78),
      new THREE.Vector2(0.42, -0.76),
      new THREE.Vector2(0.58, -0.48),
      new THREE.Vector2(0.55, -0.08),
      new THREE.Vector2(0.76, 0.24),
      new THREE.Vector2(0.68, 0.56),
      new THREE.Vector2(0.4, 0.73),
      new THREE.Vector2(0.25, 0.75),
      new THREE.Vector2(0.24, 0.88),
      new THREE.Vector2(0.06, 0.88),
    ]
    const object = new THREE.Mesh(new THREE.LatheGeometry(profile, 40), finish)
    object.userData.finishMaterial = finish
    return object
  }
  if (shape === 'pendant') {
    const group = new THREE.Group()
    const globe = new THREE.Mesh(
      new THREE.SphereGeometry(0.68, 32, 24),
      new THREE.MeshPhysicalMaterial({
        color: '#f1dfbf',
        emissive: '#ad8350',
        emissiveIntensity: 0.22,
        roughness: 0.24,
        metalness: 0.12,
        clearcoat: 0.8,
      }),
    )
    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.32, 0.26, 24), finish)
    cap.position.y = 0.72
    const cable = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.42, 8), finish)
    cable.position.y = 1.05
    group.add(globe, cap, cable)
    group.userData.finishMaterial = finish
    return group
  }
  if (shape === 'chair') {
    const group = new THREE.Group()
    const seat = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.28, 1.05), finish)
    seat.position.y = -0.05
    const back = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.86, 0.2), finish)
    back.position.set(0, 0.48, -0.42)
    group.add(seat, back)
    for (const x of [-0.46, 0.46]) {
      for (const z of [-0.38, 0.38]) {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.78, 10), finish)
        leg.position.set(x, -0.55, z)
        group.add(leg)
      }
    }
    group.userData.finishMaterial = finish
    return group
  }
  if (shape === 'lamp') {
    const group = new THREE.Group()
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.5, 0.14, 32), finish)
    base.position.y = -0.62
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.07, 0.78, 12), finish)
    stem.position.y = -0.12
    const arch = new THREE.Mesh(new THREE.TorusGeometry(0.48, 0.075, 16, 40, Math.PI), finish)
    arch.rotation.z = Math.PI
    arch.position.set(0, 0.48, 0)
    const shade = new THREE.Mesh(
      new THREE.ConeGeometry(0.42, 0.5, 32),
      new THREE.MeshPhysicalMaterial({ color: '#edddbF', roughness: 0.28, metalness: 0.18, emissive: '#8b6538', emissiveIntensity: 0.14 }),
    )
    shade.position.set(0.48, 0.3, 0)
    group.add(base, stem, arch, shade)
    group.userData.finishMaterial = finish
    return group
  }
  if (shape === 'table') {
    const group = new THREE.Group()
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.82, 0.82, 0.16, 40), finish)
    top.position.y = 0.48
    const column = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.36, 0.85, 24), finish)
    column.position.y = -0.02
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.63, 0.12, 32), finish)
    foot.position.y = -0.5
    group.add(top, column, foot)
    group.userData.finishMaterial = finish
    return group
  }
  if (shape === 'cylinder') {
    const object = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.9, 1.5, 36), finish)
    object.userData.finishMaterial = finish
    return object
  }
  const object = new THREE.Mesh(new THREE.BoxGeometry(1.48, 1.2, 1.04, 2, 2, 2), finish)
  object.userData.finishMaterial = finish
  return object
}

function setProductColor(productId: string, color: string) {
  productFinishMaterials.get(productId)?.forEach((finish) => finish.color.set(color))
}

function setSelectedProduct(productId?: string) {
  productPlatformMaterials.forEach((materials, id) => {
    materials.forEach((platform) => {
      platform.emissive.set(id === productId ? '#664c2a' : '#000000')
      platform.emissiveIntensity = id === productId ? 0.5 : 0
    })
  })
}

function addProducts() {
  if (!scene) return
  productFinishMaterials.clear()
  productPlatformMaterials.clear()
  ;[0, 15].forEach((roomX, roomIndex) => {
    products.forEach((product, index) => {
      const group = new THREE.Group()
      const baseX = roomX - 4.7 + (index % 3) * 4.7
      const baseZ = index < 3 ? 0.7 : -1.9
      const platformMaterial = material(index % 2 ? '#383733' : '#554a3b', 0.78, 0.24)
      const platform = new THREE.Mesh(
        new THREE.CylinderGeometry(1.55, 1.72, 0.24, 48),
        platformMaterial,
      )
      platform.position.y = -1.94
      const rimMaterial = material('#cfb48d', 0.88, 0.16)
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.49, 0.035, 8, 64), rimMaterial)
      rim.rotation.x = Math.PI / 2
      rim.position.y = -1.79
      const object = productShape(product.shape, product.color, product.category)
      object.position.y = -0.25
      object.scale.setScalar(1.14)
      object.userData.productId = product.id
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.7, 12), material('#d3b88f', 0.8, 0.2))
      stem.position.y = -1.35
      group.add(platform, rim, object, stem)
      group.position.set(baseX, 0, baseZ)
      group.userData.productId = product.id
      group.traverse((child) => {
        child.userData.productId = product.id
        if (child instanceof THREE.Mesh) {
          child.castShadow = true
          child.receiveShadow = true
        }
      })
      const finish = object.userData.finishMaterial as THREE.MeshPhysicalMaterial
      const finishes = productFinishMaterials.get(product.id) ?? []
      finishes.push(finish)
      productFinishMaterials.set(product.id, finishes)
      const platforms = productPlatformMaterials.get(product.id) ?? []
      platforms.push(platformMaterial, rimMaterial)
      productPlatformMaterials.set(product.id, platforms)
      if (roomIndex === 0) productPositions.set(product.id, new THREE.Vector3(baseX, 0, baseZ))
      interactive.add(group)
    })
  })
  scene.add(interactive)
}

function addCartChamber() {
  if (!scene) return
  const chamber = new THREE.Group()
  chamber.position.set(30, -0.55, -0.4)
  const glass = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 48, 32),
    new THREE.MeshPhysicalMaterial({ color: '#b8c5bb', metalness: 0.3, roughness: 0.12, transparent: true, opacity: 0.12, side: THREE.DoubleSide }),
  )
  glass.scale.set(1.35, 0.88, 0.82)
  const cradle = new THREE.Mesh(new THREE.TorusGeometry(2.25, 0.1, 16, 72), material('#c7a77e', 0.86, 0.2))
  cradle.rotation.x = Math.PI / 2
  cradle.scale.set(1.3, 0.83, 1)
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.5, 0.18, 64), material('#373735', 0.82, 0.2))
  floor.position.y = -1.95
  const rim = new THREE.Mesh(new THREE.TorusGeometry(2.43, 0.035, 8, 72), material('#d3b88f', 0.9, 0.15))
  rim.rotation.x = Math.PI / 2
  rim.position.y = -1.83
  chamber.add(glass, cradle, floor, rim, cartContents)
  scene.add(chamber)
  syncCartProducts(props.cartItems)
}

function syncCartProducts(lines: CartSceneLine[]) {
  while (cartContents.children.length) {
    const child = cartContents.children[0]
    if (!child) break
    cartContents.remove(child)
    child.traverse((object) => {
      if (object instanceof THREE.Mesh) {
        object.geometry.dispose()
        const materials = Array.isArray(object.material) ? object.material : [object.material]
        materials.forEach((item) => item.dispose())
      }
    })
  }
  const contents = lines.flatMap((line) => {
    const product = products.find((item) => item.id === line.productId)
    return product ? Array.from({ length: Math.min(line.quantity, 3) }, () => ({ product, colorHex: line.colorHex })) : []
  })
  contents.forEach(({ product, colorHex }, index) => {
    const object = productShape(product.shape, colorHex, product.category)
    const column = index % 3
    const row = Math.floor(index / 3)
    object.position.set((column - 1) * 0.9, -0.5 + row * 0.7, column === 1 ? -0.3 : 0.25)
    object.scale.setScalar(0.72)
    object.userData.productId = product.id
    gsap.from(object.scale, { x: 0.15, y: 0.15, z: 0.15, duration: 0.45, ease: 'back.out(1.7)' })
    cartContents.add(object)
  })
}

function addPortals() {
  if (!scene) return
  const destinations = [
    { location: 'discover', x: -15, color: '#a89070' },
    { location: 'collections', x: 15, color: '#b7a079' },
    { location: 'cart', x: 30, color: '#b8896a' },
    { location: 'account', x: -30, color: '#8fa19b' },
    { location: 'about', x: 45, color: '#b4a47f' },
  ]
  destinations.forEach(({ location, x, color }) => {
    addRoom(x, color)
    const portal = new THREE.Mesh(
      new THREE.TorusGeometry(2.45, 0.2, 18, 72),
      new THREE.MeshStandardMaterial({ color, metalness: 0.8, roughness: 0.2, emissive: color, emissiveIntensity: 0.1 }),
    )
    portal.position.set(x, 0.1, 1.2)
    portal.userData.location = location
    scene?.add(portal)
    const disc = new THREE.Mesh(
      new THREE.CircleGeometry(2.25, 64),
      new THREE.MeshBasicMaterial({ color: '#b8a98c', transparent: true, opacity: 0.14, side: THREE.DoubleSide }),
    )
    disc.position.set(x, 0.1, 1.3)
    disc.userData.location = location
    scene?.add(disc)
  })
  addRoom(0, '#c9ae83')
}

function goTo(location: string, productId?: string) {
  if (!camera) return
  const mood = lightMoods[location] ?? lightMoods.home!
  const keyColor = new THREE.Color(mood.key)
  const rimColor = new THREE.Color(mood.rim)
  if (keyLight) {
    gsap.to(keyLight.color, {
      r: keyColor.r,
      g: keyColor.g,
      b: keyColor.b,
      duration: reducedMotion ? 0.35 : 1.45,
      overwrite: 'auto',
    })
  }
  if (rimLight) {
    gsap.to(rimLight.color, {
      r: rimColor.r,
      g: rimColor.g,
      b: rimColor.b,
      duration: reducedMotion ? 0.35 : 1.45,
      overwrite: 'auto',
    })
  }
  const productPosition = productId ? productPositions.get(productId) : undefined
  const x = productPosition?.x ?? rooms[location] ?? 0
  const targetPosition = productPosition
    ? new THREE.Vector3(x - 1.2, 1.7, productPosition.z + 8)
    : new THREE.Vector3(x, 1.7, 12.5)
  const look = productPosition
    ? new THREE.Vector3(x + 0.8, -0.3, productPosition.z)
    : new THREE.Vector3(x, 0.1, -3.2)
  gsap.to(camera.position, {
    x: targetPosition.x,
    y: targetPosition.y,
    z: targetPosition.z,
    duration: reducedMotion ? 0.35 : 1.45,
    ease: 'power3.inOut',
    overwrite: 'auto',
  })
  gsap.to(camera.rotation, {
    x: Math.atan2(look.y - targetPosition.y, Math.hypot(look.x - targetPosition.x, look.z - targetPosition.z)),
    y: Math.atan2(look.x - targetPosition.x, targetPosition.z - look.z),
    duration: reducedMotion ? 0.35 : 1.45,
    ease: 'power3.inOut',
    overwrite: 'auto',
  })
}

const journey = ['home', 'discover', 'shop', 'collections', 'cart', 'about']

function onWheel(event: WheelEvent) {
  if (Math.abs(event.deltaY) < 24) return
  const now = performance.now()
  if (now - lastWheelNavigation < 850) {
    event.preventDefault()
    return
  }
  const current = journey.indexOf(props.location)
  if (current < 0) return
  const next = Math.max(0, Math.min(journey.length - 1, current + Math.sign(event.deltaY)))
  if (next === current) return
  event.preventDefault()
  lastWheelNavigation = now
  emit('navigate', journey[next]!)
}

function onPointerDown(event: PointerEvent) {
  if (!camera || !renderer) return
  dragStart = {
    id: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    cameraX: camera.position.x,
    cameraY: camera.position.y,
    rotationX: camera.rotation.x,
    rotationY: camera.rotation.y,
  }
  dragged = false
  renderer.domElement.setPointerCapture(event.pointerId)
}

function onPointerMove(event: PointerEvent) {
  if (!dragStart || !camera || dragStart.id !== event.pointerId) return
  const deltaX = event.clientX - dragStart.x
  const deltaY = event.clientY - dragStart.y
  if (Math.abs(deltaX) + Math.abs(deltaY) > 5) dragged = true
  if (!dragged) return
  camera.position.x = dragStart.cameraX - deltaX * 0.016
  camera.position.y = Math.max(-1.5, Math.min(7, dragStart.cameraY + deltaY * 0.012))
  camera.rotation.y = dragStart.rotationY - deltaX * 0.0014
  camera.rotation.x = Math.max(-0.2, Math.min(0.35, dragStart.rotationX + deltaY * 0.0007))
}

function onPointerUp(event: PointerEvent) {
  if (!dragStart || !camera || !renderer || dragStart.id !== event.pointerId) return
  const wasDragged = dragged
  dragStart = undefined
  if (renderer.domElement.hasPointerCapture(event.pointerId)) renderer.domElement.releasePointerCapture(event.pointerId)
  if (wasDragged) return
  if (!renderer || !camera) return
  const bounds = renderer.domElement.getBoundingClientRect()
  pointer.set(((event.clientX - bounds.left) / bounds.width) * 2 - 1, -((event.clientY - bounds.top) / bounds.height) * 2 + 1)
  raycaster.setFromCamera(pointer, camera)
  const hit = raycaster.intersectObjects(interactive.children, true).find((item) => item.object.userData.productId)
  if (hit?.object.userData.productId) {
    emit('select', hit.object.userData.productId as string)
    return
  }
  const portal = raycaster.intersectObjects(scene?.children ?? [], true).find((item) => item.object.userData.location)
  if (portal?.object.userData.location) emit('navigate', portal.object.userData.location as string)
}

function render() {
  if (!renderer || !scene || !camera) return
  const now = performance.now()
  if (document.hidden) return
  const minimumFrameTime = isMobile ? 1000 / 30 : reducedMotion ? 1000 / 24 : 0
  if (minimumFrameTime && now - lastRenderTime < minimumFrameTime) {
    frame = requestAnimationFrame(render)
    return
  }
  const delta = lastFrameTime ? Math.min((now - lastFrameTime) / 1000, 0.05) : 0
  lastFrameTime = now
  lastRenderTime = now
  if (!reducedMotion) {
    animationTime += delta
    interactive.children.forEach((group, index) => {
      group.position.y = Math.sin(animationTime * 0.7 + index * 0.9) * 0.08
      const object = group.children[2]
      if (object) object.rotation.y += delta * (group.userData.productId === props.selectedProduct ? 0.45 : 0.12)
    })
  }
  renderer.render(scene, camera)
  if (!readyEmitted) {
    readyEmitted = true
    emit('ready')
  }
  frame = requestAnimationFrame(render)
}

function resize() {
  if (!renderer || !camera) return
  const { clientWidth, clientHeight } = renderer.domElement.parentElement ?? renderer.domElement
  if (!clientWidth || !clientHeight) return
  renderer.setSize(clientWidth, clientHeight, false)
  camera.aspect = clientWidth / clientHeight
  camera.updateProjectionMatrix()
}

function onVisibilityChange() {
  if (document.hidden) cancelAnimationFrame(frame)
  else {
    lastFrameTime = 0
    frame = requestAnimationFrame(render)
  }
}

onMounted(() => {
  const canvas = document.querySelector<HTMLCanvasElement>('#world-canvas')
  if (!canvas) {
    emit('error', 'The showroom canvas could not be found.')
    return
  }
  isMobile = window.matchMedia('(max-width: 700px)').matches
  reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  scene = new THREE.Scene()
  scene.background = new THREE.Color('#111514')
  scene.fog = new THREE.FogExp2('#111514', 0.012)
  camera = new THREE.PerspectiveCamera(42, 1, 0.1, 220)
  camera.position.set(0, 2.4, 14)

  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false, powerPreference: 'high-performance' })
  } catch (error) {
    console.error('Unable to initialize the 3D showroom.', error)
    emit('error', '3D rendering is unavailable in this browser.')
    return
  }
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, isMobile ? 1.2 : 1.6))
  renderer.shadowMap.enabled = !isMobile
  renderer.outputColorSpace = THREE.SRGBColorSpace
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.08

  scene.add(new THREE.HemisphereLight('#e2d7c6', '#1d2927', 1.45))
  keyLight = new THREE.DirectionalLight('#f5ddbc', 4.1)
  keyLight.position.set(-5, 9, 7)
  keyLight.castShadow = !isMobile
  scene.add(keyLight)
  rimLight = new THREE.PointLight('#9bb4a8', 22, 34)
  rimLight.position.set(4, 3, -5)
  scene.add(rimLight)

  const starGeometry = new THREE.BufferGeometry()
  const starCount = isMobile ? 320 : 900
  const starPositions = new Float32Array(starCount * 3)
  for (let i = 0; i < starCount; i += 1) {
    starPositions[i * 3] = (Math.random() - 0.5) * 130
    starPositions[i * 3 + 1] = (Math.random() - 0.2) * 70
    starPositions[i * 3 + 2] = -Math.random() * 100
  }
  starGeometry.setAttribute('position', new THREE.BufferAttribute(starPositions, 3))
  scene.add(new THREE.Points(starGeometry, new THREE.PointsMaterial({ color: '#d9c5a5', size: 0.045, transparent: true, opacity: 0.75 })))

  addPortals()
  addProducts()
  setSelectedProduct(props.selectedProduct)
  addCartChamber()
  resizeObserver = new ResizeObserver(resize)
  resizeObserver.observe(canvas.parentElement ?? canvas)
  window.addEventListener('resize', resize)
  canvas.addEventListener('pointerdown', onPointerDown)
  canvas.addEventListener('pointermove', onPointerMove)
  canvas.addEventListener('pointerup', onPointerUp)
  canvas.addEventListener('pointercancel', onPointerUp)
  canvas.addEventListener('wheel', onWheel, { passive: false })
  resize()
  goTo(props.location, props.selectedProduct)
  if (props.selectedProduct && props.selectedColorHex) {
    setProductColor(props.selectedProduct, props.selectedColorHex)
  }
  document.addEventListener('visibilitychange', onVisibilityChange)
  render()
})

watch(
  () => [props.location, props.selectedProduct] as const,
  ([location, productId]) => goTo(location, productId),
)

watch(
  () => [props.selectedProduct, props.selectedColorHex] as const,
  ([productId, colorHex]) => {
    if (productId && colorHex) setProductColor(productId, colorHex)
  },
)

watch(() => props.selectedProduct, setSelectedProduct)

watch(() => props.cartItems, syncCartProducts, { deep: true })

onBeforeUnmount(() => {
  cancelAnimationFrame(frame)
  resizeObserver?.disconnect()
  window.removeEventListener('resize', resize)
  document.removeEventListener('visibilitychange', onVisibilityChange)
  const canvas = renderer?.domElement
  canvas?.removeEventListener('pointerdown', onPointerDown)
  canvas?.removeEventListener('pointermove', onPointerMove)
  canvas?.removeEventListener('pointerup', onPointerUp)
  canvas?.removeEventListener('pointercancel', onPointerUp)
  canvas?.removeEventListener('wheel', onWheel)
  if (camera) {
    gsap.killTweensOf(camera.position)
    gsap.killTweensOf(camera.rotation)
  }
  scene?.traverse((object) => {
    if (object instanceof THREE.Mesh || object instanceof THREE.Points) {
      object.geometry.dispose()
      const materials = Array.isArray(object.material) ? object.material : [object.material]
      materials.forEach((item) => item.dispose())
    }
  })
  renderer?.dispose()
  renderer = undefined
})
</script>

<template>
  <canvas
    id="world-canvas"
    class="world-canvas"
    aria-label="Interactive three-dimensional showroom. Select a floating product or portal to explore."
  />
</template>

<style scoped>
.world-canvas {
  display: block;
  width: 100%;
  height: 100%;
  touch-action: none;
  cursor: grab;
}

.world-canvas:active {
  cursor: grabbing;
}
</style>
