import { Canvas } from '@react-three/fiber'
import { Suspense, useEffect, useRef, useState } from 'react'
import * as THREE from 'three'
import { CakeScene, type CakeInteraction } from './CakeScene'
import type { CakeQuality } from './quality'

type Props = {
  quality: CakeQuality
  progress: { current: number }
  interaction: { current: CakeInteraction }
  onFinale: () => void
  onReady: () => void
}

export default function CakeCanvas({ quality, progress, interaction, onFinale, onReady }: Props) {
  const wrap = useRef<HTMLDivElement>(null)
  const [active, setActive] = useState(true)
  const lastX = useRef(0)

  useEffect(() => {
    const node = wrap.current
    if (!node) return
    const observer = new IntersectionObserver(([entry]) => {
      setActive(Boolean(entry?.isIntersecting) && document.visibilityState === 'visible')
    }, { threshold: 0.08 })
    observer.observe(node)
    const onVis = () => setActive(document.visibilityState === 'visible')
    document.addEventListener('visibilitychange', onVis)
    return () => {
      observer.disconnect()
      document.removeEventListener('visibilitychange', onVis)
    }
  }, [])

  return (
    <div
      ref={wrap}
      className="hero-cinema-canvas"
      onPointerDown={(event) => {
        interaction.current.dragging = true
        lastX.current = event.clientX
        event.currentTarget.setPointerCapture(event.pointerId)
      }}
      onPointerMove={(event) => {
        if (!interaction.current.dragging) return
        interaction.current.drag += (event.clientX - lastX.current) * 0.008
        lastX.current = event.clientX
      }}
      onPointerUp={(event) => {
        interaction.current.dragging = false
        event.currentTarget.releasePointerCapture(event.pointerId)
      }}
      onPointerCancel={() => {
        interaction.current.dragging = false
      }}
      onPointerEnter={() => {
        interaction.current.hover = 1
      }}
      onPointerLeave={() => {
        interaction.current.hover = 0
        interaction.current.dragging = false
      }}
    >
      <Canvas
        dpr={quality.dpr}
        shadows={quality.shadows}
        frameloop={active ? 'always' : 'never'}
        camera={{ position: [0.18, 1.28, 6.7], fov: 30, near: 0.1, far: 40 }}
        gl={{ antialias: !quality.lowPower, alpha: false, powerPreference: 'high-performance' }}
        onCreated={({ gl }) => {
          gl.setClearColor('#F8F3EA')
          gl.toneMapping = THREE.ACESFilmicToneMapping
          gl.toneMappingExposure = 0.9
          gl.outputColorSpace = THREE.SRGBColorSpace
          gl.shadowMap.type = THREE.PCFSoftShadowMap
          onReady()
        }}
      >
        <Suspense fallback={null}>
          <CakeScene quality={quality} progress={progress} interaction={interaction} onFinale={onFinale} />
        </Suspense>
      </Canvas>
    </div>
  )
}
