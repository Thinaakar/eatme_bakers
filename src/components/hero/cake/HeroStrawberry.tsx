import { useRef, type MutableRefObject } from 'react'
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

export function HeroStrawberry({ anim, quality, assets }: Props) {
  const group = useRef<THREE.Group>(null)
  const ring = useRef<THREE.Mesh>(null)
  const burst = useRef<THREE.Mesh>(null)

  useFrame((_, delta) => {
    const state = anim.current
    if (!group.current) return
    const assembled = 1 - state.explode
    const y = THREE.MathUtils.lerp(LAYER.strawberryHeart, LAYER.strawberryTop, assembled * Math.max(state.outerCream, state.sponge3))
    const reveal = state.strawberry
    group.current.visible = reveal > 0.01
    group.current.position.y = y + (1 - reveal) * 0.22
    group.current.scale.setScalar((0.28 + reveal * 0.72) * (1 + state.hover * 0.04))
    group.current.rotation.y += delta * (0.18 + state.spin * 0.16)
    if (ring.current) {
      ring.current.visible = state.ring > 0.02
      const material = ring.current.material as THREE.MeshBasicMaterial
      material.opacity = state.ring * 0.55
      ring.current.rotation.z += delta * 0.28
    }
    if (burst.current) {
      burst.current.visible = state.burst > 0.02
      const material = burst.current.material as THREE.MeshBasicMaterial
      material.opacity = state.burst * 0.22
      burst.current.scale.setScalar(0.7 + (1 - state.burst) * 1.4)
    }
  })

  return (
    <group ref={group}>
      <Strawberry
        assets={assets}
        scale={0.2}
        seeds={quality.seeds}
        droplets={quality.droplets}
        leaves={7}
      />
      <mesh ref={ring} rotation={[Math.PI / 2.2, 0, 0]}>
        <torusGeometry args={[0.38, 0.006, 12, 80]} />
        <meshBasicMaterial color="#C4A477" transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh ref={burst}>
        <sphereGeometry args={[0.32, 20, 20]} />
        <meshBasicMaterial color="#f3e2c0" transparent opacity={0} depthWrite={false} />
      </mesh>
    </group>
  )
}
