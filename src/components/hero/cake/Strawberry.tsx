import { useLayoutEffect, useMemo, useRef } from 'react'
import * as THREE from 'three'
import type { CakeAssets } from './assets'
import { strawberrySurfacePoint } from './geometry'

type Props = {
  assets: CakeAssets
  scale?: number
  seeds?: number
  droplets?: number
  leaves?: number
  small?: boolean
}

export function Strawberry({ assets, scale = 0.18, seeds = 48, droplets = 4, leaves = 6, small = false }: Props) {
  const seedMesh = useRef<THREE.InstancedMesh>(null)
  const dropMesh = useRef<THREE.InstancedMesh>(null)
  const leafCount = leaves

  useLayoutEffect(() => {
    const dummy = new THREE.Object3D()
    if (seedMesh.current) {
      for (let i = 0; i < seeds; i++) {
        const u = (i * 0.6180339887) % 1
        const v = 0.16 + ((i * 0.37) % 1) * 0.68
        const point = strawberrySurfacePoint(u, v, scale * 0.98)
        dummy.position.copy(point)
        dummy.lookAt(point.clone().multiplyScalar(2.4))
        dummy.scale.set(0.008, 0.013, 0.005)
        dummy.updateMatrix()
        seedMesh.current.setMatrixAt(i, dummy.matrix)
      }
      seedMesh.current.instanceMatrix.needsUpdate = true
    }
    if (dropMesh.current) {
      for (let i = 0; i < droplets; i++) {
        const point = strawberrySurfacePoint((i * 0.31 + 0.12) % 1, 0.34 + (i % 4) * 0.1, scale * 1.01)
        dummy.position.copy(point)
        dummy.rotation.set(0, 0, 0)
        dummy.scale.setScalar(0.55 + (i % 3) * 0.18)
        dummy.updateMatrix()
        dropMesh.current.setMatrixAt(i, dummy.matrix)
      }
      dropMesh.current.instanceMatrix.needsUpdate = true
    }
  }, [droplets, scale, seeds])

  const leafAngles = useMemo(() => Array.from({ length: leafCount }, (_, i) => (i / leafCount) * Math.PI * 2 + 0.18), [leafCount])

  return (
    <group scale={1}>
      <mesh geometry={small ? assets.berrySmallGeo : assets.berryGeo} material={assets.berryMat} scale={scale} castShadow receiveShadow />
      {seeds > 0 && <instancedMesh ref={seedMesh} args={[assets.seedGeo, assets.seedMat, seeds]} />}
      {droplets > 0 && <instancedMesh ref={dropMesh} args={[assets.dropGeo, assets.dropMat, droplets]} />}
      <group position={[0, scale * 0.98, 0]}>
        {leafAngles.map((angle, i) => (
          <mesh
            key={i}
            geometry={assets.leafGeo}
            material={assets.leafMat}
            rotation={[0.42, angle, 0.12]}
            position={[Math.cos(angle) * scale * 0.12, 0.004, Math.sin(angle) * scale * 0.12]}
            scale={scale * 1.55}
            castShadow
          />
        ))}
        <mesh position={[0, scale * 0.18, 0]} rotation={[0.18, 0.4, 0.05]} castShadow>
          <cylinderGeometry args={[scale * 0.035, scale * 0.045, scale * 0.28, 6]} />
          <meshStandardMaterial color="#3a6b32" roughness={0.62} />
        </mesh>
      </group>
    </group>
  )
}
