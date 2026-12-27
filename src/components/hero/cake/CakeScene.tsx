import { Environment, Lightformer } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CartoonCake } from './CartoonCake'
import type { CakeQuality } from './quality'

type Props = {
  quality: CakeQuality
  dragging: { current: boolean }
  dragOffset: { current: number }
  replayToken: number
  onChapter?: (label: string) => void
  onComplete?: () => void
}

function createSoftShadowTexture() {
  const size = 256
  const canvas = document.createElement('canvas')
  canvas.width = size
  canvas.height = size
  const ctx = canvas.getContext('2d')
  if (ctx) {
    const grad = ctx.createRadialGradient(size / 2, size / 2, size * 0.08, size / 2, size / 2, size * 0.48)
    grad.addColorStop(0, 'rgba(129, 78, 96, 0.34)')
    grad.addColorStop(0.45, 'rgba(129, 78, 96, 0.18)')
    grad.addColorStop(0.75, 'rgba(129, 78, 96, 0.05)')
    grad.addColorStop(1, 'rgba(129, 78, 96, 0)')
    ctx.fillStyle = grad
    ctx.fillRect(0, 0, size, size)
  }
  const tex = new THREE.CanvasTexture(canvas)
  tex.needsUpdate = true
  return tex
}

export function CakeScene({ quality, dragging, dragOffset, replayToken, onChapter, onComplete }: Props) {
  const { gl, scene, camera } = useThree()
  const bgColor = useMemo(() => new THREE.Color('#FCE8ED'), [])
  const shadowTexture = useMemo(() => createSoftShadowTexture(), [])

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = 0.92
    gl.outputColorSpace = THREE.SRGBColorSpace
    scene.background = bgColor
    scene.fog = null
    camera.position.set(quality.mobile ? 0 : 0.3, quality.mobile ? 2.4 : 2.25, quality.mobile ? 8.2 : 6.45)
    camera.lookAt(quality.mobile ? 0 : 0.18, quality.mobile ? 0.72 : 0.92, 0)
  }, [bgColor, camera, gl, quality.mobile, scene])

  const cakeX = quality.mobile ? 0 : 0.68
  const shadowScale = quality.mobile ? 3.5 : 4.25

  return (
    <>
      <ambientLight intensity={0.28} color="#FFF4EA" />
      <hemisphereLight args={['#FFFBF7', '#E3BFB0', 0.44]} />
      <directionalLight
        position={[4.6, 6.4, 4.2]}
        intensity={1.32}
        color="#FFF3E0"
        castShadow={quality.shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={18}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-3.5}
        shadow-bias={-0.0006}
        shadow-normalBias={0.03}
        shadow-radius={4}
      />
      <directionalLight position={[-4.2, 2.2, 2.8]} intensity={0.34} color="#F7CEDB" />
      <directionalLight position={[-2.0, 4.2, -4.4]} intensity={0.58} color="#FFFFFF" />

      <Environment resolution={quality.lowPower ? 64 : 128} environmentIntensity={0.38}>
        <Lightformer intensity={1.35} position={[3.5, 5, 3]} rotation={[0, -0.6, 0]} scale={[8, 6, 1]} color="#FFFFFF" />
        <Lightformer intensity={0.75} position={[-4.5, 2.5, 2]} scale={[6, 5, 1]} color="#F7D7E0" />
        <Lightformer intensity={0.85} position={[0, 4, -5]} scale={[10, 5, 1]} color="#FFE3EC" />
        <Lightformer intensity={0.45} position={[0, -2.5, 2]} scale={[8, 3, 1]} color="#F5E6D8" />
      </Environment>

      <CartoonCake
        quality={quality}
        dragging={dragging}
        dragOffset={dragOffset}
        replayToken={replayToken}
        onChapter={onChapter}
        onComplete={onComplete}
      />

      <mesh
        position={[cakeX, -0.225, 0]}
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
    </>
  )
}
