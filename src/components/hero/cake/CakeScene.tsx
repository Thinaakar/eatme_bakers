import { Environment, Lightformer } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { BrandArcText } from './BrandArcText'
import { CartoonCake } from './CartoonCake'
import type { CakeQuality } from './quality'

type Props = {
  quality: CakeQuality
  dragging: { current: boolean }
  dragOffset: { current: number }
  replayToken: number
  brandRevealed: boolean
  onChapter?: (label: string) => void
  onComplete?: () => void
}

// Soft blush background fading from #F6DADF to #FCEEF0
function createBlushBackdropTexture() {
  if (typeof document === 'undefined') return null
  const w = 64
  const h = 512
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 0, h)
    grad.addColorStop(0, '#FCEEF0')
    grad.addColorStop(0.58, '#F9E3E7')
    grad.addColorStop(1, '#F6DADF')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, w, h)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.needsUpdate = true
  return tex
}

function createSoftShadowTexture() {
  if (typeof document === 'undefined') return null
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48)
    grad.addColorStop(0, 'rgba(116, 68, 82, 0.36)')
    grad.addColorStop(0.42, 'rgba(116, 68, 82, 0.18)')
    grad.addColorStop(0.75, 'rgba(116, 68, 82, 0.05)')
    grad.addColorStop(1, 'rgba(116, 68, 82, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

export function CakeScene({ quality, dragging, dragOffset, replayToken, brandRevealed, onChapter, onComplete }: Props) {
  const { gl, scene, camera } = useThree()
  const bgTexture = useMemo(() => createBlushBackdropTexture(), [])
  const bgFallback = useMemo(() => new THREE.Color('#F6DADF'), [])
  const shadowTexture = useMemo(() => createSoftShadowTexture(), [])

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = 0.88
    gl.outputColorSpace = THREE.SRGBColorSpace
    scene.background = bgTexture ?? bgFallback
    scene.fog = null
    camera.position.set(0, quality.mobile ? 2.55 : 2.38, quality.mobile ? 9.6 : 7.65)
    camera.lookAt(0, quality.mobile ? 0.82 : 0.92, 0)
  }, [bgFallback, bgTexture, camera, gl, quality.mobile, scene])

  const cakeX = quality.mobile ? 0 : -0.22
  const cakeScale = quality.mobile ? 0.8 : 0.94
  const standBottomY = -0.58 * cakeScale
  const shadowScale = quality.mobile ? 2.9 : 3.55

  return (
    <>
      <ambientLight intensity={0.26} color="#FFF6EE" />
      <hemisphereLight args={['#FFFDF9', '#DFB8C0', 0.42]} />

      {/* Warm key light from upper left */}
      <directionalLight
        position={[-4.8, 6.6, 3.8]}
        intensity={1.38}
        color="#FFF0DC"
        castShadow={quality.shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={20}
        shadow-camera-left={-3.6}
        shadow-camera-right={3.6}
        shadow-camera-top={3.6}
        shadow-camera-bottom={-3.6}
        shadow-bias={-0.0005}
        shadow-normalBias={0.025}
        shadow-radius={4}
      />

      {/* Soft fill from the right */}
      <directionalLight position={[4.8, 2.8, 2.8]} intensity={0.42} color="#FBE8EC" />

      {/* Gentle rim light for crisp silhouette separation */}
      <directionalLight position={[1.4, 4.4, -5.0]} intensity={0.62} color="#FFFFFF" />

      {/* Subtle studio environment reflections */}
      <Environment resolution={quality.lowPower ? 64 : 128} environmentIntensity={0.34}>
        <Lightformer intensity={1.45} position={[-4.5, 5.5, 3]} rotation={[0, 0.6, 0]} scale={[8, 6, 1]} color="#FFF5E6" />
        <Lightformer intensity={0.7} position={[4.8, 2.6, 2.5]} scale={[6, 5, 1]} color="#FCE8ED" />
        <Lightformer intensity={0.95} position={[0, 4.2, -5.5]} scale={[10, 5, 1]} color="#FFFFFF" />
        <Lightformer intensity={0.38} position={[0, -2.5, 2]} scale={[8, 3, 1]} color="#F2E2DC" />
      </Environment>

      <CartoonCake
        quality={quality}
        dragging={dragging}
        dragOffset={dragOffset}
        replayToken={replayToken}
        positionX={cakeX}
        onChapter={onChapter}
        onComplete={onComplete}
      />

      <BrandArcText
        revealed={brandRevealed}
        reducedMotion={quality.reducedMotion}
        mobile={quality.mobile}
        replayToken={replayToken}
        offsetX={cakeX}
      />

      {/* Soft edge-free contact shadow beneath the ceramic pedestal foot */}
      {shadowTexture && (
        <mesh
          position={[cakeX, standBottomY - 0.005, 0]}
          rotation={[-Math.PI / 2, 0, 0]}
          scale={[shadowScale, shadowScale, 1]}
          renderOrder={-1}
        >
          <planeGeometry args={[1, 1]} />
          <meshBasicMaterial
            map={shadowTexture}
            transparent
            depthWrite={false}
            toneMapped={false}
          />
        </mesh>
      )}
    </>
  )
}
