export type CakeQuality = {
  mobile: boolean
  reducedMotion: boolean
  lowPower: boolean
  dpr: [number, number]
  segments: number
  seeds: number
  flakes: number
  particles: number
  droplets: number
  shadows: boolean
}

export function detectCakeQuality(): CakeQuality {
  const mobile = window.matchMedia('(max-width: 767px)').matches
  const tablet = window.matchMedia('(max-width: 1023px)').matches
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const cores = navigator.hardwareConcurrency || 4
  const memory = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8
  const lowPower = reducedMotion || cores <= 4 || memory <= 4
  return {
    mobile,
    reducedMotion,
    lowPower,
    dpr: mobile || lowPower ? [1, 1.25] : tablet ? [1, 1.5] : [1, 1.75],
    segments: mobile || lowPower ? 48 : 80,
    seeds: mobile || lowPower ? 72 : 140,
    flakes: mobile || lowPower ? 48 : 110,
    particles: mobile || lowPower ? 18 : 42,
    droplets: mobile || lowPower ? 4 : 8,
    shadows: !mobile && !lowPower,
  }
}

export function canUseWebGL() {
  try {
    const canvas = document.createElement('canvas')
    return Boolean(canvas.getContext('webgl2') || canvas.getContext('webgl'))
  } catch {
    return false
  }
}
