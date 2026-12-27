import * as THREE from 'three'

type Maps = {
  map: THREE.CanvasTexture
  roughnessMap: THREE.CanvasTexture
  normalMap: THREE.CanvasTexture
}

function makeCanvas(size: number) {
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) throw new Error('Canvas unsupported')
  return { canvas, ctx }
}

function toTexture(canvas: HTMLCanvasElement, color: boolean) {
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = color ? THREE.SRGBColorSpace : THREE.NoColorSpace
  texture.wrapS = THREE.RepeatWrapping
  texture.wrapT = THREE.RepeatWrapping
  texture.anisotropy = 8
  texture.needsUpdate = true
  return texture
}

function hash(x: number, y: number) {
  const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453
  return n - Math.floor(n)
}

function fade(t: number) {
  return t * t * (3 - 2 * t)
}

function noise2(x: number, y: number) {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const tx = fade(x - x0)
  const ty = fade(y - y0)
  const a = hash(x0, y0)
  const b = hash(x0 + 1, y0)
  const c = hash(x0, y0 + 1)
  const d = hash(x0 + 1, y0 + 1)
  return a + (b - a) * tx + (c - a) * ty + (a - b - c + d) * tx * ty
}

function fbm2(x: number, y: number, octaves = 5) {
  let value = 0
  let amp = 0.5
  let freq = 1
  for (let i = 0; i < octaves; i++) {
    value += noise2(x * freq, y * freq) * amp
    freq *= 2.07
    amp *= 0.5
  }
  return value
}

function heightToNormal(height: Float32Array, size: number, strength: number) {
  const { canvas, ctx } = makeCanvas(size)
  const image = ctx.createImageData(size, size)
  const at = (x: number, y: number) => height[((y + size) % size) * size + ((x + size) % size)]
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * strength
      const dy = (at(x, y + 1) - at(x, y - 1)) * strength
      const nx = -dx
      const ny = -dy
      const nz = 1
      const len = Math.hypot(nx, ny, nz) || 1
      const i = (y * size + x) * 4
      image.data[i] = ((nx / len) * 0.5 + 0.5) * 255
      image.data[i + 1] = ((ny / len) * 0.5 + 0.5) * 255
      image.data[i + 2] = ((nz / len) * 0.5 + 0.5) * 255
      image.data[i + 3] = 255
    }
  }
  ctx.putImageData(image, 0, 0)
  return toTexture(canvas, false)
}

function grayTexture(values: Float32Array, size: number) {
  const { canvas, ctx } = makeCanvas(size)
  const image = ctx.createImageData(size, size)
  for (let i = 0; i < values.length; i++) {
    const v = Math.max(0, Math.min(255, values[i] * 255))
    image.data[i * 4] = v
    image.data[i * 4 + 1] = v
    image.data[i * 4 + 2] = v
    image.data[i * 4 + 3] = 255
  }
  ctx.putImageData(image, 0, 0)
  return toTexture(canvas, false)
}

export function makeSpongeMaps(size = 512): Maps {
  const { canvas, ctx } = makeCanvas(size)
  const image = ctx.createImageData(size, size)
  const height = new Float32Array(size * size)
  const rough = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size
      const crumb = fbm2(u * 22, v * 22, 5)
      const poreField = fbm2(u * 48, v * 36, 3)
      const pore = poreField > 0.58 ? (poreField - 0.58) * 2.6 : 0
      const toast = fbm2(u * 5, v * 5, 3)
      const r = 236 - crumb * 28 - pore * 46 + toast * 10
      const g = 214 - crumb * 34 - pore * 42 + toast * 6
      const b = 168 - crumb * 30 - pore * 28
      const i = (y * size + x) * 4
      image.data[i] = r
      image.data[i + 1] = g
      image.data[i + 2] = b
      image.data[i + 3] = 255
      height[y * size + x] = crumb * 0.55 + pore * 0.7
      rough[y * size + x] = 0.82 + crumb * 0.12 + pore * 0.08
    }
  }
  ctx.putImageData(image, 0, 0)
  return {
    map: toTexture(canvas, true),
    roughnessMap: grayTexture(rough, size),
    normalMap: heightToNormal(height, size, 4.8),
  }
}

export function makeCreamMaps(tint: [number, number, number] = [247, 241, 230], size = 512): Maps {
  const { canvas, ctx } = makeCanvas(size)
  const image = ctx.createImageData(size, size)
  const height = new Float32Array(size * size)
  const rough = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size
      const grain = fbm2(u * 28, v * 28, 4)
      const whip = fbm2(u * 9 + v * 2, v * 11, 4)
      const streak = Math.sin((u * 7 + v * 18) * Math.PI) * 0.5 + 0.5
      const shade = grain * 8 + whip * 6 + streak * 3
      const i = (y * size + x) * 4
      image.data[i] = tint[0] - shade
      image.data[i + 1] = tint[1] - shade * 0.92
      image.data[i + 2] = tint[2] - shade * 0.8
      image.data[i + 3] = 255
      height[y * size + x] = grain * 0.45 + whip * 0.4 + streak * 0.12
      rough[y * size + x] = 0.5 + grain * 0.18 + whip * 0.1
    }
  }
  ctx.putImageData(image, 0, 0)
  return {
    map: toTexture(canvas, true),
    roughnessMap: grayTexture(rough, size),
    normalMap: heightToNormal(height, size, 2.4),
  }
}

export function makeBerryMaps(size = 512): Maps {
  const { canvas, ctx } = makeCanvas(size)
  const image = ctx.createImageData(size, size)
  const height = new Float32Array(size * size)
  const rough = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size
      const blotch = fbm2(u * 7, v * 7, 4)
      const fine = fbm2(u * 26, v * 26, 3)
      const row = Math.abs(Math.sin((v * 18 + Math.sin(u * 12) * 0.4) * Math.PI))
      const seed = row > 0.92 && fine > 0.45 ? 1 : 0
      const i = (y * size + x) * 4
      image.data[i] = 168 + blotch * 48 - seed * 40 + fine * 10
      image.data[i + 1] = 22 + blotch * 18 - seed * 8
      image.data[i + 2] = 28 + blotch * 16
      image.data[i + 3] = 255
      height[y * size + x] = blotch * 0.25 + fine * 0.15 - seed * 0.55
      rough[y * size + x] = 0.28 + fine * 0.12 + seed * 0.18
    }
  }
  ctx.putImageData(image, 0, 0)
  return {
    map: toTexture(canvas, true),
    roughnessMap: grayTexture(rough, size),
    normalMap: heightToNormal(height, size, 3.6),
  }
}

export function makeChocolateMaps(size = 256): Maps {
  const { canvas, ctx } = makeCanvas(size)
  const image = ctx.createImageData(size, size)
  const height = new Float32Array(size * size)
  const rough = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size
      const grain = fbm2(u * 16, v * 16, 4)
      const scrape = Math.abs(Math.sin((u * 22 + v * 3) * Math.PI))
      const i = (y * size + x) * 4
      image.data[i] = 244 - grain * 14 - scrape * 6
      image.data[i + 1] = 232 - grain * 16 - scrape * 8
      image.data[i + 2] = 210 - grain * 18 - scrape * 8
      image.data[i + 3] = 255
      height[y * size + x] = grain * 0.35 + scrape * 0.2
      rough[y * size + x] = 0.28 + grain * 0.16
    }
  }
  ctx.putImageData(image, 0, 0)
  return {
    map: toTexture(canvas, true),
    roughnessMap: grayTexture(rough, size),
    normalMap: heightToNormal(height, size, 2.1),
  }
}

export function makeLeafMaps(size = 256): Maps {
  const { canvas, ctx } = makeCanvas(size)
  const image = ctx.createImageData(size, size)
  const height = new Float32Array(size * size)
  const rough = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const u = x / size
      const v = y / size
      const vein = Math.abs(u - 0.5) < 0.03 ? 1 : Math.abs(Math.sin((v * 10 + Math.abs(u - 0.5) * 8) * Math.PI))
      const grain = fbm2(u * 14, v * 14, 3)
      const i = (y * size + x) * 4
      image.data[i] = 46 + grain * 18 + vein * 16
      image.data[i + 1] = 104 + grain * 22 + vein * 20
      image.data[i + 2] = 42 + grain * 12
      image.data[i + 3] = 255
      height[y * size + x] = grain * 0.3 + vein * 0.45
      rough[y * size + x] = 0.46 + grain * 0.16
    }
  }
  ctx.putImageData(image, 0, 0)
  return {
    map: toTexture(canvas, true),
    roughnessMap: grayTexture(rough, size),
    normalMap: heightToNormal(height, size, 2.8),
  }
}

export function makeCeramicMaps(size = 256): Maps {
  const { canvas, ctx } = makeCanvas(size)
  const image = ctx.createImageData(size, size)
  const height = new Float32Array(size * size)
  const rough = new Float32Array(size * size)
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const grain = fbm2((x / size) * 10, (y / size) * 10, 3)
      const i = (y * size + x) * 4
      image.data[i] = 246 - grain * 6
      image.data[i + 1] = 240 - grain * 6
      image.data[i + 2] = 230 - grain * 5
      image.data[i + 3] = 255
      height[y * size + x] = grain * 0.2
      rough[y * size + x] = 0.18 + grain * 0.08
    }
  }
  ctx.putImageData(image, 0, 0)
  return {
    map: toTexture(canvas, true),
    roughnessMap: grayTexture(rough, size),
    normalMap: heightToNormal(height, size, 1.2),
  }
}
