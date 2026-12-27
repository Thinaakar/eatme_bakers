import { useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { CakeAnim } from './anim'
import type { CakeAssets } from './assets'
import type { CakeQuality } from './quality'
import { Strawberry } from './Strawberry'

type Props = {
  anim: MutableRefObject<CakeAnim>
  quality: CakeQuality
  assets: CakeAssets
}

export function FloatingIngredients({ anim, quality, assets }: Props) {
  const group = useRef<THREE.Group>(null)
  const items = useMemo(() => Array.from({ length: quality.mobile ? 4 : 7 }, (_, i) => ({
    kind: i % 3,
    radius: 1.55 + (i % 3) * 0.18,
    height: 0.35 + (i % 4) * 0.28,
    speed: 0.12 + (i % 5) * 0.03,
    phase: i * 0.9,
    scale: i % 3 === 0 ? 0.055 : 0.42 + (i % 3) * 0.05,
  })), [quality.mobile])

  useFrame(({ clock }) => {
    if (!group.current) return
    const t = clock.elapsedTime
    const visible = anim.current.particles > 0.05 && !quality.reducedMotion
    group.current.visible = visible
    group.current.children.forEach((child, i) => {
      const item = items[i]
      if (!item) return
      const angle = item.phase + t * item.speed
      child.position.set(
        Math.cos(angle) * item.radius,
        item.height + Math.sin(t * 0.7 + item.phase) * 0.08,
        Math.sin(angle) * item.radius,
      )
      child.rotation.y = angle
      child.rotation.z = Math.sin(t * 0.4 + item.phase) * 0.2
    })
  })

  if (quality.reducedMotion) return null

  return (
    <group ref={group}>
      {items.map((item, i) => (
        <group key={i} scale={item.scale}>
          {item.kind === 0 ? (
            <Strawberry assets={assets} scale={1} seeds={quality.mobile ? 16 : 24} droplets={0} leaves={4} small />
          ) : (
            <mesh geometry={assets.curlGeos[i % assets.curlGeos.length]} material={assets.chocolateMat} />
          )}
        </group>
      ))}
    </group>
  )
}
