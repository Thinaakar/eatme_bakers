import { Canvas } from '@react-three/fiber'
import { Suspense, useCallback, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { CakeScene } from './CakeScene'
import type { CakeQuality } from './quality'

type Props = {
  quality: CakeQuality
  replayToken: number
  onChapter?: (label: string) => void
  onComplete?: () => void
  onReady: () => void
}

export default function CakeCanvas({ quality, replayToken, onChapter, onComplete, onReady }: Props) {
  const dragging = useRef(false)
  const dragOffset = useRef(0)
  const startX = useRef(0)
  const startOffset = useRef(0)
  const [brandRevealed, setBrandRevealed] = useState(false)

  useEffect(() => {
    setBrandRevealed(false)
  }, [replayToken])

  const handleComplete = useCallback(() => {
    setBrandRevealed(true)
    onComplete?.()
  }, [onComplete])

  return (
    <div
      className="hero-cinema-canvas"
      style={{ width: '100%', height: '100%', minHeight: 360 }}
      onPointerDown={(e) => {
        dragging.current = true
        startX.current = e.clientX
        startOffset.current = dragOffset.current
      }}
      onPointerMove={(e) => {
        if (!dragging.current) return
        dragOffset.current = startOffset.current + (e.clientX - startX.current) * 0.0085
      }}
      onPointerUp={() => { dragging.current = false }}
      onPointerLeave={() => { dragging.current = false }}
      onPointerCancel={() => { dragging.current = false }}
    >
      <Canvas
        style={{ width: '100%', height: '100%', display: 'block' }}
        dpr={quality.dpr}
        shadows={quality.shadows}
        frameloop="always"
        camera={{
          position: [0, quality.mobile ? 2.55 : 2.38, quality.mobile ? 9.6 : 7.65],
          fov: 32,
          near: 0.1,
          far: 40,
        }}
        gl={{ antialias: !quality.lowPower, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearColor('#F6DADF')
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 0.88
          gl.outputColorSpace = THREE.SRGBColorSpace
          gl.shadowMap.type = THREE.PCFSoftShadowMap
          onReady()
        }}
      >
        <Suspense fallback={null}>
          <CakeScene
            quality={quality}
            dragging={dragging}
            dragOffset={dragOffset}
            replayToken={replayToken}
            brandRevealed={brandRevealed}
            onChapter={onChapter}
            onComplete={handleComplete}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
