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
  onChapter?: (label: string) => void
  onComplete?: () => void
}

const LAYER_H = 0.35
const LAYER_R = 1.06
const CREAM_H = 0.14
const SEAM = 0.025
const CREAM_DISC_H = CREAM_H + SEAM * 2 // 0.19 (overlaps sponge layers cleanly: zero gap, zero z-fighting)
const LAYER1_Y = 0.004
const CREAM1_Y = LAYER1_Y + LAYER_H - SEAM
const LAYER2_Y = LAYER1_Y + LAYER_H + CREAM_H
const CREAM2_Y = LAYER2_Y + LAYER_H - SEAM
const LAYER3_Y = LAYER1_Y + (LAYER_H + CREAM_H) * 2
const TOP_WITH_CREAM = LAYER1_Y + LAYER_H * 3 + CREAM_H * 2 // ~1.334

function createPlateGeometry(radialSegs: number) {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, -0.22),
    new THREE.Vector2(0.72, -0.22),
    new THREE.Vector2(0.78, -0.20),
    new THREE.Vector2(0.82, -0.14),
    new THREE.Vector2(1.12, -0.10),
    new THREE.Vector2(1.48, -0.02),
    new THREE.Vector2(1.62, 0.06),
    new THREE.Vector2(1.60, 0.115),
    new THREE.Vector2(1.50, 0.115),
    new THREE.Vector2(1.36, 0.03),
    new THREE.Vector2(1.06, 0.0),
    new THREE.Vector2(0, 0.0),
  ]
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  geo.computeVertexNormals()
  return geo
}

function createPlumpLayerGeometry(radius: number, height: number, radialSegs: number) {
  const r = radius
  const h = height
  const b = 0.055
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0), new THREE.Vector2(r - b, 0)]
  for (let i = 1; i <= 6; i++) {
    const a = -Math.PI / 2 + (Math.PI / 2) * (i / 6)
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, b + Math.sin(a) * b))
  }
  pts.push(new THREE.Vector2(r + 0.014, h * 0.5))
  for (let i = 0; i <= 6; i++) {
    const a = (Math.PI / 2) * (i / 6)
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, h - b + Math.sin(a) * b))
  }
  pts.push(new THREE.Vector2(0, h))
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  geo.computeVertexNormals()
  return geo
}

function seededNoise(i: number, seed: number) {
  const x = Math.sin(i * 127.1 + seed * 311.7) * 43758.5453
  return x - Math.floor(x)
}

// Subtle horizontal offset-spatula buttercream texture (bump + roughness)
function createSpatulaTextures() {
  if (typeof document === 'undefined') return null
  const w = 512
  const h = 256
  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = w
  bumpCanvas.height = h
  const bCtx = bumpCanvas.getContext('2d')

  const roughCanvas = document.createElement('canvas')
  roughCanvas.width = w
  roughCanvas.height = h
  const rCtx = roughCanvas.getContext('2d')

  if (bCtx && rCtx) {
    bCtx.fillStyle = '#808080'
    bCtx.fillRect(0, 0, w, h)
    rCtx.fillStyle = '#a8a8a8'
    rCtx.fillRect(0, 0, w, h)

    // Soft horizontal spatula ridges
    for (let y = 0; y < h; y++) {
      const wave =
        Math.sin(y * 0.24) * 14 +
        Math.sin(y * 0.61 + 1.4) * 8 +
        Math.sin(y * 1.45 + 0.7) * 4
      const v = Math.max(0, Math.min(255, Math.round(128 + wave)))
      bCtx.fillStyle = `rgb(${v},${v},${v})`
      bCtx.fillRect(0, y, w, 1)

      const rv = Math.max(120, Math.min(215, Math.round(166 - wave * 0.7)))
      rCtx.fillStyle = `rgb(${rv},${rv},${rv})`
      rCtx.fillRect(0, y, w, 1)
    }

    // Subtle organic buttercream trowel streaks & micro air pockets
    for (let i = 0; i < 420; i++) {
      const x = seededNoise(i, 1) * w
      const y = seededNoise(i, 2) * h
      const len = 18 + seededNoise(i, 3) * 56
      const thick = 0.8 + seededNoise(i, 4) * 2.2
      const bright = seededNoise(i, 5) > 0.5 ? 148 : 108
      bCtx.fillStyle = `rgba(${bright},${bright},${bright},0.22)`
      bCtx.fillRect(x, y, len, thick)
    }
    for (let i = 0; i < 180; i++) {
      const x = seededNoise(i, 11) * w
      const y = seededNoise(i, 12) * h
      const r = 0.6 + seededNoise(i, 13) * 1.3
      bCtx.fillStyle = 'rgba(72,72,72,0.28)'
      bCtx.beginPath()
      bCtx.arc(x, y, r, 0, Math.PI * 2)
      bCtx.fill()
    }
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas)
  bumpMap.wrapS = THREE.RepeatWrapping
  bumpMap.wrapT = THREE.RepeatWrapping
  bumpMap.repeat.set(3, 1.2)

  const roughnessMap = new THREE.CanvasTexture(roughCanvas)
  roughnessMap.wrapS = THREE.RepeatWrapping
  roughnessMap.wrapT = THREE.RepeatWrapping
  roughnessMap.repeat.set(3, 1.2)

  return { bumpMap, roughnessMap }
}

// Fine fluted star-tip piping ridges texture for rosettes & shell borders
function createPipingRidgeTextures() {
  if (typeof document === 'undefined') return null
  const size = 256
  const bumpCanvas = document.createElement('canvas')
  bumpCanvas.width = size
  bumpCanvas.height = size
  const bCtx = bumpCanvas.getContext('2d')

  if (bCtx) {
    for (let y = 0; y < size; y++) {
      const ridge =
        Math.sin((y / size) * Math.PI * 2 * 10) * 48 +
        Math.sin((y / size) * Math.PI * 2 * 20 + 0.5) * 14
      const v = Math.max(0, Math.min(255, Math.round(128 + ridge)))
      bCtx.fillStyle = `rgb(${v},${v},${v})`
      bCtx.fillRect(0, y, size, 1)
    }
    for (let i = 0; i < 200; i++) {
      const x = seededNoise(i, 21) * size
      const y = seededNoise(i, 22) * size
      bCtx.fillStyle = seededNoise(i, 23) > 0.5 ? 'rgba(200,200,200,0.12)' : 'rgba(60,60,60,0.12)'
      bCtx.fillRect(x, y, 22, 1.2)
    }
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas)
  bumpMap.wrapS = THREE.RepeatWrapping
  bumpMap.wrapT = THREE.RepeatWrapping
  bumpMap.repeat.set(2, 1)
  return bumpMap
}

// Apply star-tip fluting ribs + smooth taper along a TubeGeometry curve
function fluteTubeGeometry(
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
      const sin = Math.sin(theta)
      const cos = Math.cos(theta)
      v.copy(p)
        .addScaledVector(N, r * cos)
        .addScaledVector(B, r * sin)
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

// Smooth hand-troweled buttercream coat with fine spatula ridges & crisp handcrafted transitions
function createCreamDiscGeometry(radius: number, height: number, radialSegs: number) {
  const r = radius
  const h = height
  const b = Math.min(0.016, h * 0.2)
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0), new THREE.Vector2(r - b, 0)]
  for (let i = 1; i <= 3; i++) {
    const a = -Math.PI / 2 + (Math.PI / 2) * (i / 3)
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, b + Math.sin(a) * b))
  }
  const sideSteps = 14
  for (let i = 1; i < sideSteps; i++) {
    const t = i / sideSteps
    const y = b + t * (h - b * 2)
    // Layered horizontal offset-spatula waves with delicate upper/lower lip
    const sweep =
      Math.sin(t * Math.PI * 6) * 0.0055 +
      Math.sin(t * Math.PI * 3 + 0.6) * 0.0035 +
      (t > 0.78 || t < 0.22 ? 0.004 : 0)
    pts.push(new THREE.Vector2(r + sweep, y))
  }
  for (let i = 0; i <= 3; i++) {
    const a = (Math.PI / 2) * (i / 3)
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, h - b + Math.sin(a) * b))
  }
  pts.push(new THREE.Vector2(0, h))
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  geo.computeVertexNormals()
  return geo
}

// Sculpted French patisserie star-tip buttercream rosette with rich overlapping folds & lifted peak
function createPipedRosetteGeometry(outerR: number, height: number, turns: number, tubularSegs: number) {
  const points: THREE.Vector3[] = []
  const steps = 72
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const angle = t * turns * Math.PI * 2
    const radius = outerR * Math.pow(1 - t * 0.9, 1.04)
    const fold = Math.sin(angle * 2.5 + 0.3) * 0.011 * (1 - t)
    const y = Math.pow(t, 0.84) * height + Math.sin(angle * 3.0) * 0.008 * (1 - t)
    points.push(new THREE.Vector3(Math.cos(angle) * (radius + fold), y, Math.sin(angle) * (radius + fold)))
  }
  const curve = new THREE.CatmullRomCurve3(points)
  return fluteTubeGeometry(
    curve,
    tubularSegs,
    22,
    (u) => {
      const taper = 1 - u * 0.56
      const startRound = Math.min(1, u * 11 + 0.28)
      const tipPinch = u > 0.86 ? Math.max(0.14, 1 - (u - 0.86) / 0.15) : 1
      return outerR * 0.31 * taper * startRound * tipPinch
    },
    9,
    0.29,
  )
}

// Tall sculptural whipped-cream swirl with spiral fluted ribs & delicate pointed finishing tip
function createTallWhippedSwirlGeometry(baseR: number, height: number, tubularSegs: number) {
  const pts: THREE.Vector3[] = []
  const steps = 48
  const turns = 2.05
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const angle = t * turns * Math.PI * 2
    const r = baseR * Math.pow(1 - t, 1.25) * 0.72
    // Subtle graceful curved finishing tip at the very top
    const tipLean = t > 0.78 ? Math.pow((t - 0.78) / 0.22, 1.6) * 0.042 : 0
    pts.push(new THREE.Vector3(Math.cos(angle) * r + tipLean, t * height, Math.sin(angle) * r))
  }
  const curve = new THREE.CatmullRomCurve3(pts)
  return fluteTubeGeometry(
    curve,
    tubularSegs,
    22,
    (u) => {
      const baseFlare = u < 0.16 ? 0.78 + 0.22 * Math.sin((u / 0.16) * (Math.PI / 2)) : 1
      const taper = Math.pow(1 - u, 0.9)
      return Math.max(0.008, baseR * 0.58 * baseFlare * taper)
    },
    9,
    0.3,
  )
}

// Delicate curved folded buttercream rose petal with soft rippled top edge
function createFoldedPetalGeometry() {
  const uSegs = 12
  const vSegs = 8
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  for (let iv = 0; iv <= vSegs; iv++) {
    const v = iv / vSegs // 0 = base, 1 = delicate outer curled tip
    const height = v * 0.165
    const width = 0.075 + Math.sin(v * Math.PI * 0.85) * 0.095
    const cup = Math.pow(v, 1.55) * 0.048 // graceful outward curl at top
    const ripple = Math.sin(v * Math.PI * 3) * 0.004

    for (let iu = 0; iu <= uSegs; iu++) {
      const u = iu / uSegs // -1..1 across petal width
      const s = u * 2 - 1
      const x = s * width * 0.5
      // Curved cup wrap + delicate feathered edge wave
      const z = (s * s) * -0.028 + cup + ripple + Math.cos(s * 3.2) * 0.004 * v
      const y = height - Math.abs(s) * 0.018 * v + Math.sin(u * Math.PI) * 0.014 * v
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

// Classic bakery continuous overlapping shell-piping border with deep fluted ridges
function createShellPipingGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.0, 0.056, -0.032),
    new THREE.Vector3(0.016, 0.128, 0.052),
    new THREE.Vector3(0.01, 0.088, 0.155),
    new THREE.Vector3(0.0, 0.034, 0.245),
    new THREE.Vector3(-0.008, 0.012, 0.295),
  ])
  return fluteTubeGeometry(
    curve,
    24,
    20,
    (u) => {
      if (u < 0.28) return 0.044 + 0.064 * Math.sin((u / 0.28) * (Math.PI / 2))
      return 0.108 * Math.pow(1 - (u - 0.28) / 0.72, 1.38) + 0.01
    },
    9,
    0.27,
  )
}

// Refined strawberry-pink ganache collar flowing ONLY around the upper edge (keeping ivory top dominant)
function createGanacheCollarGeometry(innerR: number, outerR: number, radialSegs: number) {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(innerR, 0.0),
    new THREE.Vector2(outerR, 0.0),
    new THREE.Vector2(outerR + 0.018, 0.012),
    new THREE.Vector2(outerR + 0.014, 0.032),
    new THREE.Vector2(outerR - 0.04, 0.04),
    new THREE.Vector2(innerR + 0.06, 0.036),
    new THREE.Vector2(innerR, 0.018),
    new THREE.Vector2(innerR, 0.0),
  ]
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const z = pos.getZ(i)
    const r = Math.hypot(x, z)
    const a = Math.atan2(z, x)
    if (r < innerR + 0.08) {
      // Gentle organic hand-poured wave along the inner rim edge
      const wobble = 1 + Math.sin(a * 7 + 0.4) * 0.042 + Math.cos(a * 13 + 1.1) * 0.025
      pos.setX(i, x * wobble)
      pos.setZ(i, z * wobble)
    } else if (r > outerR - 0.03) {
      const wobble = 1 + Math.sin(a * 11) * 0.01 + Math.cos(a * 19 + 0.6) * 0.006
      pos.setX(i, x * wobble)
      pos.setZ(i, z * wobble)
    }
  }
  geo.computeVertexNormals()
  return geo
}

// Natural hanging ganache drip with rounded bulbous droplet tip
function createGanacheDripGeometry(length: number, thickness: number, curveBias: number) {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.02, -0.025),
    new THREE.Vector3(curveBias * 0.25, 0.004, 0.008),
    new THREE.Vector3(curveBias * 0.5, -length * 0.35, 0.012),
    new THREE.Vector3(curveBias, -length * 0.78, 0.011),
    new THREE.Vector3(curveBias * 1.1, -length, 0.009),
  ])
  return fluteTubeGeometry(
    curve,
    18,
    12,
    (u) => {
      // Slightly wider shoulder, slender neck, soft bulbous droplet tip
      if (u < 0.2) return thickness * (1.28 - u * 1.4)
      if (u < 0.74) return thickness * (0.98 - (u - 0.2) * 0.38)
      const tipT = (u - 0.74) / 0.26
      return thickness * (0.78 + 0.42 * Math.sin(tipT * Math.PI)) * (tipT > 0.85 ? Math.max(0.18, (1 - tipT) / 0.15) : 1)
    },
    1,
    0,
  )
}

function createCherryGeometry(radialSegs: number) {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(0.08, 0.008),
    new THREE.Vector2(0.18, 0.045),
    new THREE.Vector2(0.255, 0.125),
    new THREE.Vector2(0.285, 0.23),
    new THREE.Vector2(0.275, 0.34),
    new THREE.Vector2(0.225, 0.435),
    new THREE.Vector2(0.145, 0.488),
    new THREE.Vector2(0.075, 0.49),
    new THREE.Vector2(0.032, 0.455),
    new THREE.Vector2(0, 0.42),
  ]
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  geo.computeVertexNormals()
  return geo
}

function createCherryStemGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.42, 0),
    new THREE.Vector3(0.015, 0.56, 0.01),
    new THREE.Vector3(0.075, 0.72, 0.025),
    new THREE.Vector3(0.17, 0.85, 0.035),
    new THREE.Vector3(0.245, 0.91, 0.04),
  ])
  const geo = new THREE.TubeGeometry(curve, 20, 0.016, 8, false)
  geo.computeVertexNormals()
  return geo
}

function createTopFrostingCapGeometry(radius: number, radialSegs: number) {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius - 0.03, 0),
    new THREE.Vector2(radius + 0.008, 0.012),
    new THREE.Vector2(radius + 0.014, 0.056),
    new THREE.Vector2(radius + 0.006, 0.098),
    new THREE.Vector2(radius - 0.03, 0.112),
    new THREE.Vector2(radius - 0.18, 0.106),
    new THREE.Vector2(0, 0.102),
  ]
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  geo.computeVertexNormals()
  return geo
}

export function CartoonCake({ quality, dragging, dragOffset, replayToken, onChapter, onComplete }: Props) {
  const rootRef = useRef<THREE.Group>(null)
  const plateRef = useRef<THREE.Group>(null)
  const layer1Ref = useRef<THREE.Group>(null)
  const layer2Ref = useRef<THREE.Group>(null)
  const layer3Ref = useRef<THREE.Group>(null)
  const cream1Ref = useRef<THREE.Group>(null)
  const cream2Ref = useRef<THREE.Group>(null)
  const topCapRef = useRef<THREE.Group>(null)
  const roseRefs = useRef<(THREE.Group | null)[]>([])
  const centerRoseRef = useRef<THREE.Group>(null)
  const cherryRef = useRef<THREE.Group>(null)
  const floatActive = useRef(false)
  const spinAngle = useRef(0.32)

  const radial = quality.mobile ? 40 : 64
  const tubeSegs = quality.mobile ? 52 : 84

  const spatulaTextures = useMemo(() => createSpatulaTextures(), [])
  const pipingBump = useMemo(() => createPipingRidgeTextures(), [])

  const drips = useMemo(() => {
    const count = 26
    return Array.from({ length: count }, (_, i) => {
      // Irregular organic spacing around the cake rim
      const jitter = (seededNoise(i, 31) - 0.5) * 0.13
      const a = (i / count) * Math.PI * 2 + jitter
      const tier = i % 4
      const baseLen = tier === 0 ? 0.5 : tier === 1 ? 0.19 : tier === 2 ? 0.34 : 0.12
      const length = baseLen + seededNoise(i, 32) * 0.15
      const thickness = 0.028 + seededNoise(i, 33) * 0.032
      const curveBias = (seededNoise(i, 34) - 0.5) * 0.038
      return {
        angle: a,
        x: Math.cos(a) * (LAYER_R + 0.028),
        z: Math.sin(a) * (LAYER_R + 0.028),
        rotY: -a + Math.PI / 2,
        geometry: createGanacheDripGeometry(length, thickness, curveBias),
      }
    })
  }, [])

  const geometries = useMemo(() => ({
    plate: createPlateGeometry(radial),
    rimTorus: new THREE.TorusGeometry(1.55, 0.028, 12, radial),
    layer: createPlumpLayerGeometry(LAYER_R, LAYER_H, radial),
    creamDisc: createCreamDiscGeometry(LAYER_R + 0.024, CREAM_DISC_H, radial),
    topCap: createTopFrostingCapGeometry(LAYER_R + 0.022, radial),
    ganacheCollar: createGanacheCollarGeometry(0.76, LAYER_R + 0.02, radial),
    shell: createShellPipingGeometry(),
    roseLarge: createPipedRosetteGeometry(0.295, 0.29, 2.85, tubeSegs),
    roseSmall: createPipedRosetteGeometry(0.205, 0.215, 2.4, Math.round(tubeSegs * 0.82)),
    centerRose: createPipedRosetteGeometry(0.375, 0.24, 3.1, tubeSegs),
    tallSwirl: createTallWhippedSwirlGeometry(0.155, 0.37, Math.round(tubeSegs * 0.85)),
    petal: createFoldedPetalGeometry(),
    cherry: createCherryGeometry(radial),
    stem: createCherryStemGeometry(),
    stemTip: new THREE.SphereGeometry(0.024, 10, 8),
  }), [radial, tubeSegs])

  // Luxury French patisserie palette: dominant ivory & champagne buttercream + refined dusty-rose ganache
  const materials = useMemo(() => ({
    plate: new THREE.MeshPhysicalMaterial({ color: '#FAF5F2', roughness: 0.2, metalness: 0, clearcoat: 0.55, clearcoatRoughness: 0.16 }),
    plateRim: new THREE.MeshPhysicalMaterial({ color: '#D9A5A0', roughness: 0.28, metalness: 0.08, clearcoat: 0.35 }),
    sponge: new THREE.MeshPhysicalMaterial({ color: '#FAF3E9', roughness: 0.68, metalness: 0, sheen: 0.12, sheenColor: new THREE.Color('#FFFFFF'), clearcoat: 0 }),
    ivoryCream: new THREE.MeshPhysicalMaterial({
      color: '#FFF0DF',
      roughness: 0.58,
      metalness: 0,
      clearcoat: 0.06,
      clearcoatRoughness: 0.52,
      sheen: 0.24,
      sheenRoughness: 0.64,
      sheenColor: new THREE.Color('#FFF8F0'),
      bumpMap: spatulaTextures?.bumpMap ?? null,
      bumpScale: 0.013,
      roughnessMap: spatulaTextures?.roughnessMap ?? null,
    }),
    champagneCream: new THREE.MeshPhysicalMaterial({
      color: '#F4DFC7',
      roughness: 0.56,
      metalness: 0,
      clearcoat: 0.07,
      clearcoatRoughness: 0.5,
      sheen: 0.22,
      sheenRoughness: 0.62,
      sheenColor: new THREE.Color('#FFF8F0'),
      bumpMap: pipingBump ?? null,
      bumpScale: 0.014,
    }),
    ivoryPiped: new THREE.MeshPhysicalMaterial({
      color: '#FFF0DF',
      roughness: 0.54,
      metalness: 0,
      clearcoat: 0.08,
      clearcoatRoughness: 0.48,
      sheen: 0.26,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color('#FFF8F0'),
      bumpMap: pipingBump ?? null,
      bumpScale: 0.014,
    }),
    whiteHighlight: new THREE.MeshPhysicalMaterial({
      color: '#FFF8F0',
      roughness: 0.55,
      metalness: 0,
      clearcoat: 0.07,
      clearcoatRoughness: 0.48,
      sheen: 0.24,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color('#FFFFFF'),
      bumpMap: pipingBump ?? null,
      bumpScale: 0.012,
      side: THREE.DoubleSide,
    }),
    blushAccent: new THREE.MeshPhysicalMaterial({
      color: '#F8DCE4',
      roughness: 0.56,
      metalness: 0,
      clearcoat: 0.07,
      clearcoatRoughness: 0.48,
      sheen: 0.22,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color('#FFF8F0'),
      bumpMap: pipingBump ?? null,
      bumpScale: 0.012,
      side: THREE.DoubleSide,
    }),
    champagnePetal: new THREE.MeshPhysicalMaterial({
      color: '#F4DFC7',
      roughness: 0.56,
      metalness: 0,
      clearcoat: 0.07,
      clearcoatRoughness: 0.5,
      sheen: 0.22,
      sheenRoughness: 0.6,
      sheenColor: new THREE.Color('#FFF8F0'),
      bumpMap: pipingBump ?? null,
      bumpScale: 0.01,
      side: THREE.DoubleSide,
    }),
    ganache: new THREE.MeshPhysicalMaterial({
      color: '#D987A0',
      roughness: 0.14,
      metalness: 0,
      clearcoat: 0.88,
      clearcoatRoughness: 0.09,
      sheen: 0.12,
      sheenColor: new THREE.Color('#F8DCE4'),
    }),
    cherry: new THREE.MeshPhysicalMaterial({ color: '#B01028', roughness: 0.08, metalness: 0, clearcoat: 1.0, clearcoatRoughness: 0.04 }),
    stem: new THREE.MeshPhysicalMaterial({ color: '#4F6F36', roughness: 0.36, metalness: 0, clearcoat: 0.2 }),
  }), [pipingBump, spatulaTextures])

  // Continuous overlapping bottom shell piping border (32 richly fluted shells)
  const shellBorder = useMemo(() => {
    const count = 32
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2
      return {
        x: Math.cos(a) * (LAYER_R + 0.028),
        z: Math.sin(a) * (LAYER_R + 0.028),
        rotY: -a,
        tone: i % 3 === 0 ? 'white' : i % 3 === 1 ? 'ivory' : 'champagne',
      }
    })
  }, [])

  // Sculpted luxury top rosette crown (alternating large hero rosettes & smaller accent rosettes)
  const roseRing = useMemo(() => {
    const count = 8
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2
      const large = i % 2 === 0
      const dist = large ? 0.68 : 0.72
      return {
        x: Math.cos(a) * dist,
        z: Math.sin(a) * dist,
        yOffset: large ? 0 : 0.015,
        rotY: -a + 0.48 + (seededNoise(i, 41) - 0.5) * 0.28,
        tiltX: (seededNoise(i, 42) - 0.5) * 0.08,
        tiltZ: (seededNoise(i, 43) - 0.5) * 0.08,
        large,
        blush: i === 5,
      }
    })
  }, [])

  // Tall sculptural whipped-cream swirls rising gracefully between the rosettes
  const tallSwirls = useMemo(() => {
    const count = 8
    return Array.from({ length: count }, (_, i) => {
      const a = ((i + 0.5) / count) * Math.PI * 2
      const outer = i % 2 === 0
      const r = outer ? 0.8 : 0.54
      return {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        rotY: -a + seededNoise(i, 51) * 1.4,
        scaleY: (outer ? 1.04 : 0.86) + (seededNoise(i, 52) - 0.5) * 0.14,
        scaleXZ: outer ? 0.96 : 0.84,
        tone: i % 4 === 2 ? 'blush' : i % 2 === 0 ? 'white' : 'champagne',
      }
    })
  }, [])

  // Delicate folded buttercream rose petals nestled between the rosettes
  const foldedPetals = useMemo(() => {
    const count = 16
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + 0.18
      const r = i % 2 === 0 ? 0.89 : 0.56
      return {
        x: Math.cos(a) * r,
        z: Math.sin(a) * r,
        rotY: -a + Math.PI / 2 + (seededNoise(i, 61) - 0.5) * 0.35,
        tiltX: 0.32 + (seededNoise(i, 62) - 0.5) * 0.18,
        scale: 0.88 + seededNoise(i, 63) * 0.3,
        tone: i % 4 === 1 ? 'blush' : i % 2 === 0 ? 'white' : 'champagne',
      }
    })
  }, [])

  // StrictMode-safe GSAP bounce assembly sequence
  useEffect(() => {
    const plate = plateRef.current
    const l1 = layer1Ref.current
    const l2 = layer2Ref.current
    const l3 = layer3Ref.current
    const c1 = cream1Ref.current
    const c2 = cream2Ref.current
    const cap = topCapRef.current
    const cRose = centerRoseRef.current
    const cherry = cherryRef.current
    const roses = roseRefs.current.filter(Boolean) as THREE.Group[]
    if (!plate || !l1 || !l2 || !l3 || !c1 || !c2 || !cap || !cRose || !cherry) return

    const ctx = gsap.context(() => {
      if (quality.reducedMotion) {
        plate.scale.set(1, 1, 1)
        l1.position.y = LAYER1_Y
        l1.scale.set(1, 1, 1)
        l2.position.y = LAYER2_Y
        l2.scale.set(1, 1, 1)
        l3.position.y = LAYER3_Y
        l3.scale.set(1, 1, 1)
        c1.position.y = CREAM1_Y
        c1.scale.set(1, 1, 1)
        c2.position.y = CREAM2_Y
        c2.scale.set(1, 1, 1)
        cap.scale.set(1, 1, 1)
        roses.forEach(r => r.scale.set(1, 1, 1))
        cRose.scale.set(1, 1, 1)
        cherry.position.y = TOP_WITH_CREAM + 0.19
        cherry.scale.set(1, 1, 1)
        floatActive.current = false
        onChapter?.('THE SIGNATURE')
        onComplete?.()
        return
      }

      floatActive.current = false

      const tl = gsap.timeline({
        onComplete: () => {
          floatActive.current = true
          onChapter?.('THE SIGNATURE')
          onComplete?.()
        },
      })

      // 1. Plate pops in
      tl.fromTo(
        plate.scale,
        { x: 0.001, y: 0.001, z: 0.001 },
        { x: 1, y: 1, z: 1, duration: 0.45, ease: 'back.out(1.7)', onStart: () => onChapter?.('THE PLATE') },
      )

      // 2. Layer 1 drops with cute bounce
        .fromTo(
          l1.position,
          { y: 2.6 },
          { y: LAYER1_Y, duration: 0.52, ease: 'bounce.out', onStart: () => { l1.visible = true; onChapter?.('LAYER ONE') } },
          '-=0.12',
        )
        .fromTo(l1.scale, { x: 0.94, y: 1.08, z: 0.94 }, { x: 1.09, y: 0.84, z: 1.09, duration: 0.14, ease: 'power2.out' }, '<0.18')
        .to(l1.scale, { x: 0.97, y: 1.05, z: 0.97, duration: 0.12, ease: 'power1.inOut' })
        .to(l1.scale, { x: 1, y: 1, z: 1, duration: 0.18, ease: 'elastic.out(1, 0.5)' })

      // 3. Layer 2 drops separately
        .fromTo(
          l2.position,
          { y: 3.1 },
          { y: LAYER1_Y + LAYER_H, duration: 0.52, ease: 'bounce.out', onStart: () => { l2.visible = true; onChapter?.('LAYER TWO') } },
          '-=0.18',
        )
        .fromTo(l2.scale, { x: 0.94, y: 1.08, z: 0.94 }, { x: 1.09, y: 0.85, z: 1.09, duration: 0.14, ease: 'power2.out' }, '<0.18')
        .to(l2.scale, { x: 0.98, y: 1.04, z: 0.98, duration: 0.12, ease: 'power1.inOut' })
        .to(l2.scale, { x: 1, y: 1, z: 1, duration: 0.18, ease: 'elastic.out(1, 0.5)' })

      // 4. Layer 3 drops separately
        .fromTo(
          l3.position,
          { y: 3.6 },
          { y: LAYER1_Y + LAYER_H * 2, duration: 0.52, ease: 'bounce.out', onStart: () => { l3.visible = true; onChapter?.('LAYER THREE') } },
          '-=0.18',
        )
        .fromTo(l3.scale, { x: 0.94, y: 1.08, z: 0.94 }, { x: 1.09, y: 0.85, z: 1.09, duration: 0.14, ease: 'power2.out' }, '<0.18')
        .to(l3.scale, { x: 0.98, y: 1.04, z: 0.98, duration: 0.12, ease: 'power1.inOut' })
        .to(l3.scale, { x: 1, y: 1, z: 1, duration: 0.18, ease: 'elastic.out(1, 0.5)' })

      // 5. Smooth ivory buttercream, ganache drip & piped patisserie rosettes bloom
        .addLabel('cream')
        .to(l2.position, { y: LAYER2_Y, duration: 0.36, ease: 'back.out(1.8)', onStart: () => onChapter?.('IVORY BUTTERCREAM') }, 'cream')
        .to(l3.position, { y: LAYER3_Y, duration: 0.38, ease: 'back.out(1.8)' }, 'cream')
        .fromTo(c1.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 0.42, ease: 'back.out(2.0)' }, 'cream')
        .fromTo(c2.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 0.42, ease: 'back.out(2.0)' }, 'cream+=0.06')
        .fromTo(cap.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 0.38, ease: 'back.out(1.9)' }, 'cream+=0.14')
        .fromTo(
          roses.map(r => r.scale),
          { x: 0.001, y: 0.001, z: 0.001 },
          { x: 1, y: 1, z: 1, duration: 0.34, stagger: 0.055, ease: 'back.out(2.4)' },
          'cream+=0.22',
        )
        .fromTo(cRose.scale, { x: 0.001, y: 0.001, z: 0.001 }, { x: 1, y: 1, z: 1, duration: 0.38, ease: 'back.out(2.2)' }, 'cream+=0.42')

      // 6. Glossy red cherry drops last and settles into the rose cushion
        .fromTo(
          cherry.position,
          { y: 3.9 },
          { y: TOP_WITH_CREAM + 0.19, duration: 0.56, ease: 'bounce.out', onStart: () => { cherry.visible = true; onChapter?.('THE CHERRY') } },
          '+=0.05',
        )
        .fromTo(cherry.scale, { x: 0.92, y: 1.12, z: 0.92 }, { x: 1.12, y: 0.84, z: 1.12, duration: 0.12, ease: 'power2.out' }, '<0.24')
        .to(cRose.scale, { x: 1.1, y: 0.86, z: 1.1, duration: 0.12, ease: 'power2.out' }, '<')
        .to(cherry.scale, { x: 0.96, y: 1.05, z: 0.96, duration: 0.12, ease: 'power1.inOut' })
        .to(cRose.scale, { x: 1, y: 1, z: 1, duration: 0.26, ease: 'elastic.out(1, 0.5)' }, '<')
        .to(cherry.scale, { x: 1, y: 1, z: 1, duration: 0.22, ease: 'elastic.out(1, 0.45)' })
    })

    return () => {
      ctx.revert()
    }
  }, [onChapter, onComplete, quality.reducedMotion, replayToken])

  useFrame(({ clock }, delta) => {
    const root = rootRef.current
    if (!root) return
    const t = clock.elapsedTime
    if (floatActive.current && !quality.reducedMotion) {
      root.position.y = Math.sin(t * 1.45) * 0.08 + 0.04
      if (!dragging.current) {
        spinAngle.current += delta * 0.28
      }
    } else {
      root.position.y = 0
    }
    const targetRot = spinAngle.current + dragOffset.current
    root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, targetRot, dragging.current ? 0.22 : 0.08)
  })

  return (
    <group ref={rootRef} position={[quality.mobile ? 0 : 0.68, 0, 0]} scale={quality.mobile ? 0.78 : 0.94}>
      {/* White Ceramic Plate */}
      <group ref={plateRef}>
        <mesh geometry={geometries.plate} material={materials.plate} castShadow receiveShadow />
        <mesh geometry={geometries.rimTorus} material={materials.plateRim} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.085, 0]} />
      </group>

      {/* Sponge Layer 1 (Bottom) */}
      <group ref={layer1Ref} position={[0, LAYER1_Y, 0]}>
        <mesh geometry={geometries.layer} material={materials.sponge} castShadow receiveShadow />
      </group>

      {/* Smooth Ivory Buttercream Between Layers 1 & 2 + Continuous Overlapping Shell Piping Border */}
      <group ref={cream1Ref} position={[0, CREAM1_Y, 0]} scale={[0.001, 0.001, 0.001]}>
        <mesh geometry={geometries.creamDisc} material={materials.ivoryCream} castShadow receiveShadow />
        {/* Bottom shell-piping border resting flush on the plate edge */}
        <group position={[0, LAYER1_Y - CREAM1_Y + 0.002, 0]}>
          {shellBorder.map((shell, i) => (
            <mesh
              key={i}
              geometry={geometries.shell}
              material={
                shell.tone === 'white'
                  ? materials.whiteHighlight
                  : shell.tone === 'champagne'
                    ? materials.champagneCream
                    : materials.ivoryPiped
              }
              position={[shell.x, 0, shell.z]}
              rotation={[0, shell.rotY, 0]}
              castShadow
              receiveShadow
            />
          ))}
        </group>
      </group>

      {/* Sponge Layer 2 (Middle) */}
      <group ref={layer2Ref} position={[0, LAYER1_Y + LAYER_H, 0]}>
        <mesh geometry={geometries.layer} material={materials.sponge} castShadow receiveShadow />
      </group>

      {/* Smooth Champagne/Ivory Buttercream Between Layers 2 & 3 */}
      <group ref={cream2Ref} position={[0, CREAM2_Y, 0]} scale={[0.001, 0.001, 0.001]}>
        <mesh geometry={geometries.creamDisc} material={materials.ivoryCream} castShadow receiveShadow />
      </group>

      {/* Sponge Layer 3 (Top) */}
      <group ref={layer3Ref} position={[0, LAYER1_Y + LAYER_H * 2, 0]}>
        <mesh geometry={geometries.layer} material={materials.sponge} castShadow receiveShadow />
      </group>

      {/* Top Smooth Ivory Buttercream Cap + Refined Strawberry Ganache Rim + Tall Swirls + Folded Petals */}
      <group ref={topCapRef} position={[0, TOP_WITH_CREAM - SEAM, 0]} scale={[0.001, 0.001, 0.001]}>
        <mesh geometry={geometries.topCap} material={materials.ivoryCream} castShadow receiveShadow />
        {/* Refined strawberry-pink ganache collar flowing only around the upper outer edge */}
        <mesh
          geometry={geometries.ganacheCollar}
          material={materials.ganache}
          position={[0, 0.088, 0]}
          castShadow
          receiveShadow
        />
        {/* Organically varied strawberry-pink ganache drips down the upper sides */}
        {drips.map((drip, i) => (
          <mesh
            key={i}
            geometry={drip.geometry}
            material={materials.ganache}
            position={[drip.x, 0.098, drip.z]}
            rotation={[0, drip.rotY, 0]}
            castShadow
            receiveShadow
          />
        ))}
        {/* Tall sculptural whipped-cream swirls with pointed finishing tips */}
        {tallSwirls.map((swirl, i) => (
          <mesh
            key={i}
            geometry={geometries.tallSwirl}
            material={
              swirl.tone === 'blush'
                ? materials.blushAccent
                : swirl.tone === 'white'
                  ? materials.whiteHighlight
                  : materials.champagneCream
            }
            position={[swirl.x, 0.104, swirl.z]}
            rotation={[0, swirl.rotY, 0]}
            scale={[swirl.scaleXZ, swirl.scaleY, swirl.scaleXZ]}
            castShadow
            receiveShadow
          />
        ))}
        {/* Delicate folded buttercream rose petals nestled between rosettes */}
        {foldedPetals.map((petal, i) => (
          <mesh
            key={i}
            geometry={geometries.petal}
            material={
              petal.tone === 'blush'
                ? materials.blushAccent
                : petal.tone === 'white'
                  ? materials.whiteHighlight
                  : materials.champagnePetal
            }
            position={[petal.x, 0.1, petal.z]}
            rotation={[petal.tiltX, petal.rotY, 0]}
            scale={[petal.scale, petal.scale, petal.scale]}
            castShadow
            receiveShadow
          />
        ))}
      </group>

      {/* Large & Small Sculpted Luxury Buttercream Rosettes */}
      {roseRing.map((rose, i) => (
        <group
          key={i}
          ref={(el) => { roseRefs.current[i] = el }}
          position={[rose.x, TOP_WITH_CREAM + 0.088 + rose.yOffset, rose.z]}
          rotation={[rose.tiltX, rose.rotY, rose.tiltZ]}
          scale={[0.001, 0.001, 0.001]}
        >
          <mesh
            geometry={rose.large ? geometries.roseLarge : geometries.roseSmall}
            material={rose.large ? materials.ivoryPiped : rose.blush ? materials.blushAccent : materials.champagneCream}
            castShadow
            receiveShadow
          />
        </group>
      ))}

      {/* Lush Center Piped Ivory Buttercream Rosette Nest */}
      <group ref={centerRoseRef} position={[0, TOP_WITH_CREAM + 0.082, 0]} scale={[0.001, 0.001, 0.001]}>
        <mesh geometry={geometries.centerRose} material={materials.ivoryPiped} castShadow receiveShadow />
      </group>

      {/* Cute Glossy Red Cherry Topper */}
      <group ref={cherryRef} position={[0, TOP_WITH_CREAM + 0.19, 0]} rotation={[0.04, 0.35, -0.06]}>
        <mesh geometry={geometries.cherry} material={materials.cherry} castShadow receiveShadow />
        <mesh geometry={geometries.stem} material={materials.stem} castShadow />
        <mesh geometry={geometries.stemTip} material={materials.stem} position={[0.245, 0.91, 0.04]} />
      </group>
    </group>
  )
}
