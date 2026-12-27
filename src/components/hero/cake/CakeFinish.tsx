import { useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { CakeAnim } from './anim'
import { LAYER } from './anim'
import type { CakeAssets } from './assets'
import type { CakeQuality } from './quality'
import { Strawberry } from './Strawberry'

type Props = {
  anim: MutableRefObject<CakeAnim>
  quality: CakeQuality
  assets: CakeAssets
}

export function CakeFinish({ anim, quality, assets }: Props) {
  const decor = useRef<THREE.Group>(null)
  const berries = useRef<THREE.Group>(null)
  const count = quality.mobile ? 6 : 8

  const rosettes = useMemo(() => Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2 + 0.18
    return {
      x: Math.cos(angle) * 0.64,
      z: Math.sin(angle) * 0.64,
      r: angle + 0.4,
      s: 1.42 + (i % 3) * 0.08,
    }
  }), [count])

  const topBerries = useMemo(() => Array.from({ length: quality.mobile ? 4 : 5 }, (_, i) => {
    const angle = (i / (quality.mobile ? 4 : 5)) * Math.PI * 2 + 0.55
    return {
      x: Math.cos(angle) * 0.4,
      z: Math.sin(angle) * 0.4,
      r: angle,
      s: 0.118 + (i % 3) * 0.01,
    }
  }), [quality.mobile])

  useFrame(() => {
    const s = anim.current
    if (decor.current) {
      decor.current.visible = s.creamDecor > 0.01
      decor.current.position.y = THREE.MathUtils.lerp(LAYER.decor + 0.7, LAYER.decor, s.creamDecor) + s.explode * 1.42
      decor.current.scale.setScalar(0.7 + s.creamDecor * 0.3)
    }
    if (berries.current) {
      berries.current.visible = s.topBerries > 0.01
      berries.current.position.y = THREE.MathUtils.lerp(LAYER.berries + 0.9, LAYER.berries, s.topBerries) + s.explode * 1.62
      berries.current.scale.setScalar(s.topBerries)
    }
  })

  return (
    <group>
      <group ref={decor}>
        {rosettes.map((rosette, i) => (
          <mesh
            key={i}
            geometry={assets.rosetteGeo}
            material={assets.rosetteMat}
            position={[rosette.x, 0, rosette.z]}
            rotation={[0, rosette.r, 0]}
            scale={rosette.s}
            castShadow
            receiveShadow
          />
        ))}
      </group>
      <group ref={berries}>
        {topBerries.map((berry, i) => (
          <group key={i} position={[berry.x, 0.02, berry.z]} rotation={[0.18, berry.r, 0.08]}>
            <Strawberry assets={assets} scale={berry.s} seeds={quality.mobile ? 26 : 40} droplets={i % 2} leaves={5} small />
          </group>
        ))}
      </group>
    </group>
  )
}
