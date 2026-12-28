import { useEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'

type Props = {
  revealed: boolean
  reducedMotion: boolean
  mobile: boolean
  replayToken: number
  offsetX?: number
}

const BRAND_TEXT = "EATME BAKER'S"

type GlyphAsset = {
  char: string
  isSpace: boolean
  bodyTexture: THREE.CanvasTexture | null
  glowTexture: THREE.CanvasTexture | null
  /** Width of the plane in em (includes transparent glow bleed padding) */
  planeWidthEm: number
  /** Height of the plane in em (includes transparent glow bleed padding) */
  planeHeightEm: number
  /** Center-to-center arc spacing offset from string midpoint, normalized later to curve fraction */
  centerEm: number
  /** Index for right-to-left reveal stagger */
  index: number
}

type FontAtlas = {
  glyphs: GlyphAsset[]
  totalWidthEm: number
  fontFamily: string
  dispose: () => void
}

const BODY_VERTEX_SHADER = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`

const BODY_FRAGMENT_SHADER = /* glsl */ `
  uniform sampler2D uMap;
  uniform float uOpacity;
  uniform float uShimmer;
  uniform vec3 uIvoryColor;
  uniform vec3 uChampagneColor;
  varying vec2 vUv;

  void main() {
    vec4 tex = texture2D(uMap, vUv);
    if (tex.a < 0.01) discard;

    // Very subtle champagne/warm-ivory crown whisper (keeps chocolate-brown #70434B crisp)
    float upperBias = smoothstep(0.35, 0.85, vUv.y);
    vec3 sheenColor = mix(uChampagneColor, uIvoryColor, 0.35);
    float sheenAmount = clamp(uShimmer * (0.35 + 0.65 * upperBias), 0.0, 0.14);

    vec3 col = mix(tex.rgb, sheenColor, sheenAmount);
    float alpha = tex.a * uOpacity;

    gl_FragColor = vec4(col, alpha);
    #include <colorspace_fragment>
  }
`

// Subtle kerning tweaks in em for refined editorial serif proportions
function pairKerningEm(prev: string, curr: string) {
  if (prev === 'A' && curr === 'T') return -0.025
  if (prev === 'T' && curr === 'M') return -0.01
  if (prev === 'A' && curr === 'K') return -0.015
  if (prev === 'E' && curr === 'R') return 0.0
  if (prev === 'R' && curr === "'") return -0.02
  if (prev === "'" && curr === 'S') return -0.035
  return 0
}

function buildFontAtlas(fontLoaded: boolean): FontAtlas {
  if (typeof document === 'undefined') {
    return {
      glyphs: [],
      totalWidthEm: 1,
      fontFamily: 'Georgia, serif',
      dispose: () => {},
    }
  }

  const fontSize = 180
  const fontFamily = fontLoaded
    ? '"Fraunces", Georgia, "Times New Roman", serif'
    : 'Georgia, "Times New Roman", serif'
  const fontDecl = `700 ${fontSize}px ${fontFamily}`

  const measureCanvas = document.createElement('canvas')
  measureCanvas.width = 64
  measureCanvas.height = 64
  const mctx = measureCanvas.getContext('2d')

  const chars = Array.from(BRAND_TEXT)
  const trackingEm = 0.17
  const spaceEm = 0.45

  const advancesEm: number[] = []
  let cursorEm = 0

  if (mctx) {
    mctx.font = fontDecl
  }

  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    if (i > 0) {
      cursorEm += pairKerningEm(chars[i - 1], ch)
    }
    if (ch === ' ') {
      advancesEm.push(spaceEm)
      cursorEm += spaceEm
    } else {
      const wPx = mctx ? mctx.measureText(ch).width : fontSize * 0.65
      const wEm = Math.max(0.22, wPx / fontSize)
      advancesEm.push(wEm)
      cursorEm += wEm
    }
    if (i < chars.length - 1 && ch !== ' ' && chars[i + 1] !== ' ') {
      cursorEm += trackingEm
    }
  }

  const totalWidthEm = cursorEm
  const halfTotalEm = totalWidthEm / 2

  // Re-walk to assign each glyph's exact centered arc position and create crisp paired textures
  const glyphs: GlyphAsset[] = []
  const disposables: THREE.CanvasTexture[] = []
  const padPx = 56 // Generous padding so soft outer bloom never clips at plane borders
  const canvasH = 320
  const baselineCenterY = canvasH * 0.54

  let xEm = 0
  for (let i = 0; i < chars.length; i++) {
    const ch = chars[i]
    if (i > 0) {
      xEm += pairKerningEm(chars[i - 1], ch)
    }
    const advEm = advancesEm[i]
    const centerEm = xEm + advEm / 2 - halfTotalEm

    if (ch === ' ') {
      glyphs.push({
        char: ch,
        isSpace: true,
        bodyTexture: null,
        glowTexture: null,
        planeWidthEm: 0,
        planeHeightEm: 0,
        centerEm,
        index: i,
      })
    } else {
      const glyphW = Math.ceil(advEm * fontSize)
      const canvasW = Math.max(192, glyphW + padPx * 2)
      const cx = canvasW / 2

      // 1. Sharp metallic editorial serif body (dusty rose -> champagne -> warm ivory crown)
      const bodyCanvas = document.createElement('canvas')
      bodyCanvas.width = canvasW
      bodyCanvas.height = canvasH
      const bctx = bodyCanvas.getContext('2d')

      if (bctx) {
        bctx.clearRect(0, 0, canvasW, canvasH)
        bctx.font = fontDecl
        bctx.textAlign = 'center'
        bctx.textBaseline = 'middle'

        // Elegant premium chocolate-brown (#70434B) editorial fill with delicate tonal richness
        const grad = bctx.createLinearGradient(0, baselineCenterY - fontSize * 0.44, 0, baselineCenterY + fontSize * 0.42)
        grad.addColorStop(0.0, '#85555E') // Soft sunlit cocoa-rose crown
        grad.addColorStop(0.3, '#764850')
        grad.addColorStop(0.6, '#70434B') // Exact requested chocolate-brown
        grad.addColorStop(1.0, '#5E363D') // Grounded serif anchor

        bctx.fillStyle = grad
        bctx.fillText(ch, cx, baselineCenterY)

        // Very subtle warm-ivory edge whisper inside the glyph (never thick or washed out)
        bctx.save()
        bctx.globalCompositeOperation = 'source-atop'
        bctx.strokeStyle = 'rgba(255, 240, 223, 0.32)'
        bctx.lineWidth = 1.4
        bctx.strokeText(ch, cx, baselineCenterY - 0.8)
        bctx.restore()
      }

      const bodyTexture = new THREE.CanvasTexture(bodyCanvas)
      bodyTexture.colorSpace = THREE.SRGBColorSpace
      bodyTexture.anisotropy = 4
      bodyTexture.minFilter = THREE.LinearMipmapLinearFilter
      bodyTexture.magFilter = THREE.LinearFilter
      bodyTexture.needsUpdate = true
      disposables.push(bodyTexture)

      // 2. Soft feathered luxury outer glow (normal-blended dusty rose + champagne + ivory aura)
      const glowCanvas = document.createElement('canvas')
      glowCanvas.width = canvasW
      glowCanvas.height = canvasH
      const gctx = glowCanvas.getContext('2d')

      if (gctx) {
        gctx.clearRect(0, 0, canvasW, canvasH)
        gctx.font = fontDecl
        gctx.textAlign = 'center'
        gctx.textBaseline = 'middle'

        // Subtle soft champagne outer glow (refined luxury illumination, never neon)
        gctx.save()
        gctx.shadowColor = 'rgba(232, 200, 185, 0.66)'
        gctx.shadowBlur = 28
        gctx.fillStyle = 'rgba(232, 200, 185, 0.22)'
        gctx.fillText(ch, cx, baselineCenterY)
        gctx.restore()

        // Soft warm-ivory inner halo lift
        gctx.save()
        gctx.shadowColor = 'rgba(255, 240, 223, 0.72)'
        gctx.shadowBlur = 12
        gctx.fillStyle = 'rgba(255, 240, 223, 0.24)'
        gctx.fillText(ch, cx, baselineCenterY)
        gctx.restore()
      }

      const glowTexture = new THREE.CanvasTexture(glowCanvas)
      glowTexture.colorSpace = THREE.SRGBColorSpace
      glowTexture.anisotropy = 4
      glowTexture.minFilter = THREE.LinearMipmapLinearFilter
      glowTexture.magFilter = THREE.LinearFilter
      glowTexture.needsUpdate = true
      disposables.push(glowTexture)

      glyphs.push({
        char: ch,
        isSpace: false,
        bodyTexture,
        glowTexture,
        planeWidthEm: canvasW / fontSize,
        planeHeightEm: canvasH / fontSize,
        centerEm,
        index: i,
      })
    }

    xEm += advEm
    if (i < chars.length - 1 && ch !== ' ' && chars[i + 1] !== ' ') {
      xEm += trackingEm
    }
  }

  return {
    glyphs,
    totalWidthEm,
    fontFamily,
    dispose: () => {
      disposables.forEach((tex) => tex.dispose())
    },
  }
}

export function BrandArcText({ revealed, reducedMotion, mobile, replayToken, offsetX = 0 }: Props) {
  const { size } = useThree()
  const [fontReady, setFontReady] = useState(false)

  const rootGroupRef = useRef<THREE.Group>(null)
  const animTimeRef = useRef(0)
  const animationCompletedRef = useRef(false)

  const ivoryColor = useMemo(() => new THREE.Color('#FFF0DF'), [])
  const champagneColor = useMemo(() => new THREE.Color('#E8C8B9'), [])

  // Ensure the editorial serif font Fraunces is loaded before finalizing glyph metrics & crisp textures
  useEffect(() => {
    if (typeof document === 'undefined' || !('fonts' in document)) return
    let active = true

    const loadFont = async () => {
      try {
        await document.fonts.load('700 180px "Fraunces"')
        await document.fonts.ready
        if (active) setFontReady(true)
      } catch {
        // Fallback serif remains cleanly active
      }
    }

    loadFont()
    return () => {
      active = false
    }
  }, [])

  const atlas = useMemo(() => buildFontAtlas(fontReady), [fontReady])

  useEffect(() => {
    return () => {
      atlas.dispose()
    }
  }, [atlas])

  // Adapt arch span gracefully on narrow viewports so letters never clip
  const aspect = size.height > 0 ? size.width / size.height : 1
  const desktopWidthScale = THREE.MathUtils.clamp(aspect / 0.88, 0.82, 1.05)
  const mobileWidthScale = THREE.MathUtils.clamp(aspect / 0.52, 0.84, 1.06)
  const widthScale = mobile ? mobileWidthScale : desktopWidthScale

  // Smooth invisible 3D curved spine crowning the upper cake region above the cherry stem
  // Desktop cherry stem top is ~y=2.24 (viewport top ~3.08); mobile stem top ~y=1.91 (viewport top ~3.52)
  const curve = useMemo(() => {
    const pts = mobile
      ? [
          new THREE.Vector3(-1.26 * widthScale, 1.92, -0.24),
          new THREE.Vector3(-0.88 * widthScale, 2.22, 0.12),
          new THREE.Vector3(-0.44 * widthScale, 2.38, 0.26),
          new THREE.Vector3(0, 2.43, 0.30),
          new THREE.Vector3(0.44 * widthScale, 2.38, 0.26),
          new THREE.Vector3(0.88 * widthScale, 2.22, 0.12),
          new THREE.Vector3(1.26 * widthScale, 1.92, -0.24),
        ]
      : [
          new THREE.Vector3(-1.62 * widthScale, 1.96, -0.32),
          new THREE.Vector3(-1.12 * widthScale, 2.34, 0.16),
          new THREE.Vector3(-0.56 * widthScale, 2.54, 0.36),
          new THREE.Vector3(0, 2.60, 0.42),
          new THREE.Vector3(0.56 * widthScale, 2.54, 0.36),
          new THREE.Vector3(1.12 * widthScale, 2.34, 0.16),
          new THREE.Vector3(1.62 * widthScale, 1.96, -0.32),
        ]
    return new THREE.CatmullRomCurve3(pts, false, 'centripetal', 0.5)
  }, [mobile, widthScale])

  const curveLength = useMemo(() => curve.getLength(), [curve])

  // Text occupies ~69% (desktop) / ~74% (mobile) of the curve so it gracefully glides along the path
  const arcFillFraction = mobile ? 0.74 : 0.69
  const textWorldWidth = curveLength * arcFillFraction
  const emScale = textWorldWidth / Math.max(atlas.totalWidthEm, 0.001)

  // Shared unit plane geometry disposed cleanly on unmount
  const planeGeo = useMemo(() => new THREE.PlaneGeometry(1, 1), [])
  useEffect(() => {
    return () => {
      planeGeo.dispose()
    }
  }, [planeGeo])

  // Paired body (ShaderMaterial) + soft halo (MeshBasicMaterial) per visible glyph
  const glyphMaterials = useMemo(() => {
    return atlas.glyphs.map((glyph) => {
      if (glyph.isSpace || !glyph.bodyTexture || !glyph.glowTexture) return null
      const body = new THREE.ShaderMaterial({
        vertexShader: BODY_VERTEX_SHADER,
        fragmentShader: BODY_FRAGMENT_SHADER,
        uniforms: {
          uMap: { value: glyph.bodyTexture },
          uOpacity: { value: 0 },
          uShimmer: { value: 0 },
          uIvoryColor: { value: ivoryColor },
          uChampagneColor: { value: champagneColor },
        },
        transparent: true,
        depthWrite: false,
        toneMapped: false,
      })
      const glow = new THREE.MeshBasicMaterial({
        map: glyph.glowTexture,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        toneMapped: false,
        blending: THREE.NormalBlending,
      })
      return { body, glow }
    })
  }, [atlas, champagneColor, ivoryColor])

  useEffect(() => {
    return () => {
      glyphMaterials.forEach((entry) => {
        if (!entry) return
        entry.body.dispose()
        entry.glow.dispose()
      })
    }
  }, [glyphMaterials])

  // Precompute each letter's FIXED resting transform along the curve ONCE.
  // No individual letter rotation, orbit, or recalculation ever happens during animation.
  const fixedGlyphTransforms = useMemo(() => {
    const centerU = mobile ? 0.485 : 0.48
    const pos = new THREE.Vector3()
    const tan = new THREE.Vector3()

    return atlas.glyphs.map((glyph) => {
      if (glyph.isSpace) return null
      const offsetU = (glyph.centerEm * emScale) / curveLength
      const u = THREE.MathUtils.clamp(centerU + offsetU, 0.01, 0.99)
      curve.getPointAt(u, pos)
      curve.getTangentAt(u, tan)
      const roll = Math.atan2(tan.y, tan.x)
      const yaw = THREE.MathUtils.clamp(Math.atan2(-tan.z, tan.x) * 0.56, -0.44, 0.44)
      const distToCenter = Math.abs(u - centerU)
      const sheen = Math.max(0, 1 - distToCenter / 0.22)
      const smoothSheen = sheen * sheen * (3 - 2 * sheen) * 0.14
      return {
        position: [pos.x, pos.y, pos.z] as [number, number, number],
        rotation: new THREE.Euler(0.06, yaw, roll, 'YXZ'),
        shimmer: smoothSheen,
      }
    })
  }, [atlas, curve, curveLength, emScale, mobile])

  const setGroupOpacity = (opacity: number) => {
    for (let i = 0; i < glyphMaterials.length; i++) {
      const entry = glyphMaterials[i]
      if (!entry) continue
      const tf = fixedGlyphTransforms[i]
      entry.body.uniforms.uOpacity.value = opacity
      entry.body.uniforms.uShimmer.value = tf ? tf.shimmer : 0
      entry.glow.opacity = opacity * 0.72
    }
  }

  const applyFinalTransform = () => {
    const root = rootGroupRef.current
    if (!root) return
    root.visible = true
    root.position.set(offsetX, 0, 0)
    root.rotation.set(0, 0, 0)
    root.scale.set(1, 1, 1)
    setGroupOpacity(1)
  }

  // Start hidden before assembly finishes; if already completed, stay permanently locked at final transform
  useEffect(() => {
    const root = rootGroupRef.current
    if (!root) return

    if (!revealed) {
      animationCompletedRef.current = false
      animTimeRef.current = 0
      root.visible = false
      root.position.set(offsetX + (mobile ? 0.85 : 1.15), 0, 0)
      setGroupOpacity(0)
      return
    }

    if (reducedMotion || animationCompletedRef.current) {
      animationCompletedRef.current = true
      applyFinalTransform()
    } else {
      root.visible = true
      root.position.set(offsetX + (mobile ? 0.85 : 1.15), 0, 0)
      setGroupOpacity(0)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [revealed, reducedMotion])

  // Reset only when the user explicitly clicks WATCH AGAIN (replayToken increments)
  const prevReplayRef = useRef(replayToken)
  useEffect(() => {
    if (prevReplayRef.current === replayToken) return
    prevReplayRef.current = replayToken
    animationCompletedRef.current = false
    animTimeRef.current = 0
    const root = rootGroupRef.current
    if (root) {
      root.visible = false
      root.position.set(offsetX + (mobile ? 0.85 : 1.15), 0, 0)
    }
    setGroupOpacity(0)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [replayToken])

  // Keep final state crisp if fonts finish loading or viewport resizes without replaying the entrance
  useEffect(() => {
    if (!revealed) {
      setGroupOpacity(0)
      return
    }
    if (animationCompletedRef.current || reducedMotion) {
      applyFinalTransform()
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [atlas, curve, glyphMaterials, fixedGlyphTransforms, offsetX])

  // One-time rigid RIGHT -> LEFT entrance of the complete brand name;
  // immediately sets the fixed final position and disables all further updates.
  useFrame((_, delta) => {
    if (!revealed || animationCompletedRef.current || reducedMotion) return
    const root = rootGroupRef.current
    if (!root) return

    const duration = 3.8
    const fadeDuration = 0.75
    const startShiftX = mobile ? 0.85 : 1.15

    animTimeRef.current = Math.min(duration, animTimeRef.current + Math.min(delta, 0.05))
    const t = animTimeRef.current / duration
    const eased = 1 - Math.pow(1 - t, 2.6)

    // Rigid horizontal glide from RIGHT -> LEFT (zero letter rotation, zero orbit, zero looping)
    root.position.set(offsetX + startShiftX * (1 - eased), 0, 0)

    const fadeT = THREE.MathUtils.clamp(animTimeRef.current / fadeDuration, 0, 1)
    const easedFade = 1 - Math.pow(1 - fadeT, 2)
    setGroupOpacity(easedFade)

    if (t >= 1) {
      animationCompletedRef.current = true
      applyFinalTransform()
    }
  })

  if (atlas.glyphs.length === 0) return null

  return (
    <group ref={rootGroupRef} name="brand-arc-typography" visible={false}>
      {atlas.glyphs.map((glyph, i) => {
        if (glyph.isSpace) return null
        const mats = glyphMaterials[i]
        const tf = fixedGlyphTransforms[i]
        if (!mats || !tf) return null

        const w = glyph.planeWidthEm * emScale
        const h = glyph.planeHeightEm * emScale

        return (
          <group
            key={`${glyph.char}-${i}`}
            position={tf.position}
            rotation={tf.rotation}
          >
            {/* Subtle soft champagne / warm-ivory halo */}
            <mesh
              geometry={planeGeo}
              material={mats.glow}
              scale={[w, h, 1]}
              position={[0, 0, -0.004]}
              renderOrder={4}
            />
            {/* Crisp editorial serif glyph in chocolate brown (#70434B) */}
            <mesh
              geometry={planeGeo}
              material={mats.body}
              scale={[w, h, 1]}
              renderOrder={5}
            />
          </group>
        )
      })}
    </group>
  )
}
