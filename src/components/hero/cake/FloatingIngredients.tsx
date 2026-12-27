import { useEffect, useMemo, useRef, type MutableRefObject } from 'react'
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

function createPetalGeometry() {
  const shape = new THREE.Shape()
  shape.moveTo(0, -0.18)
  shape.bezierCurveTo(0.22, -0.14, 0.26, 0.14, 0, 0.24)
  shape.bezierCurveTo(-0.26, 0.14, -0.22, -0.14, 0, -0.18)
  const geo = new THREE.ShapeGeometry(shape, 10)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i)
    const y = pos.getY(i)
    pos.setZ(i, (x * x) * 0.9 - (y * y) * 0.35)
  }
  geo.computeVertexNormals()
  return geo
}

function Macaron({ shellMat, creamMat }: { shellMat: THREE.Material; creamMat: THREE.Material }) {
  return (
    <group>
      <mesh position={[0, 0.055, 0]} scale={[1, 0.52, 1]} material={shellMat}>
        <sphereGeometry args={[0.16, 20, 14]} />
      </mesh>
      <mesh position={[0, 0, 0]} material={creamMat}>
        <cylinderGeometry args={[0.145, 0.145, 0.055, 20]} />
      </mesh>
      <mesh position={[0, -0.055, 0]} scale={[1, 0.52, 1]} material={shellMat}>
        <sphereGeometry args={[0.16, 20, 14]} />
      </mesh>
    </group>
  )
}

export function FloatingIngredients({ anim, quality, assets }: Props) {
  const group = useRef<THREE.Group>(null)
  const items = useMemo(() => Array.from({ length: quality.mobile ? 6 : 9 }, (_, i) => ({
    kind: i % 3,
    radius: 1.5 + (i % 3) * 0.22,
    height: 0.28 + (i % 4) * 0.3,
    speed: 0.11 + (i % 5) * 0.025,
    phase: i * 0.72,
    scale: i % 3 === 0 ? 0.055 : i % 3 === 1 ? 0.65 + (i % 2) * 0.12 : 0.72 + (i % 2) * 0.16,
  })), [quality.mobile])

  const petalGeo = useMemo(() => createPetalGeometry(), [])
  const shellPink = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#F7B3C8', roughness: 0.45, metalness: 0, sheen: 0.35, sheenColor: new THREE.Color('#FFF7F2') }), [])
  const shellRose = useMemo(() => new THREE.MeshPhysicalMaterial({ color: '#F4D5DC', roughness: 0.42, metalness: 0, sheen: 0.35, sheenColor: new THREE.Color('#FFFFFF') }), [])
  const fillingCream = useMemo(() => new THREE.MeshStandardMaterial({ color: '#FFF7F2', roughness: 0.62, metalness: 0 }), [])
  const petalMat = useMemo(() => new THREE.MeshStandardMaterial({ color: '#FCE8ED', roughness: 0.68, metalness: 0, side: THREE.DoubleSide }), [])

  useEffect(() => () => {
    petalGeo.dispose()
    shellPink.dispose()
    shellRose.dispose()
    fillingCream.dispose()
    petalMat.dispose()
  }, [fillingCream, petalGeo, petalMat, shellPink, shellRose])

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
        item.height + Math.sin(t * 0.7 + item.phase) * 0.09,
        Math.sin(angle) * item.radius,
      )
      child.rotation.y = angle + (item.kind === 2 ? Math.sin(t * 0.9 + item.phase) * 0.4 : 0)
      child.rotation.x = item.kind === 2 ? Math.cos(t * 0.65 + item.phase) * 0.35 : Math.sin(t * 0.35 + item.phase) * 0.12
      child.rotation.z = Math.sin(t * 0.45 + item.phase) * 0.24
    })
  })

  if (quality.reducedMotion) return null

  return (
    <group ref={group}>
      {items.map((item, i) => (
        <group key={i} scale={item.scale}>
          {item.kind === 0 ? (
            <Strawberry assets={assets} scale={1} seeds={quality.mobile ? 16 : 24} droplets={0} leaves={4} small />
          ) : item.kind === 1 ? (
            <Macaron shellMat={i % 2 === 0 ? shellPink : shellRose} creamMat={fillingCream} />
          ) : (
            <mesh geometry={petalGeo} material={petalMat} />
          )}
        </group>
      ))}
    </group>
  )
}
