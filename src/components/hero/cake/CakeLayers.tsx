import { useMemo, useRef, type MutableRefObject } from 'react'
import { useFrame } from '@react-three/fiber'
import * as THREE from 'three'
import type { CakeAnim } from './anim'
import { LAYER } from './anim'
import type { CakeAssets } from './assets'
import type { CakeQuality } from './quality'

type Props = {
  anim: MutableRefObject<CakeAnim>
  quality: CakeQuality
  assets: CakeAssets
}

function appear(progress: number, fromY: number, toY: number, explodeY: number, explode: number) {
  const travel = Math.min(1, progress / 0.42)
  const assembled = THREE.MathUtils.lerp(fromY, toY, travel)
  return THREE.MathUtils.lerp(assembled, toY + explodeY, explode)
}

export function CakeLayers({ anim, quality, assets }: Props) {
  const sponge1 = useRef<THREE.Mesh>(null)
  const cream1 = useRef<THREE.Mesh>(null)
  const sponge2 = useRef<THREE.Mesh>(null)
  const berryCream = useRef<THREE.Group>(null)
  const sponge3 = useRef<THREE.Mesh>(null)
  const outer = useRef<THREE.Mesh>(null)
  const stand = useRef<THREE.Group>(null)
  const chocolate = useRef<THREE.Group>(null)

  const spongeMat = useMemo(() => assets.spongeMat.clone(), [assets.spongeMat])
  const spongeMat2 = useMemo(() => assets.spongeMat.clone(), [assets.spongeMat])
  const spongeMat3 = useMemo(() => assets.spongeMat.clone(), [assets.spongeMat])
  const creamMat = useMemo(() => assets.creamMat.clone(), [assets.creamMat])
  const outerMat = useMemo(() => assets.outerMat.clone(), [assets.outerMat])

  const flakes = useMemo(() => Array.from({ length: quality.flakes }, (_, i) => {
    const band = i % 5
    return {
      angle: (i / quality.flakes) * Math.PI * 2 + (i % 7) * 0.11,
      y: -0.4 + band * 0.17 + ((i * 13) % 7) * 0.01,
      tilt: ((i % 5) - 2) * 0.28,
      spin: (i % 6) * 0.4,
      scale: 1.28 + (i % 5) * 0.16,
      radius: 1.112 + (i % 4) * 0.01,
      variant: i % assets.curlGeos.length,
      top: i % 9 === 0,
    }
  }), [assets.curlGeos.length, quality.flakes])

  const slices = useMemo(() => Array.from({ length: quality.mobile ? 5 : 8 }, (_, i) => ({
    angle: (i / (quality.mobile ? 5 : 8)) * Math.PI * 2 + 0.2,
    r: 0.42 + (i % 3) * 0.08,
  })), [quality.mobile])

  const drips = useMemo(() => Array.from({ length: quality.mobile ? 7 : 11 }, (_, i) => ({
    angle: (i / (quality.mobile ? 7 : 11)) * Math.PI * 2 + 0.18,
    length: 0.16 + (i % 4) * 0.05,
    radius: 1.055,
  })), [quality.mobile])

  useFrame(() => {
    const s = anim.current
    const setLayer = (mesh: THREE.Mesh | null, progress: number, fromY: number, toY: number, explodeY: number) => {
      if (!mesh) return
      mesh.visible = progress > 0.01
      mesh.position.y = appear(progress, fromY, toY, explodeY, s.explode)
      mesh.scale.setScalar(0.86 + progress * 0.14)
      const material = mesh.material as THREE.MeshStandardMaterial | undefined
      if (!material) return
      material.transparent = progress < 0.98
      material.opacity = Math.min(1, progress * 1.05)
      material.depthWrite = progress > 0.85
    }
    setLayer(sponge1.current, s.sponge1, -1.35, LAYER.sponge1, -0.92)
    setLayer(cream1.current, s.cream1, 1.9, LAYER.cream1, -0.5)
    setLayer(sponge2.current, s.sponge2, -1.7, LAYER.sponge2, -0.1)
    if (berryCream.current) {
      berryCream.current.visible = s.berryCream > 0.01
      berryCream.current.position.y = appear(s.berryCream, 2.2, LAYER.berryCream, 0.32, s.explode)
      berryCream.current.scale.setScalar(0.86 + s.berryCream * 0.14)
    }
    setLayer(sponge3.current, s.sponge3, -2.0, LAYER.sponge3, 0.74)
    if (outer.current) {
      outer.current.visible = s.outerCream > 0.01
      outer.current.position.y = appear(s.outerCream, 2.4, 0.51, 1.18, s.explode)
      outer.current.scale.setScalar(0.92 + s.outerCream * 0.08)
      const material = outer.current.material as THREE.MeshPhysicalMaterial
      material.transparent = s.outerCream < 0.98
      material.opacity = s.outerCream
      material.depthWrite = s.outerCream > 0.85
    }
    if (stand.current) {
      stand.current.visible = s.stand > 0.01
      stand.current.position.y = appear(s.stand, -1.1, LAYER.stand, -1.22, s.explode)
      stand.current.scale.setScalar(0.88 + s.stand * 0.12)
    }
    if (chocolate.current) {
      chocolate.current.visible = s.chocolate > 0.01
      chocolate.current.position.y = THREE.MathUtils.lerp(LAYER.chocolate + 0.55, LAYER.chocolate, s.chocolate) + s.explode * 1.28
      chocolate.current.scale.set(1, 0.18 + s.chocolate * 0.82, 1)
    }
  })

  return (
    <group>
      <group ref={stand}>
        <mesh geometry={assets.plateGeo} material={assets.plateMat} receiveShadow castShadow />
        <mesh position={[0, 0.072, 0]} rotation={[Math.PI / 2, 0, 0]} material={assets.goldMat}>
          <torusGeometry args={[1.52, 0.008, 10, quality.segments]} />
        </mesh>
      </group>
      <mesh ref={sponge1} geometry={assets.spongeGeo} material={spongeMat} castShadow receiveShadow />
      <mesh ref={cream1} geometry={assets.creamGeo} material={creamMat} castShadow receiveShadow />
      <mesh ref={sponge2} geometry={assets.spongeGeo} material={spongeMat2} castShadow receiveShadow />
      <group ref={berryCream}>
        <mesh geometry={assets.berryFillGeo} material={assets.berryCreamMat} castShadow receiveShadow />
        {slices.map((slice, i) => (
          <mesh
            key={i}
            geometry={assets.sliceGeo}
            material={assets.berryMat}
            position={[Math.cos(slice.angle) * slice.r, 0.02, Math.sin(slice.angle) * slice.r]}
            rotation={[0.2, slice.angle, 0.4]}
            castShadow
          />
        ))}
      </group>
      <mesh ref={sponge3} geometry={assets.spongeGeo} material={spongeMat3} castShadow receiveShadow />
      <mesh ref={outer} geometry={assets.outerGeo} material={outerMat} castShadow receiveShadow />
      <group ref={chocolate}>
        <mesh geometry={assets.ganacheCapGeo} material={assets.chocolateMat} position={[0, 0.5, 0]} castShadow receiveShadow />
        {drips.map((drip, i) => (
          <mesh
            key={`drip-${i}`}
            geometry={assets.ganacheDripGeo}
            material={assets.chocolateMat}
            position={[Math.cos(drip.angle) * drip.radius, 0.42 - drip.length * 0.35, Math.sin(drip.angle) * drip.radius]}
            scale={[1, drip.length * 4.2, 1]}
            castShadow
          />
        ))}
        {flakes.map((flake, i) => (
          <mesh
            key={i}
            geometry={assets.curlGeos[flake.variant]}
            material={assets.chocolateMat}
            position={flake.top
              ? [Math.cos(flake.angle) * 0.72, 0.54, Math.sin(flake.angle) * 0.72]
              : [Math.cos(flake.angle) * flake.radius, flake.y, Math.sin(flake.angle) * flake.radius]}
            rotation={flake.top ? [-1.15, flake.angle, flake.tilt] : [0.55, flake.angle + 0.4, 0.35 + flake.tilt]}
            scale={flake.scale}
            castShadow
          />
        ))}
      </group>
    </group>
  )
}
