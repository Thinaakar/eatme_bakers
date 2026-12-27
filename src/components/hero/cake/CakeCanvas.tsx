import { Canvas } from '@react-three/fiber'
import { Suspense, useRef } from 'react'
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
          position: [quality.mobile ? 0 : 0.3, quality.mobile ? 2.4 : 2.25, quality.mobile ? 8.2 : 6.45],
          fov: 32,
          near: 0.1,
          far: 40,
        }}
        gl={{ antialias: !quality.lowPower, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearColor('#FCE8ED')
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 0.92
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
            onChapter={onChapter}
            onComplete={onComplete}
          />
        </Suspense>
      </Canvas>
    </div>
  )
}
