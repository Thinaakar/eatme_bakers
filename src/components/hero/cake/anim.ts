export type CakeAnim = {
  strawberry: number
  spin: number
  ring: number
  burst: number
  sponge1: number
  cream1: number
  sponge2: number
  berryCream: number
  sponge3: number
  outerCream: number
  explode: number
  chocolate: number
  creamDecor: number
  topBerries: number
  stand: number
  cameraZ: number
  cameraY: number
  orbit: number
  darkness: number
  keyLight: number
  particles: number
  copy: number
  hover: number
}

function smoothstep(value: number) {
  const t = Math.min(1, Math.max(0, value))
  return t * t * (3 - 2 * t)
}

function span(progress: number, start: number, end: number) {
  return smoothstep((progress - start) / (end - start))
}

export function applyScrollProgress(anim: CakeAnim, progress: number) {
  const p = Math.min(1, Math.max(0, progress))
  anim.darkness = 1 - span(p, 0, 0.1)
  anim.keyLight = 0.42 + span(p, 0, 0.16) * 0.58
  anim.particles = 0.14 + span(p, 0.08, 0.4) * 0.22
  anim.strawberry = 1
  anim.ring = 0.18 + span(p, 0.04, 0.2) * 0.2
  anim.stand = 1
  anim.sponge1 = 1
  anim.cream1 = span(p, 0.2, 0.32)
  anim.sponge2 = span(p, 0.3, 0.42)
  anim.berryCream = span(p, 0.4, 0.52)
  anim.sponge3 = span(p, 0.5, 0.62)
  anim.outerCream = span(p, 0.6, 0.74)
  anim.chocolate = span(p, 0.72, 0.84)
  anim.creamDecor = span(p, 0.82, 0.91)
  anim.topBerries = span(p, 0.87, 0.96)
  anim.explode = 0
  anim.burst = 0
  anim.spin = span(p, 0.9, 1)
  anim.cameraZ = 6.7 - span(p, 0.88, 1) * 0.45
  anim.cameraY = 1.28 + span(p, 0.9, 1) * 0.06
  anim.orbit = span(p, 0.86, 1) * 0.7
  anim.copy = 1
}

export function createCakeAnim(finale = false): CakeAnim {
  if (finale) {
    return {
      strawberry: 1, spin: 0.35, ring: 0.12, burst: 0, sponge1: 1, cream1: 1, sponge2: 1,
      berryCream: 1, sponge3: 1, outerCream: 1, explode: 0, chocolate: 1, creamDecor: 1,
      topBerries: 1, stand: 1, cameraZ: 6.25, cameraY: 1.34, orbit: 0.42, darkness: 0,
      keyLight: 1, particles: 0.16, copy: 1, hover: 0,
    }
  }
  return {
    strawberry: 1, spin: 0, ring: 0.18, burst: 0, sponge1: 1, cream1: 0, sponge2: 0,
    berryCream: 0, sponge3: 0, outerCream: 0, explode: 0, chocolate: 0, creamDecor: 0,
    topBerries: 0, stand: 1, cameraZ: 6.7, cameraY: 1.28, orbit: 0, darkness: 0,
    keyLight: 0.08, particles: 0.28, copy: 0, hover: 0,
  }
}

export const LAYER = {
  stand: -0.08,
  sponge1: 0.12,
  cream1: 0.265,
  sponge2: 0.41,
  berryCream: 0.555,
  sponge3: 0.70,
  creamTop: 0.86,
  chocolate: 0.48,
  decor: 1.06,
  berries: 1.12,
  strawberryTop: 1.26,
  strawberryHeart: 0.52,
} as const
