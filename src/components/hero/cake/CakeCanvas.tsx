import { Canvas } from '@react-three/fiber'
import { Suspense, useEffect, useRef, useState } from 'react'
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
  const wrapRef = useRef<HTMLDivElement>(null)
  const dragging = useRef(false)
  const dragOffset = useRef(0)
  const startX = useRef(0)
  const startOffset = useRef(0)
  const [active, setActive] = useState(true)

  useEffect(() => {
    const el = wrapRef.current
    if (!el) return
    const io = new IntersectionObserver(
      ([entry]) => setActive(Boolean(entry?.isIntersecting) && document.visibilityState === 'visible'),
      { threshold: 0.05 },
    )
    io.observe(el)
    const onVis = () => setActive(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    return () => {
      io.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return (
    <div
      ref={wrapRef}
      className="hero-cinema-canvas"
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
        dpr={quality.dpr}
        shadows={quality.shadows}
        frameloop={active ? 'always' : 'never'}
        gl={{ antialias: !quality.lowPower, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearColor('#FCE8ED')
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 1.05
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
