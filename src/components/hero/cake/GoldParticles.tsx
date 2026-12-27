import { useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { CakeAnim } from './anim'
import type { CakeQuality } from './quality'

type Props = {
  anim: MutableRefObject<CakeAnim>
  quality: CakeQuality
}

export function GoldParticles({ anim, quality }: Props) {
  const points = useRef<THREE.Points>(null)
  const { positions, speeds } = useMemo(() => {
    const positions = new Float32Array(quality.particles * 3)
    const speeds = new Float32Array(quality.particles)
    for (let i = 0; i < quality.particles; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 5.4
      positions[i * 3 + 1] = Math.random() * 2.8 - 0.3
      positions[i * 3 + 2] = (Math.random() - 0.5) * 5.4
      speeds[i] = 0.05 + Math.random() * 0.1
    }
    return { positions, speeds }
  }, [quality.particles])

  useFrame((_, delta) => {
    if (!points.current) return
    const material = points.current.material as THREE.PointsMaterial
    material.opacity = 0.08 + anim.current.particles * 0.28
    const array = points.current.geometry.attributes.position.array as Float32Array
    for (let i = 0; i < quality.particles; i++) {
      array[i * 3 + 1] += speeds[i] * delta
      array[i * 3] += Math.sin(array[i * 3 + 1] + i) * delta * 0.03
      if (array[i * 3 + 1] > 2.8) array[i * 3 + 1] = -0.4
    }
    points.current.geometry.attributes.position.needsUpdate = true
  })

  return (
    <points ref={points}>
      <bufferGeometry>
        <bufferAttribute attach="attributes-position" args={[positions, 3]} />
      </bufferGeometry>
      <pointsMaterial color="#C4A477" size={quality.mobile ? 0.018 : 0.014} transparent opacity={0.22} depthWrite={false} sizeAttenuation />
    </points>
  )
}
