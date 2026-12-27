import * as THREE from 'three'

function fade(t: number) {
  return t * t * t * (t * (t * 6 - 15) + 10)
}

function lerp(a: number, b: number, t: number) {
  return a + (b - a) * t
}

function hash(x: number, y: number, z: number) {
  const n = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453123
  return n - Math.floor(n)
}

export function valueNoise(x: number, y: number, z: number) {
  const x0 = Math.floor(x)
  const y0 = Math.floor(y)
  const z0 = Math.floor(z)
  const tx = fade(x - x0)
  const ty = fade(y - y0)
  const tz = fade(z - z0)
  const n000 = hash(x0, y0, z0)
  const n100 = hash(x0 + 1, y0, z0)
  const n010 = hash(x0, y0 + 1, z0)
  const n110 = hash(x0 + 1, y0 + 1, z0)
  const n001 = hash(x0, y0, z0 + 1)
  const n101 = hash(x0 + 1, y0, z0 + 1)
  const n011 = hash(x0, y0 + 1, z0 + 1)
  const n111 = hash(x0 + 1, y0 + 1, z0 + 1)
  return lerp(
    lerp(lerp(n000, n100, tx), lerp(n010, n110, tx), ty),
    lerp(lerp(n001, n101, tx), lerp(n011, n111, tx), ty),
    tz,
  )
}

export function fbm(x: number, y: number, z: number, octaves = 4) {
  let value = 0
  let amp = 0.5
  let freq = 1
  for (let i = 0; i < octaves; i++) {
    value += valueNoise(x * freq, y * freq, z * freq) * amp
    freq *= 2.03
    amp *= 0.5
  }
  return value
}

function finish(geometry: THREE.BufferGeometry) {
  geometry.computeVertexNormals()
  geometry.computeTangents()
  return geometry
}

export function makeSpongeGeometry(radius: number, height: number, segments: number) {
  const geometry = new THREE.CylinderGeometry(radius, radius * 0.996, height, segments, 22, false)
  const position = geometry.attributes.position
  const half = height / 2
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const radial = Math.hypot(x, z)
    const theta = Math.atan2(z, x)
    const n = fbm(x * 6.4, y * 7.2, z * 6.4, 5)
    const crumb = fbm(x * 18, y * 16, z * 18, 3)
    const pore = fbm(x * 34, y * 28, z * 34, 2)
    if (radial > radius * 0.72) {
      const push = (n - 0.5) * 0.036 + (crumb - 0.5) * 0.022 + (pore - 0.52) * 0.016
      const nx = radial > 0.0001 ? x / radial : 0
      const nz = radial > 0.0001 ? z / radial : 0
      position.setXYZ(i, x + nx * push, y + (n - 0.5) * 0.01, z + nz * push)
    }
    if (Math.abs(y) > half * 0.72) {
      const dome = (1 - Math.min(1, radial / radius)) * 0.018 * Math.sign(y)
      const crust = (fbm(Math.cos(theta) * 5, y * 3, Math.sin(theta) * 5, 3) - 0.5) * 0.014
      position.setY(i, position.getY(i) + dome + crust)
    }
  }
  position.needsUpdate = true
  return finish(geometry)
}

export function makeCreamFillGeometry(radius: number, height: number, segments: number) {
  const geometry = new THREE.CylinderGeometry(radius * 1.012, radius * 0.998, height, segments, 10, false)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const radial = Math.hypot(x, z)
    if (radial < 0.001) continue
    const theta = Math.atan2(z, x)
    const overflow = Math.max(0, radial / radius - 0.78)
    const wave = Math.sin(theta * 7.0 + y * 9) * 0.012 + (fbm(x * 5, y * 4, z * 5, 3) - 0.5) * 0.02
    const drip = overflow * (0.01 + Math.max(0, Math.sin(theta * 5.0 + 0.8)) * 0.018)
    position.setXYZ(
      i,
      x + (x / radial) * (wave + drip),
      y + (fbm(x * 8, y * 6, z * 8, 2) - 0.5) * 0.008,
      z + (z / radial) * (wave + drip),
    )
  }
  position.needsUpdate = true
  return finish(geometry)
}

export function makeOuterCreamGeometry(radius: number, height: number, segments: number) {
  const half = height / 2
  const profile = [
    new THREE.Vector2(0.001, -half),
    new THREE.Vector2(radius * 0.96, -half),
    new THREE.Vector2(radius * 1.01, -half + 0.03),
    new THREE.Vector2(radius * 1.018, -half + 0.12),
    new THREE.Vector2(radius * 1.012, 0),
    new THREE.Vector2(radius * 1.02, half - 0.14),
    new THREE.Vector2(radius * 1.006, half - 0.045),
    new THREE.Vector2(radius * 0.94, half - 0.012),
    new THREE.Vector2(radius * 0.72, half + 0.006),
    new THREE.Vector2(radius * 0.28, half + 0.012),
    new THREE.Vector2(0.001, half + 0.01),
  ]
  const geometry = new THREE.LatheGeometry(profile, segments)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const radial = Math.hypot(x, z)
    if (radial < radius * 0.55) {
      if (y > half * 0.7) {
        position.setY(i, y + (fbm(x * 7, y * 5, z * 7, 3) - 0.5) * 0.012)
      }
      continue
    }
    const theta = Math.atan2(z, x)
    const spatula = Math.sin(theta * 2.4 + y * 5.5) * 0.01 + Math.sin(theta * 5.2 - y * 3.1) * 0.006
    const handmade = (fbm(Math.cos(theta) * 3.2, y * 2.4, Math.sin(theta) * 3.2, 4) - 0.5) * 0.018
    const ridge = Math.sin(y * 26) * 0.0045
    const lip = y > half * 0.55 ? (fbm(x * 6, y * 4, z * 6, 3) - 0.48) * 0.012 : 0
    const push = spatula + handmade + ridge + lip
    position.setXYZ(i, x + (x / radial) * push, y, z + (z / radial) * push)
  }
  position.needsUpdate = true
  return finish(geometry)
}

export function makeRosetteGeometry(ridges = 8, turns = 1.62, radius = 0.15) {
  const tubular = 64
  const radial = 16
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []
  const points: THREE.Vector3[] = []
  for (let i = 0; i <= tubular; i++) {
    const t = i / tubular
    const angle = t * turns * Math.PI * 2
    const r = 0.018 + t * radius
    const y = 0.018 + Math.sin(t * Math.PI) * 0.055 + t * 0.028
    points.push(new THREE.Vector3(Math.cos(angle) * r, y, Math.sin(angle) * r))
  }
  const curve = new THREE.CatmullRomCurve3(points)
  const frames = curve.computeFrenetFrames(tubular, false)
  for (let i = 0; i <= tubular; i++) {
    const t = i / tubular
    const point = curve.getPointAt(t)
    const normal = frames.normals[i]
    const binormal = frames.binormals[i]
    const thickness = 0.028 * (1 - t * 0.42) + 0.012
    for (let j = 0; j <= radial; j++) {
      const v = j / radial
      const a = v * Math.PI * 2
      const star = 1 + Math.cos(a * ridges) * 0.38
      const rx = Math.cos(a) * thickness * star
      const ry = Math.sin(a) * thickness * 0.78 * star
      const px = point.x + normal.x * rx + binormal.x * ry
      const py = point.y + normal.y * rx + binormal.y * ry
      const pz = point.z + normal.z * rx + binormal.z * ry
      positions.push(px, py, pz)
      uvs.push(t, v)
    }
  }
  for (let i = 0; i < tubular; i++) {
    for (let j = 0; j < radial; j++) {
      const a = i * (radial + 1) + j
      const b = (i + 1) * (radial + 1) + j
      indices.push(a, b, a + 1, b, b + 1, a + 1)
    }
  }
  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  return finish(geometry)
}

export function makeStrawberryGeometry(detail: number) {
  const profile = [
    new THREE.Vector2(0.001, -1.22),
    new THREE.Vector2(0.08, -1.16),
    new THREE.Vector2(0.22, -1.02),
    new THREE.Vector2(0.42, -0.8),
    new THREE.Vector2(0.62, -0.52),
    new THREE.Vector2(0.78, -0.22),
    new THREE.Vector2(0.88, 0.08),
    new THREE.Vector2(0.9, 0.32),
    new THREE.Vector2(0.82, 0.54),
    new THREE.Vector2(0.66, 0.72),
    new THREE.Vector2(0.44, 0.86),
    new THREE.Vector2(0.22, 0.96),
    new THREE.Vector2(0.08, 1.02),
    new THREE.Vector2(0.001, 1.04),
  ]
  const geometry = new THREE.LatheGeometry(profile, detail)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const theta = Math.atan2(z, x)
    const radial = Math.hypot(x, z)
    const heart = 1 + Math.cos(theta) * 0.045 + Math.sin(theta * 2) * 0.02
    const organic = 1 + Math.sin(theta * 5 + y * 3) * 0.018 + (fbm(x * 4, y * 3, z * 4, 3) - 0.5) * 0.04
    const taper = y > 0.55 ? 1 - (y - 0.55) * 0.04 : 1
    position.setXYZ(i, x * heart * organic * taper, y, z * heart * organic * taper * 0.97)
    if (radial > 0.08) {
      const seedWave = Math.sin(theta * 11 + y * 14) * Math.sin(y * 9 + theta * 3)
      if (seedWave > 0.72) {
        const dent = (seedWave - 0.72) * 0.035
        const nx = x / Math.max(radial, 0.0001)
        const nz = z / Math.max(radial, 0.0001)
        position.setXYZ(i, position.getX(i) - nx * dent, y, position.getZ(i) - nz * dent)
      }
    }
  }
  position.needsUpdate = true
  return finish(geometry)
}

export function strawberrySurfacePoint(u: number, v: number, scale: number) {
  const theta = u * Math.PI * 2
  const t = THREE.MathUtils.clamp(v, 0.1, 0.9)
  const y = THREE.MathUtils.lerp(-1.12, 0.9, t)
  const belly = Math.sin(Math.pow(t, 0.92) * Math.PI) * 0.9
  const heart = 1 + Math.cos(theta) * 0.045
  const r = Math.max(0.1, belly) * heart * scale
  return new THREE.Vector3(Math.cos(theta) * r, y * scale, Math.sin(theta) * r * 0.97)
}

export function makeSeedGeometry() {
  const geometry = new THREE.SphereGeometry(1, 7, 6)
  geometry.scale(0.55, 1.15, 0.38)
  return geometry
}

export function makeLeafGeometry() {
  const shape = new THREE.Shape()
  shape.moveTo(0, 0)
  shape.bezierCurveTo(0.05, 0.04, 0.1, 0.1, 0.11, 0.18)
  shape.lineTo(0.13, 0.2)
  shape.lineTo(0.1, 0.24)
  shape.lineTo(0.12, 0.28)
  shape.lineTo(0.08, 0.32)
  shape.bezierCurveTo(0.05, 0.38, 0.02, 0.42, 0, 0.46)
  shape.bezierCurveTo(-0.02, 0.42, -0.05, 0.38, -0.08, 0.32)
  shape.lineTo(-0.12, 0.28)
  shape.lineTo(-0.1, 0.24)
  shape.lineTo(-0.13, 0.2)
  shape.lineTo(-0.11, 0.18)
  shape.bezierCurveTo(-0.1, 0.1, -0.05, 0.04, 0, 0)
  const geometry = new THREE.ShapeGeometry(shape, 12)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const curl = Math.sin(y * 6) * 0.03 + Math.abs(x) * 0.08
    position.setZ(i, curl - y * 0.12)
  }
  geometry.rotateX(-Math.PI / 2.35)
  return finish(geometry)
}

export function makeChocolateCurlGeometry(variant: number) {
  const lengthSegs = 20
  const widthSegs = 5
  const curl = 1.85 + (variant % 4) * 0.32
  const length = 0.11 + (variant % 5) * 0.018
  const width = 0.022 + (variant % 3) * 0.007
  const thickness = 0.0028 + (variant % 3) * 0.0008
  const twist = ((variant % 7) - 3) * 0.18
  const positions: number[] = []
  const uvs: number[] = []
  const indices: number[] = []

  const point = (t: number, w: number, side: number) => {
    const angle = t * curl
    const x = Math.sin(angle) * (0.045 + t * 0.02) + t * length * 0.35
    const y = (1 - Math.cos(angle)) * 0.055 + t * 0.02
    const z = (w - 0.5) * width * (0.85 + Math.sin(t * Math.PI) * 0.25) + Math.sin(t * 8 + variant) * 0.004
    const nx = Math.cos(angle)
    const ny = Math.sin(angle)
    return [
      x + nx * side * thickness + twist * t * 0.02,
      y + ny * side * thickness,
      z,
    ]
  }

  for (let side = 0; side < 2; side++) {
    const s = side === 0 ? 1 : -1
    for (let i = 0; i <= lengthSegs; i++) {
      for (let j = 0; j <= widthSegs; j++) {
        const t = i / lengthSegs
        const w = j / widthSegs
        const p = point(t, w, s)
        positions.push(p[0], p[1], p[2])
        uvs.push(t, w)
      }
    }
  }

  const stride = (lengthSegs + 1) * (widthSegs + 1)
  const idx = (side: number, i: number, j: number) => side * stride + i * (widthSegs + 1) + j
  for (let side = 0; side < 2; side++) {
    for (let i = 0; i < lengthSegs; i++) {
      for (let j = 0; j < widthSegs; j++) {
        const a = idx(side, i, j)
        const b = idx(side, i + 1, j)
        const c = idx(side, i, j + 1)
        const d = idx(side, i + 1, j + 1)
        if (side === 0) indices.push(a, b, c, b, d, c)
        else indices.push(a, c, b, b, c, d)
      }
    }
  }
  for (let i = 0; i < lengthSegs; i++) {
    const a = idx(0, i, 0)
    const b = idx(0, i + 1, 0)
    const c = idx(1, i, 0)
    const d = idx(1, i + 1, 0)
    indices.push(a, c, b, b, c, d)
    const e = idx(0, i, widthSegs)
    const f = idx(0, i + 1, widthSegs)
    const g = idx(1, i, widthSegs)
    const h = idx(1, i + 1, widthSegs)
    indices.push(e, f, g, f, h, g)
  }

  const geometry = new THREE.BufferGeometry()
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3))
  geometry.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2))
  geometry.setIndex(indices)
  return finish(geometry)
}

export function makePlateGeometry(segments: number) {
  const profile = [
    new THREE.Vector2(0.001, -0.055),
    new THREE.Vector2(0.24, -0.055),
    new THREE.Vector2(0.3, -0.03),
    new THREE.Vector2(0.62, -0.012),
    new THREE.Vector2(1.22, 0.0),
    new THREE.Vector2(1.46, 0.018),
    new THREE.Vector2(1.56, 0.048),
    new THREE.Vector2(1.58, 0.07),
    new THREE.Vector2(1.52, 0.078),
    new THREE.Vector2(1.4, 0.05),
    new THREE.Vector2(1.18, 0.028),
    new THREE.Vector2(0.7, 0.02),
    new THREE.Vector2(0.001, 0.018),
  ]
  return finish(new THREE.LatheGeometry(profile, segments))
}

export function makeBerrySliceGeometry() {
  const geometry = new THREE.SphereGeometry(0.09, 12, 10, 0, Math.PI)
  geometry.scale(1, 0.72, 0.55)
  return finish(geometry)
}

export function makeGanacheCapGeometry(radius: number, segments: number) {
  const geometry = new THREE.CylinderGeometry(radius * 0.98, radius, 0.045, segments, 1, false)
  const position = geometry.attributes.position
  for (let i = 0; i < position.count; i++) {
    const x = position.getX(i)
    const y = position.getY(i)
    const z = position.getZ(i)
    const radial = Math.hypot(x, z)
    if (radial > radius * 0.7 && y < 0) {
      position.setY(i, y - (0.5 + Math.sin(Math.atan2(z, x) * 7) * 0.5) * 0.012)
    }
  }
  return finish(geometry)
}

export function makeGanacheDripGeometry() {
  const geometry = new THREE.SphereGeometry(0.055, 14, 12)
  geometry.scale(0.72, 1.85, 0.72)
  return finish(geometry)
}
