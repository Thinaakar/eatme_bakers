import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import type { CakeQuality } from './quality'

type Props = {
  quality: CakeQuality
  dragging: { current: boolean }
  dragOffset: { current: number }
  replayToken: number
  positionX?: number
  onChapter?: (label: string) => void
  onComplete?: () => void
}

// Single source of truth: slightly wider than tall (~1.40 : 1 diameter:height)
const CAKE_R = 1.05 // diameter 2.10
const CAKE_H = 1.50 // 2.10 / 1.50 = 1.40 : 1
const CAKE_BEVEL = 0.085
const CAKE_BASE_Y = 0.002 // rests flush above stand top surface (0.000) with zero z-fighting
const CAKE_TOP_Y = CAKE_BASE_Y + CAKE_H // 1.502
const LAYER_H = CAKE_H / 3 // 0.50 (internal build-up layers)
const STAND_BOTTOM_Y = -0.58

function seededNoise(i: number, seed: number) {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453
  return x - Math.floor(x)
}

// Fine upward palette-knife whipped cream normal map (tangent-space RGB)
function createWhippedCreamNormalMap() {
  if (typeof document === 'undefined') return null
  const w = 512
  const h = 256
  const heights = new Float32Array(w * h)

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const u = x / w
      const v = y / h
      // Gentle upward vertical palette-knife strokes + soft wavy cross-ripples
      const stroke =
        Math.sin(u * Math.PI * 36 + Math.sin(v * Math.PI * 4) * 0.85) * 0.28 +
        Math.sin(u * Math.PI * 84 + v * Math.PI * 6) * 0.14 +
        Math.sin(v * Math.PI * 14 + Math.cos(u * Math.PI * 22) * 0.7) * 0.22 +
        Math.sin(v * Math.PI * 30 + u * Math.PI * 10) * 0.1
      // Fine whipped micro-texture
      const micro = (seededNoise(x + y * w, 7) - 0.5) * 0.18
      heights[y * w + x] = stroke + micro
    }
  }

  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const img = ctx.createImageData(w, h)
    const strength = 1.65
    for (let y = 0; y < h; y++) {
      const yUp = (y - 1 + h) % h
      const yDn = (y + 1) % h
      for (let x = 0; x < w; x++) {
        const xLt = (x - 1 + w) % w
        const xRt = (x + 1) % w
        const dx = (heights[y * w + xRt] - heights[y * w + xLt]) * strength
        const dy = (heights[yDn * w + x] - heights[yUp * w + x]) * strength
        const dz = 1.0
        const inv = 1 / Math.hypot(dx, dy, dz)
        const idx = (y * w + x) * 4
        img.data[idx] = Math.round((-dx * inv * 0.5 + 0.5) * 255)
        img.data[idx + 1] = Math.round((-dy * inv * 0.5 + 0.5) * 255)
        img.data[idx + 2] = Math.round((dz * inv * 0.5 + 0.5) * 255)
        img.data[idx + 3] = 255
      }
    }
    ctx.putImageData(img, 0, 0)
  }

  const tex = new THREE.CanvasTexture(canvas)
  tex.wrapS = THREE.RepeatWrapping
  tex.wrapT = THREE.RepeatWrapping
  tex.repeat.set(3, 1.4)
  tex.needsUpdate = true
  return tex
}

// White ceramic pedestal stand (#FAF8F5): flared foot, slender waist, wide platter resting surface at y = 0
function createPedestalStandGeometry(radialSegs: number) {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, STAND_BOTTOM_Y),
    new THREE.Vector2(0.76, STAND_BOTTOM_Y),
    new THREE.Vector2(0.79, STAND_BOTTOM_Y + 0.02),
    new THREE.Vector2(0.75, STAND_BOTTOM_Y + 0.065),
    new THREE.Vector2(0.56, STAND_BOTTOM_Y + 0.13),
    new THREE.Vector2(0.32, STAND_BOTTOM_Y + 0.21),
    new THREE.Vector2(0.24, STAND_BOTTOM_Y + 0.28),
    new THREE.Vector2(0.25, STAND_BOTTOM_Y + 0.36),
    new THREE.Vector2(0.36, STAND_BOTTOM_Y + 0.43),
    new THREE.Vector2(0.78, -0.095),
    new THREE.Vector2(1.24, -0.05),
    new THREE.Vector2(1.38, -0.008),
    new THREE.Vector2(1.42, 0.024),
    new THREE.Vector2(1.40, 0.048),
    new THREE.Vector2(1.32, 0.046),
    new THREE.Vector2(1.20, 0.006),
    new THREE.Vector2(1.06, 0.0),
    new THREE.Vector2(0, 0.0),
  ]
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  geo.computeVertexNormals()
  return geo
}

// Exact outer side radius of the rounded cake body at any height y (0..CAKE_H)
function cakeBodyRadiusAt(y: number) {
  const b = CAKE_BEVEL
  if (y < b) {
    const t = Math.max(0, y / b)
    const a = -Math.PI / 2 + (Math.PI / 2) * t
    return CAKE_R - b + Math.cos(a) * b
  }
  if (y > CAKE_H - b) {
    const t = Math.max(0, Math.min(1, (y - (CAKE_H - b)) / b))
    const a = (Math.PI / 2) * t
    return CAKE_R - b + Math.cos(a) * b
  }
  return CAKE_R
}

// Hand-spread whipped cream cake body (~1.4:1) with softly rounded edges & gentle upward trowel unevenness
function createWhippedCakeBodyGeometry(radialSegs: number) {
  const r = CAKE_R
  const h = CAKE_H
  const b = CAKE_BEVEL
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0), new THREE.Vector2(r - b, 0)]
  for (let i = 1; i <= 6; i++) {
    const a = -Math.PI / 2 + (Math.PI / 2) * (i / 6)
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, b + Math.sin(a) * b))
  }
  const sideSteps = 18
  for (let i = 1; i < sideSteps; i++) {
    const t = i / sideSteps
    const y = b + t * (h - b * 2)
    // Very gentle handcrafted fullness (not horizontal stripes!)
    const swell = Math.sin(t * Math.PI) * 0.008
    pts.push(new THREE.Vector2(r + swell, y))
  }
  for (let i = 0; i <= 6; i++) {
    const a = (Math.PI / 2) * (i / 6)
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, h - b + Math.sin(a) * b))
  }
  pts.push(new THREE.Vector2(0, h))
  const geo = new THREE.LatheGeometry(pts, radialSegs)

  // Add subtle non-repeating upward palette-knife organic unevenness along the side wall
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    const z = pos.getZ(i)
    const rad = Math.hypot(x, z)
    if (rad > r - 0.12 && y > b * 0.6 && y < h - b * 0.6) {
      const a = Math.atan2(z, x)
      const stroke =
        Math.sin(a * 11 + y * 2.2) * 0.006 +
        Math.cos(a * 19 - y * 1.6) * 0.004 +
        Math.sin(a * 7 + 0.5) * 0.004
      const scale = (rad + stroke) / rad
      pos.setX(i, x * scale)
      pos.setZ(i, z * scale)
    }
  }
  geo.computeVertexNormals()
  return geo
}

// Softly rounded sponge/cream tier used during the build-up animation
function createBuildTierGeometry(height: number, radialSegs: number) {
  const r = CAKE_R - CAKE_BEVEL - 0.01
  const b = 0.045
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0), new THREE.Vector2(r - b, 0)]
  for (let i = 1; i <= 4; i++) {
    const a = -Math.PI / 2 + (Math.PI / 2) * (i / 4)
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, b + Math.sin(a) * b))
  }
  for (let i = 0; i <= 4; i++) {
    const a = (Math.PI / 2) * (i / 4)
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, height - b + Math.sin(a) * b))
  }
  pts.push(new THREE.Vector2(0, height))
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  geo.computeVertexNormals()
  return geo
}

// Clean, smooth cylindrical buttercream filling layer sandwiched naturally between sponge tiers.
// Pure LatheGeometry with flat top/bottom contact faces and softly rounded outer cream edges
// (no bumps, ripples, bubbles, or decorative piping).
function createButtercreamFillingGeometry(radialSegs: number) {
  const outerR = CAKE_R - CAKE_BEVEL + 0.018 // 0.983: evenly visible past sponge (0.955), cleanly inside coat (1.05)
  const halfH = 0.044 // realistic ~0.088 cream thickness spanning solidly across the tier seam
  const edgeR = 0.028 // soft rounded cream edge radius
  const flatR = outerR - edgeR
  const innerY = halfH - edgeR

  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, -halfH),
    new THREE.Vector2(flatR, -halfH),
  ]
  const arcSteps = 10
  for (let i = 1; i <= arcSteps; i++) {
    const a = -Math.PI / 2 + (Math.PI * i) / arcSteps
    const r = flatR + Math.cos(a) * edgeR
    const y = (a < 0 ? -innerY : innerY) + Math.sin(a) * edgeR
    pts.push(new THREE.Vector2(r, y))
  }
  pts.push(new THREE.Vector2(flatR, halfH))
  pts.push(new THREE.Vector2(0, halfH))

  const geo = new THREE.LatheGeometry(pts, radialSegs)
  geo.computeVertexNormals()
  return geo
}

// Outward-verified ridged star-nozzle tube generator
function createRidgedTubeGeometry(
  curve: THREE.CatmullRomCurve3,
  tubularSegs: number,
  radialSegs: number,
  radiusAt: (u: number) => number,
  fluteCount: number,
  fluteDepth: number,
) {
  const frames = curve.computeFrenetFrames(tubularSegs, false)
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const p = new THREE.Vector3()
  const v = new THREE.Vector3()

  for (let i = 0; i <= tubularSegs; i++) {
    const u = i / tubularSegs
    curve.getPointAt(u, p)
    const N = frames.normals[i]
    const B = frames.binormals[i]
    const baseR = radiusAt(u)
    for (let j = 0; j <= radialSegs; j++) {
      const theta = (j / radialSegs) * Math.PI * 2
      const flute = 1 + fluteDepth * Math.cos(theta * fluteCount)
      const r = baseR * flute
      v.copy(p).addScaledVector(N, r * Math.cos(theta)).addScaledVector(B, r * Math.sin(theta))
      positions.push(v.x, v.y, v.z)
      uvs.push(u, j / radialSegs)
    }
  }

  const stride = radialSegs + 1
  for (let i = 0; i < tubularSegs; i++) {
    for (let j = 0; j < radialSegs; j++) {
      const a = i * stride + j
      const b = (i + 1) * stride + j
      const c = (i + 1) * stride + (j + 1)
      const d = i * stride + (j + 1)
      indices.push(a, d, b)
      indices.push(b, d, c)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Star-nozzle rosette built with real ridged star extrusion + shallow cup to hold a small cherry
function createStarNozzleRosetteGeometry(outerR: number, height: number, tubularSegs: number) {
  const pts: THREE.Vector3[] = []
  const steps = 48
  const turns = 1.65
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const angle = t * turns * Math.PI * 2
    // Keeps a cozy centered cup pocket instead of a tall spike so the small cherry nests inside cleanly
    const r = outerR * (1 - t * 0.42)
    const y = 0.045 + Math.sin(t * Math.PI * 0.85) * (height - 0.045)
    pts.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r))
  }
  const curve = new THREE.CatmullRomCurve3(pts)
  return createRidgedTubeGeometry(
    curve,
    tubularSegs,
    20,
    (u) => outerR * 0.34 * (1 - u * 0.28) * Math.min(1, u * 8 + 0.32),
    8,
    0.3,
  )
}

// Neat continuous piped shell border segment for the cake base
function createShellBorderGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.042, -0.025),
    new THREE.Vector3(0.012, 0.095, 0.045),
    new THREE.Vector3(0.008, 0.068, 0.13),
    new THREE.Vector3(0, 0.028, 0.205),
    new THREE.Vector3(-0.006, 0.01, 0.25),
  ])
  return createRidgedTubeGeometry(
    curve,
    20,
    18,
    (u) => {
      if (u < 0.28) return 0.036 + 0.052 * Math.sin((u / 0.28) * (Math.PI / 2))
      return 0.088 * Math.pow(1 - (u - 0.28) / 0.72, 1.35) + 0.009
    },
    8,
    0.26,
  )
}

// Thin deep-cherry glaze top ring hugging the rounded top edge (radius 0.80 -> CAKE_R - 0.01)
function createCherryGlazeRingGeometry(radialSegs: number) {
  const innerR = 0.76
  const edgeR = CAKE_R - CAKE_BEVEL
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(innerR, 0),
    new THREE.Vector2(edgeR, 0),
    new THREE.Vector2(edgeR + 0.056, -0.016),
    new THREE.Vector2(edgeR + 0.089, -0.064),
    new THREE.Vector2(edgeR + 0.091, -0.046),
    new THREE.Vector2(edgeR + 0.064, 0.006),
    new THREE.Vector2(edgeR, 0.022),
    new THREE.Vector2(innerR + 0.04, 0.022),
    new THREE.Vector2(innerR, 0.008),
    new THREE.Vector2(innerR, 0),
  ]
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const r = Math.hypot(x, z)
    if (r < innerR + 0.08) {
      const a = Math.atan2(z, x)
      const wobble = 1 + Math.sin(a * 9 + 0.4) * 0.028 + Math.cos(a * 15 - 0.7) * 0.018
      pos.setX(i, x * wobble)
      pos.setZ(i, z * wobble)
    }
  }
  geo.computeVertexNormals()
  return geo
}

// Deep-cherry glaze drop that EXACTLY hugs the rounded shoulder & vertical side wall (zero gap!)
function createHuggingGlazeDropGeometry(length: number, thickness: number) {
  const pts: THREE.Vector3[] = []
  const steps = 16
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const yFromTop = t * length
    const yWorld = CAKE_H - yFromTop
    // Exact radius hugging cake side + tiny glaze thickness offset
    const rad = cakeBodyRadiusAt(yWorld) + thickness * 0.45
    pts.push(new THREE.Vector3(0, -yFromTop, rad))
  }
  const curve = new THREE.CatmullRomCurve3(pts)
  return createRidgedTubeGeometry(
    curve,
    18,
    12,
    (u) => {
      if (u < 0.18) return thickness * (1.2 - u * 1.1)
      if (u < 0.72) return thickness * (0.98 - (u - 0.18) * 0.34)
      const tip = (u - 0.72) / 0.28
      return thickness * (0.8 + 0.38 * Math.sin(tip * Math.PI)) * (tip > 0.85 ? Math.max(0.22, (1 - tip) / 0.15) : 1)
    },
    1,
    0,
  )
}

// Real thin rolled-sheet white chocolate curl (open curved sheet, not a stick!)
function createCurledShavingGeometry(curlRadius: number, width: number, arcAngle: number) {
  const uSegs = 16
  const vSegs = 4
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs
    const zBase = (v - 0.5) * width
    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs
      const angle = u * arcAngle
      // Slight spiral tighten so it reads like a hand-curled chocolate shaving
      const r = curlRadius * (1 - u * 0.34)
      const taper = 0.78 + 0.22 * Math.sin(u * Math.PI)
      const x = Math.cos(angle) * r
      const y = Math.sin(angle) * r + curlRadius * 0.65
      const z = zBase * taper + u * width * 0.14
      positions.push(x, y, z)
      uvs.push(u, v)
    }
  }

  const stride = uSegs + 1
  for (let iv = 0; iv < vSegs; iv++) {
    for (let iu = 0; iu < uSegs; iu++) {
      const a = iv * stride + iu
      const b = a + 1
      const c = (iv + 1) * stride + iu + 1
      const d = (iv + 1) * stride + iu
      indices.push(a, b, d)
      indices.push(b, c, d)
    }
  }

  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geo.setIndex(indices)
  geo.computeVertexNormals()
  return geo
}

// Small thin pressed white chocolate flake for the lower third of the cake side
function createChocolateFlakeGeometry() {
  const shape = new THREE.Shape()
  shape.moveTo(-0.042, -0.024)
  shape.lineTo(0.036, -0.03)
  shape.lineTo(0.048, 0.018)
  shape.lineTo(-0.022, 0.034)
  shape.closePath()
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.008,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 1,
  })
  geo.center()
  geo.computeVertexNormals()
  return geo
}

// Glossy plump cherry with recessed top dimple
function createCherryGeometry(radialSegs: number) {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.075, 0.008),
    new THREE.Vector2(0.165, 0.044),
    new THREE.Vector2(0.23, 0.115),
    new THREE.Vector2(0.255, 0.21),
    new THREE.Vector2(0.245, 0.305),
    new THREE.Vector2(0.2, 0.388),
    new THREE.Vector2(0.128, 0.432),
    new THREE.Vector2(0.068, 0.434),
    new THREE.Vector2(0.028, 0.402),
    new THREE.Vector2(0, 0.372),
  ]
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  geo.computeVertexNormals()
  return geo
}

// Graceful curved stem for the hero cherry
function createCherryStemGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.372, 0),
    new THREE.Vector3(0.012, 0.5, 0.008),
    new THREE.Vector3(0.065, 0.65, 0.022),
    new THREE.Vector3(0.155, 0.77, 0.032),
    new THREE.Vector3(0.23, 0.825, 0.036),
  ])
  const geo = new THREE.TubeGeometry(curve, 20, 0.014, 8, false)
  geo.computeVertexNormals()
  return geo
}

export function CartoonCake({ quality, dragging, dragOffset, replayToken, positionX = 0, onChapter, onComplete }: Props) {
  const rootRef = useRef<THREE.Group>(null)
  const standRef = useRef<THREE.Group>(null)
  const tier1Ref = useRef<THREE.Group>(null)
  const filling1Ref = useRef<THREE.Group>(null)
  const tier2Ref = useRef<THREE.Group>(null)
  const filling2Ref = useRef<THREE.Group>(null)
  const tier3Ref = useRef<THREE.Group>(null)
  const coatRef = useRef<THREE.Group>(null)
  const dripRef = useRef<THREE.Group>(null)
  const rosetteRefs = useRef<(THREE.Group | null)[]>([])
  const nestRef = useRef<THREE.Group>(null)
  const heroCherryRef = useRef<THREE.Group>(null)
  const flakesRef = useRef<THREE.InstancedMesh>(null)
  const floatActive = useRef(false)
  const spinAngle = useRef(0.32)

  const radial = quality.mobile ? 44 : 68
  const tubeSegs = quality.mobile ? 40 : 60
  const flakeCount = quality.mobile ? 110 : 185
  const curlCount = quality.mobile ? 28 : 42

  const creamNormalMap = useMemo(() => createWhippedCreamNormalMap(), [])

  const geometries = useMemo(() => {
    const dropSpecs = Array.from({ length: 22 }, (_, i) => {
      const jitter = (seededNoise(i, 31) - 0.5) * 0.1
      const a = (i / 22) * Math.PI * 2 + jitter
      const tier = i % 4
      const baseLen = tier === 0 ? 0.44 : tier === 1 ? 0.22 : tier === 2 ? 0.34 : 0.16
      const len = baseLen + seededNoise(i, 32) * 0.14
      const thick = 0.025 + seededNoise(i, 33) * 0.02
      return {
        rotY: a,
        geometry: createHuggingGlazeDropGeometry(len, thick),
      }
    })

    return {
      stand: createPedestalStandGeometry(radial),
      tier: createBuildTierGeometry(LAYER_H, radial),
      filling: createButtercreamFillingGeometry(radial),
      cakeBody: createWhippedCakeBodyGeometry(radial),
      flake: createChocolateFlakeGeometry(),
      shell: createShellBorderGeometry(),
      glazeRing: createCherryGlazeRingGeometry(radial),
      dropSpecs,
      rosette: createStarNozzleRosetteGeometry(0.185, 0.155, tubeSegs),
      curlA: createCurledShavingGeometry(0.068, 0.095, Math.PI * 1.45),
      curlB: createCurledShavingGeometry(0.052, 0.072, Math.PI * 1.65),
      heroCherry: createCherryGeometry(radial),
      smallCherry: createCherryGeometry(quality.mobile ? 22 : 30),
      stem: createCherryStemGeometry(),
      stemTip: new THREE.SphereGeometry(0.02, 8, 6),
    }
  }, [quality.mobile, radial, tubeSegs])

  // Subtle warm vanilla cream buttercream palette: Cream #EADCC8, Highlight #F7EBDD, White choc #F3E2C0, Cherry #8E0F25, Stand #FAF8F5
  const materials = useMemo(() => ({
    stand: new THREE.MeshPhysicalMaterial({
      color: '#FAF8F5',
      roughness: 0.22,
      metalness: 0,
      clearcoat: 0.62,
      clearcoatRoughness: 0.14,
    }),
    sponge: new THREE.MeshPhysicalMaterial({
      color: '#F5EDE0',
      roughness: 0.78,
      metalness: 0,
    }),
    creamFilling: new THREE.MeshPhysicalMaterial({
      color: '#EADCC8',
      roughness: 0.6,
      metalness: 0,
      clearcoat: 0.05,
      clearcoatRoughness: 0.52,
      sheen: 0.28,
      sheenRoughness: 0.64,
      sheenColor: new THREE.Color('#F7EBDD'),
      normalMap: creamNormalMap,
      normalScale: new THREE.Vector2(0.08, 0.08),
    }),
    cream: new THREE.MeshPhysicalMaterial({
      color: '#EADCC8',
      roughness: 0.68,
      metalness: 0,
      clearcoat: 0.05,
      clearcoatRoughness: 0.56,
      sheen: 0.3,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color('#F7EBDD'),
      normalMap: creamNormalMap,
      normalScale: new THREE.Vector2(0.42, 0.42),
    }),
    creamPiped: new THREE.MeshPhysicalMaterial({
      color: '#EADCC8',
      roughness: 0.62,
      metalness: 0,
      clearcoat: 0.06,
      clearcoatRoughness: 0.52,
      sheen: 0.32,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color('#F7EBDD'),
    }),
    whiteChoc: new THREE.MeshPhysicalMaterial({
      color: '#F3E2C0',
      roughness: 0.42,
      metalness: 0,
      clearcoat: 0.18,
      clearcoatRoughness: 0.35,
      sheen: 0.16,
      sheenColor: new THREE.Color('#FFF7E6'),
      side: THREE.DoubleSide,
    }),
    cherry: new THREE.MeshPhysicalMaterial({
      color: '#8E0F25',
      roughness: 0.1,
      metalness: 0,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
      sheen: 0.38,
      sheenColor: new THREE.Color('#C41E3A'),
    }),
    glaze: new THREE.MeshPhysicalMaterial({
      color: '#8E0F25',
      roughness: 0.12,
      metalness: 0,
      clearcoat: 0.96,
      clearcoatRoughness: 0.05,
      sheen: 0.28,
      sheenColor: new THREE.Color('#C41E3A'),
    }),
    stem: new THREE.MeshPhysicalMaterial({
      color: '#4E6B32',
      roughness: 0.38,
      metalness: 0,
      clearcoat: 0.18,
    }),
  }), [creamNormalMap])

  // Continuous neat piped shell border resting flush on stand surface (y = 0.002)
  const shellBorder = useMemo(() => {
    const count = 32
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2
      return {
        x: Math.cos(a) * (CAKE_R + 0.015),
        z: Math.sin(a) * (CAKE_R + 0.015),
        rotY: -a,
      }
    })
  }, [])

  // 10 evenly spaced star-nozzle rosettes around top edge, each holding one small glossy cherry
  const topRosettes = useMemo(() => {
    const count = 10
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2
      const r = 0.72
      return {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        rotY: -a + 0.3,
      }
    })
  }, [])

  // Low nest of delicate curled white chocolate shavings in the center (hero cherry stays fully visible)
  const centerCurls = useMemo(() => {
    const golden = Math.PI * (3 - Math.sqrt(5))
    return Array.from({ length: curlCount }, (_, i) => {
      const frac = i / curlCount
      // Ring nest: denser around r = 0.14..0.38, low height so hero cherry rests inside clearly
      const r = 0.12 + Math.sqrt(frac) * 0.29
      const a = i * golden
      return {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        y: (seededNoise(i, 71) * 0.032) - 0.008,
        rotX: (seededNoise(i, 72) - 0.5) * 0.85,
        rotY: a + (seededNoise(i, 73) - 0.5) * 2.4,
        rotZ: (seededNoise(i, 74) - 0.5) * 0.9,
        scale: 0.78 + seededNoise(i, 75) * 0.42,
        alt: i % 2 === 1,
      }
    })
  }, [curlCount])

  // Press thin white chocolate flakes flush into the lower third of the cream side (denser at bottom)
  useEffect(() => {
    const mesh = flakesRef.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    for (let i = 0; i < flakeCount; i++) {
      // Lower third (0.07 .. 0.52), strongly denser near bottom
      const y = 0.07 + Math.pow(seededNoise(i, 81), 1.65) * 0.45
      const angle = seededNoise(i, 82) * Math.PI * 2
      const rad = cakeBodyRadiusAt(y) + 0.005
      dummy.position.set(Math.cos(angle) * rad, y, Math.sin(angle) * rad)
      dummy.lookAt(Math.cos(angle) * (rad + 1), y, Math.sin(angle) * (rad + 1))
      dummy.rotateZ((seededNoise(i, 83) - 0.5) * 1.4)
      dummy.rotateX((seededNoise(i, 84) - 0.5) * 0.2)
      const s = 0.75 + seededNoise(i, 85) * 0.85
      dummy.scale.set(s, s * (0.75 + seededNoise(i, 86) * 0.5), 1)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [flakeCount])

  // StrictMode-safe build-up animation ending with gravity-accelerated hero cherry drop + tiny wobble
  useEffect(() => {
    const stand = standRef.current
    const t1 = tier1Ref.current
    const f1 = filling1Ref.current
    const t2 = tier2Ref.current
    const f2 = filling2Ref.current
    const t3 = tier3Ref.current
    const coat = coatRef.current
    const drip = dripRef.current
    const nest = nestRef.current
    const heroCherry = heroCherryRef.current
    const rosettes = rosetteRefs.current.filter(Boolean) as THREE.Group[]
    if (!stand || !t1 || !f1 || !t2 || !f2 || !t3 || !coat || !drip || !nest || !heroCherry) return

    const cherryRestY = CAKE_TOP_Y + 0.055

    const ctx = gsap.context(() => {
      if (quality.reducedMotion) {
        stand.visible = true
        stand.scale.set(1, 1, 1)
        t1.visible = true
        t1.position.y = CAKE_BASE_Y
        f1.visible = true
        f1.scale.set(1, 1, 1)
        t2.visible = true
        t2.position.y = CAKE_BASE_Y + LAYER_H
        f2.visible = true
        f2.scale.set(1, 1, 1)
        t3.visible = true
        t3.position.y = CAKE_BASE_Y + LAYER_H * 2
        coat.visible = true
        coat.scale.set(1, 1, 1)
        drip.visible = true
        drip.scale.set(1, 1, 1)
        rosettes.forEach(r => {
          r.visible = true
          r.scale.set(1, 1, 1)
        })
        nest.visible = true
        nest.scale.set(1, 1, 1)
        heroCherry.visible = true
        heroCherry.position.y = cherryRestY
        heroCherry.rotation.set(0.03, 0.35, -0.05)
        heroCherry.scale.set(1, 1, 1)
        floatActive.current = false
        onChapter?.('WHITE FOREST')
        onComplete?.()
        return
      }

      floatActive.current = false
      // Hide build-up elements until their step begins so zero squashed lines or floating rings ever appear
      t1.visible = false
      f1.visible = false
      t2.visible = false
      f2.visible = false
      t3.visible = false
      coat.visible = false
      drip.visible = false
      rosettes.forEach(r => { r.visible = false })
      nest.visible = false
      heroCherry.visible = false

      const tl = gsap.timeline({
        onComplete: () => {
          floatActive.current = true
          onChapter?.('WHITE FOREST')
          onComplete?.()
        },
      })

      // 1. Ceramic pedestal stand arrives
      tl.fromTo(
        stand.scale,
        { x: 0.001, y: 0.001, z: 0.001 },
        { x: 1, y: 1, z: 1, duration: 0.48, ease: 'back.out(1.4)', onStart: () => { stand.visible = true; onChapter?.('THE STAND') } },
      )

        // 2. Three inner cake tiers build up with rich buttercream filling between every layer
        .fromTo(
          t1.position,
          { y: 2.8 },
          { y: CAKE_BASE_Y, duration: 0.48, ease: 'bounce.out', onStart: () => { t1.visible = true; onChapter?.('LAYER ONE') } },
          '-=0.12',
        )
        .fromTo(
          f1.scale,
          { x: 0.001, y: 1, z: 0.001 },
          { x: 1, y: 1, z: 1, duration: 0.36, ease: 'power2.out', onStart: () => { f1.visible = true; onChapter?.('BUTTERCREAM') } },
          '-=0.06',
        )
        .fromTo(
          t2.position,
          { y: 3.1 },
          { y: CAKE_BASE_Y + LAYER_H, duration: 0.48, ease: 'bounce.out', onStart: () => { t2.visible = true; onChapter?.('LAYER TWO') } },
          '-=0.06',
        )
        .to(f1.scale, { x: 1.01, y: 0.92, z: 1.01, duration: 0.14, ease: 'power2.out' }, '-=0.12')
        .fromTo(
          f2.scale,
          { x: 0.001, y: 1, z: 0.001 },
          { x: 1, y: 1, z: 1, duration: 0.36, ease: 'power2.out', onStart: () => { f2.visible = true; onChapter?.('BUTTERCREAM') } },
          '-=0.04',
        )
        .fromTo(
          t3.position,
          { y: 3.4 },
          { y: CAKE_BASE_Y + LAYER_H * 2, duration: 0.48, ease: 'bounce.out', onStart: () => { t3.visible = true; onChapter?.('LAYER THREE') } },
          '-=0.06',
        )
        .to(f2.scale, { x: 1.01, y: 0.92, z: 1.01, duration: 0.14, ease: 'power2.out' }, '-=0.12')

        // 3. Unified hand-spread whipped cream coat, white chocolate flakes & piped shell base
        .addLabel('finish')
        .fromTo(
          coat.scale,
          { x: 0.001, y: 0.92, z: 0.001 },
          { x: 1, y: 1, z: 1, duration: 0.48, ease: 'power3.out', onStart: () => { coat.visible = true; onChapter?.('WHIPPED CREAM') } },
          'finish',
        )
        // 4. Thin deep-cherry glaze drip hugs the rim & sides
        .fromTo(
          drip.scale,
          { x: 1, y: 0.001, z: 1 },
          { x: 1, y: 1, z: 1, duration: 0.52, ease: 'power2.out', onStart: () => { drip.visible = true; onChapter?.('CHERRY GLAZE') } },
          'finish+=0.26',
        )
        // 5. 10 star-nozzle rosettes with small cherries bloom evenly around the top edge
        .fromTo(
          rosettes.map(r => r.scale),
          { x: 0.001, y: 0.001, z: 0.001 },
          {
            x: 1,
            y: 1,
            z: 1,
            duration: 0.34,
            stagger: 0.045,
            ease: 'back.out(2.0)',
            onStart: () => {
              rosettes.forEach(r => { r.visible = true })
              onChapter?.('ROSETTES')
            },
          },
          'finish+=0.42',
        )
        // 6. Center curled white chocolate shaving nest settles in
        .fromTo(
          nest.scale,
          { x: 0.001, y: 0.001, z: 0.001 },
          { x: 1, y: 1, z: 1, duration: 0.42, ease: 'back.out(1.6)', onStart: () => { nest.visible = true; onChapter?.('CHOCOLATE CURLS') } },
          'finish+=0.62',
        )

        // 7. Hero cherry falls into the center, accelerates (gravity), presses slightly into the nest, tiny wobble
        .fromTo(
          heroCherry.position,
          { y: 3.45 },
          { y: cherryRestY, duration: 0.46, ease: 'power2.in', onStart: () => { heroCherry.visible = true; onChapter?.('THE CHERRY') } },
          '+=0.12',
        )
        // Slight press into the chocolate curl nest
        .to(heroCherry.position, { y: cherryRestY - 0.028, duration: 0.09, ease: 'power2.out' })
        .to(heroCherry.scale, { x: 1.07, y: 0.91, z: 1.07, duration: 0.09, ease: 'power2.out' }, '<')
        .to(nest.scale, { x: 1.04, y: 0.86, z: 1.04, duration: 0.09, ease: 'power2.out' }, '<')
        // Settle softly with a tiny wobble (no big bounce)
        .to(heroCherry.position, { y: cherryRestY, duration: 0.24, ease: 'elastic.out(1, 0.5)' })
        .to(heroCherry.scale, { x: 1, y: 1, z: 1, duration: 0.28, ease: 'elastic.out(1, 0.5)' }, '<')
        .to(nest.scale, { x: 1, y: 1, z: 1, duration: 0.3, ease: 'elastic.out(1, 0.5)' }, '<')
        .to(heroCherry.rotation, { z: -0.09, duration: 0.1, ease: 'power1.out' }, '<')
        .to(heroCherry.rotation, { z: -0.03, duration: 0.16, ease: 'power1.inOut' })
        .to(heroCherry.rotation, { z: -0.05, duration: 0.18, ease: 'power1.out' })
    })

    return () => {
      ctx.revert()
    }
  }, [onChapter, onComplete, quality.reducedMotion, replayToken])

  // Rotate very slowly after assembly finishes (drag offset still always responsive)
  useFrame((_, delta) => {
    const root = rootRef.current
    if (!root) return
    if (floatActive.current && !quality.reducedMotion && !dragging.current) {
      spinAngle.current += delta * 0.16
    }
    const targetRot = spinAngle.current + dragOffset.current
    root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, targetRot, dragging.current ? 0.22 : 0.08)
  })

  return (
    <group ref={rootRef} position={[positionX, 0, 0]} scale={quality.mobile ? 0.8 : 0.94}>
      {/* White Ceramic Pedestal Stand */}
      <group ref={standRef}>
        <mesh geometry={geometries.stand} material={materials.stand} castShadow receiveShadow />
      </group>

      {/* Three Inner Build-Up Tiers with Smooth Cylindrical Warm-Ivory Buttercream Filling */}
      <group ref={tier1Ref} position={[0, CAKE_BASE_Y, 0]} visible={false}>
        <mesh geometry={geometries.tier} material={materials.sponge} castShadow receiveShadow />
      </group>
      <group ref={filling1Ref} position={[0, CAKE_BASE_Y + LAYER_H, 0]} scale={[0.001, 1, 0.001]} visible={false}>
        <mesh geometry={geometries.filling} material={materials.creamFilling} castShadow receiveShadow />
      </group>
      <group ref={tier2Ref} position={[0, CAKE_BASE_Y + LAYER_H, 0]} visible={false}>
        <mesh geometry={geometries.tier} material={materials.sponge} castShadow receiveShadow />
      </group>
      <group ref={filling2Ref} position={[0, CAKE_BASE_Y + LAYER_H * 2, 0]} scale={[0.001, 1, 0.001]} visible={false}>
        <mesh geometry={geometries.filling} material={materials.creamFilling} castShadow receiveShadow />
      </group>
      <group ref={tier3Ref} position={[0, CAKE_BASE_Y + LAYER_H * 2, 0]} visible={false}>
        <mesh geometry={geometries.tier} material={materials.sponge} castShadow receiveShadow />
      </group>

      {/* Hand-Spread Whipped Cream Cake Body + Lower-Third White Chocolate Flakes + Piped Shell Base */}
      <group ref={coatRef} position={[0, CAKE_BASE_Y, 0]} scale={[0.001, 0.92, 0.001]} visible={false}>
        <mesh geometry={geometries.cakeBody} material={materials.cream} castShadow receiveShadow />
        <instancedMesh
          ref={flakesRef}
          args={[geometries.flake, materials.whiteChoc, flakeCount]}
          castShadow
          receiveShadow
        />
        {/* Neat piped shell border flush on the pedestal stand */}
        {shellBorder.map((shell, i) => (
          <mesh
            key={i}
            geometry={geometries.shell}
            material={materials.creamPiped}
            position={[shell.x, 0, shell.z]}
            rotation={[0, shell.rotY, 0]}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      {/* Thin Deep-Cherry Glaze Drip Hugging the Top Shoulder & Sides */}
      <group ref={dripRef} position={[0, CAKE_TOP_Y, 0]} scale={[1, 0.001, 1]} visible={false}>
        <mesh geometry={geometries.glazeRing} material={materials.glaze} castShadow receiveShadow />
        {geometries.dropSpecs.map((d, i) => (
          <mesh
            key={i}
            geometry={d.geometry}
            material={materials.glaze}
            rotation={[0, d.rotY, 0]}
            castShadow
          />
        ))}
      </group>

      {/* 10 Evenly Spaced Star-Nozzle Rosettes, Each Holding One Small Glossy Cherry */}
      {topRosettes.map((ros, i) => (
        <group
          key={i}
          ref={(el) => { rosetteRefs.current[i] = el }}
          position={[ros.x, CAKE_TOP_Y - 0.008, ros.z]}
          rotation={[0, ros.rotY, 0]}
          scale={[0.001, 0.001, 0.001]}
          visible={false}
        >
          <mesh geometry={geometries.rosette} material={materials.creamPiped} castShadow receiveShadow />
          <mesh
            geometry={geometries.smallCherry}
            material={materials.cherry}
            position={[0, 0.075, 0]}
            scale={[0.42, 0.42, 0.42]}
            castShadow
          />
        </group>
      ))}

      {/* Low Center Nest of Delicate Curled White Chocolate Shavings */}
      <group ref={nestRef} position={[0, CAKE_TOP_Y, 0]} scale={[0.001, 0.001, 0.001]} visible={false}>
        {centerCurls.map((curl, i) => (
          <mesh
            key={i}
            geometry={curl.alt ? geometries.curlB : geometries.curlA}
            material={materials.whiteChoc}
            position={[curl.x, curl.y, curl.z]}
            rotation={[curl.rotX, curl.rotY, curl.rotZ]}
            scale={[curl.scale, curl.scale, curl.scale]}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      {/* Hero Glossy Cherry with Curved Stem Resting in the Center Nest */}
      <group ref={heroCherryRef} position={[0, CAKE_TOP_Y + 0.055, 0]} rotation={[0.03, 0.35, -0.05]} visible={false}>
        <mesh geometry={geometries.heroCherry} material={materials.cherry} castShadow receiveShadow />
        <mesh geometry={geometries.stem} material={materials.stem} castShadow />
        <mesh geometry={geometries.stemTip} material={materials.stem} position={[0.23, 0.825, 0.036]} />
      </group>
    </group>
  )
}
