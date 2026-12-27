import { useEffect, useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import gsap from 'gsap'
import * as THREE from 'three'
import type { CakeQuality } from './quality'

type Props = {
  quality: CakeQuality
  dragging: { current: boolean }
  dragOffset: { current: number }
  replayToken: number
  onChapter?: (label: string) => void
  onComplete?: () => void
}

const LAYER_H = 0.34
const LAYER_R = 1.06
const CREAM_H = 0.13
const TOP_WITH_CREAM = LAYER_H * 3 + CREAM_H * 2 // 1.28

function createPlateGeometry(radialSegs: number) {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, -0.22),
    new THREE.Vector2(0.72, -0.22),
    new THREE.Vector2(0.78, -0.20),
    new THREE.Vector2(0.82, -0.14),
    new THREE.Vector2(1.12, -0.10),
    new THREE.Vector2(1.48, -0.02),
    new THREE.Vector2(1.62, 0.06),
    new THREE.Vector2(1.60, 0.115),
    new THREE.Vector2(1.50, 0.115),
    new THREE.Vector2(1.36, 0.03),
    new THREE.Vector2(1.06, 0.0),
    new THREE.Vector2(0, 0.0),
  ]
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  geo.computeVertexNormals()
  return geo
}

function createPlumpLayerGeometry(radius: number, height: number, radialSegs: number) {
  const r = radius
  const h = height
  const b = 0.085
  const pts: THREE.Vector2[] = [new THREE.Vector2(0, 0), new THREE.Vector2(r - b, 0)]
  // Bottom rounded corner
  for (let i = 1; i <= 6; i++) {
    const a = -Math.PI / 2 + (Math.PI / 2) * (i / 6)
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, b + Math.sin(a) * b))
  }
  // Slightly plump middle curve
  pts.push(new THREE.Vector2(r + 0.022, h * 0.5))
  // Top rounded corner
  for (let i = 0; i <= 6; i++) {
    const a = (Math.PI / 2) * (i / 6)
    pts.push(new THREE.Vector2(r - b + Math.cos(a) * b, h - b + Math.sin(a) * b))
  }
  pts.push(new THREE.Vector2(0, h))
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  geo.computeVertexNormals()
  return geo
}

function createMalliRoseGeometry(outerR: number, height: number, turns: number, tubularSegs: number) {
  const points: THREE.Vector3[] = []
  const steps = 60
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    const angle = t * turns * Math.PI * 2
    // Start wide at base, spiral smoothly inward and up to a plump petal peak
    const radius = outerR * (1 - t * 0.88)
    const wave = Math.sin(angle * 3) * 0.012 * (1 - t)
    const y = Math.pow(t, 0.92) * height
    points.push(new THREE.Vector3(Math.cos(angle) * (radius + wave), y, Math.sin(angle) * (radius + wave)))
  }
  const curve = new THREE.CatmullRomCurve3(points)
  const geo = new THREE.TubeGeometry(curve, tubularSegs, outerR * 0.255, 10, false)
  geo.computeVertexNormals()
  return geo
}

function createStrawberryGeometry(radialSegs: number) {
  const pts: THREE.Vector2[] = []
  const steps = 20
  for (let i = 0; i <= steps; i++) {
    const t = i / steps
    // Cute rounded tip at bottom (y=0), plump wide shoulders near top (y=0.62)
    let r = 0
    if (t === 0) r = 0
    else if (t === 1) r = 0
    else {
      r = 0.305 * Math.pow(Math.sin(t * Math.PI), 0.72) * (0.62 + 0.56 * t)
    }
    pts.push(new THREE.Vector2(r, t * 0.62))
  }
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  geo.computeVertexNormals()
  return geo
}

function createLeafGeometry() {
  const shape = new THREE.Shape()
  shape.moveTo(0, 0)
  shape.bezierCurveTo(0.09, 0.04, 0.11, 0.18, 0, 0.28)
  shape.bezierCurveTo(-0.11, 0.18, -0.09, 0.04, 0, 0)
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 })
  geo.translate(0, 0, -0.008)
  geo.computeVertexNormals()
  return geo
}

function createStemGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.018, 0.09, 0.008),
    new THREE.Vector3(0.065, 0.17, 0.025),
    new THREE.Vector3(0.11, 0.22, 0.03),
  ])
  const geo = new THREE.TubeGeometry(curve, 14, 0.022, 8, false)
  geo.computeVertexNormals()
  return geo
}

function createTopFrostingCapGeometry(radius: number, radialSegs: number) {
  const pts: THREE.Vector2[] = [
    new THREE.Vector2(0, 0),
    new THREE.Vector2(radius - 0.04, 0),
    new THREE.Vector2(radius + 0.015, 0.012),
    new THREE.Vector2(radius + 0.028, 0.055),
    new THREE.Vector2(radius - 0.02, 0.095),
    new THREE.Vector2(radius - 0.12, 0.108),
    new THREE.Vector2(0, 0.105),
  ]
  const geo = new THREE.LatheGeometry(pts, radialSegs)
  geo.computeVertexNormals()
  return geo
}

export function CartoonCake({ quality, dragging, dragOffset, replayToken, onChapter, onComplete }: Props) {
  const rootRef = useRef<THREE.Group>(null)
  const plateRef = useRef<THREE.Group>(null)
  const layer1Ref = useRef<THREE.Group>(null)
  const layer2Ref = useRef<THREE.Group>(null)
  const layer3Ref = useRef<THREE.Group>(null)
  const cream1Ref = useRef<THREE.Group>(null)
  const cream2Ref = useRef<THREE.Group>(null)
  const topCapRef = useRef<THREE.Group>(null)
  const roseRefs = useRef<(THREE.Group | null)[]>([])
  const centerRoseRef = useRef<THREE.Group>(null)
  const strawberryRef = useRef<THREE.Group>(null)
  const seedsRef = useRef<THREE.InstancedMesh>(null)
  const floatActive = useRef(quality.reducedMotion)
  const spinAngle = useRef(0.32)

  const radial = quality.mobile ? 36 : 56
  const tubeSegs = quality.mobile ? 48 : 80

  const geometries = useMemo(() => ({
    plate: createPlateGeometry(radial),
    rimTorus: new THREE.TorusGeometry(1.55, 0.022, 12, radial),
    layer: createPlumpLayerGeometry(LAYER_R, LAYER_H, radial),
    creamDisc: createPlumpLayerGeometry(LAYER_R + 0.015, CREAM_H, radial),
    creamPuff: new THREE.SphereGeometry(0.165, 16, 12),
    topCap: createTopFrostingCapGeometry(LAYER_R + 0.02, radial),
    topBead: new THREE.SphereGeometry(0.11, 14, 10),
    rose: createMalliRoseGeometry(0.245, 0.25, 2.7, tubeSegs),
    centerRose: createMalliRoseGeometry(0.33, 0.24, 3.0, tubeSegs),
    strawberry: createStrawberryGeometry(radial),
    seed: new THREE.SphereGeometry(0.02, 8, 6),
    leaf: createLeafGeometry(),
    stem: createStemGeometry(),
    pearl: new THREE.SphereGeometry(0.036, 10, 8),
  }), [radial, tubeSegs])

  const materials = useMemo(() => ({
    plate: new THREE.MeshPhysicalMaterial({ color: '#FFFDFB', roughness: 0.14, metalness: 0, clearcoat: 0.9, clearcoatRoughness: 0.1 }),
    plateRim: new THREE.MeshPhysicalMaterial({ color: '#F4D5DC', roughness: 0.25, metalness: 0, clearcoat: 0.6 }),
    sponge: new THREE.MeshPhysicalMaterial({ color: '#FFF7EE', roughness: 0.48, metalness: 0, sheen: 0.5, sheenColor: new THREE.Color('#FFFFFF'), clearcoat: 0.08, clearcoatRoughness: 0.45 }),
    pinkCream: new THREE.MeshPhysicalMaterial({ color: '#F7B3C8', roughness: 0.22, metalness: 0, clearcoat: 0.58, clearcoatRoughness: 0.18, sheen: 0.35, sheenColor: new THREE.Color('#FCE8ED') }),
    roseLight: new THREE.MeshPhysicalMaterial({ color: '#FAC9D8', roughness: 0.24, metalness: 0, clearcoat: 0.52, clearcoatRoughness: 0.2, sheen: 0.4, sheenColor: new THREE.Color('#FFFFFF') }),
    roseDeep: new THREE.MeshPhysicalMaterial({ color: '#F09BB6', roughness: 0.22, metalness: 0, clearcoat: 0.6, clearcoatRoughness: 0.16, sheen: 0.35, sheenColor: new THREE.Color('#FCE8ED') }),
    strawberry: new THREE.MeshPhysicalMaterial({ color: '#EE2D48', roughness: 0.12, metalness: 0, clearcoat: 1.0, clearcoatRoughness: 0.07 }),
    seed: new THREE.MeshStandardMaterial({ color: '#FFE8A8', roughness: 0.4 }),
    leaf: new THREE.MeshPhysicalMaterial({ color: '#56B357', roughness: 0.26, metalness: 0, clearcoat: 0.45 }),
    stem: new THREE.MeshPhysicalMaterial({ color: '#459B48', roughness: 0.32, metalness: 0, clearcoat: 0.35 }),
    pearl: new THREE.MeshPhysicalMaterial({ color: '#FFF7F2', roughness: 0.12, metalness: 0.08, clearcoat: 0.95 }),
  }), [])

  useEffect(() => () => {
    Object.values(geometries).forEach(g => g.dispose())
    Object.values(materials).forEach(m => m.dispose())
  }, [geometries, materials])

  const puffPositions = useMemo(() => {
    const count = 18
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2
      return [Math.cos(a) * (LAYER_R - 0.015), CREAM_H * 0.5, Math.sin(a) * (LAYER_R - 0.015)] as [number, number, number]
    })
  }, [])

  const beadPositions = useMemo(() => {
    const count = 22
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2
      return [Math.cos(a) * (LAYER_R + 0.01), 0.05, Math.sin(a) * (LAYER_R + 0.01)] as [number, number, number]
    })
  }, [])

  const roseRing = useMemo(() => {
    const count = 8
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2
      return { x: Math.cos(a) * 0.67, z: Math.sin(a) * 0.67, rotY: -a + 0.5, deep: i % 2 === 1 }
    })
  }, [])

  const pearlPositions = useMemo(() => {
    const count = 12
    return Array.from({ length: count }, (_, i) => {
      const a = (i / count) * Math.PI * 2 + 0.25
      const r = i % 2 === 0 ? 0.92 : 0.44
      return [Math.cos(a) * r, TOP_WITH_CREAM + 0.115, Math.sin(a) * r] as [number, number, number]
    })
  }, [])

  // Populate golden-angle strawberry seeds on InstancedMesh
  useEffect(() => {
    const mesh = seedsRef.current
    if (!mesh) return
    const dummy = new THREE.Object3D()
    const total = quality.mobile ? 32 : 48
    const golden = Math.PI * (3 - Math.sqrt(5))
    for (let i = 0; i < total; i++) {
      const t = 0.16 + (i / total) * 0.68
      const r = 0.305 * Math.pow(Math.sin(t * Math.PI), 0.72) * (0.62 + 0.56 * t) + 0.008
      const theta = i * golden
      const y = t * 0.62
      dummy.position.set(Math.cos(theta) * r, y, Math.sin(theta) * r)
      dummy.lookAt(Math.cos(theta) * (r + 1), y, Math.sin(theta) * (r + 1))
      dummy.scale.set(0.75, 1.35, 0.7)
      dummy.updateMatrix()
      mesh.setMatrixAt(i, dummy.matrix)
    }
    mesh.instanceMatrix.needsUpdate = true
  }, [quality.mobile])

  // GSAP Cute Bounce Assembly Sequence
  useEffect(() => {
    const plate = plateRef.current
    const l1 = layer1Ref.current
    const l2 = layer2Ref.current
    const l3 = layer3Ref.current
    const c1 = cream1Ref.current
    const c2 = cream2Ref.current
    const cap = topCapRef.current
    const cRose = centerRoseRef.current
    const berry = strawberryRef.current
    const roses = roseRefs.current.filter(Boolean) as THREE.Group[]
    if (!plate || !l1 || !l2 || !l3 || !c1 || !c2 || !cap || !cRose || !berry) return

    if (quality.reducedMotion) {
      plate.scale.set(1, 1, 1)
      l1.position.y = 0
      l1.scale.set(1, 1, 1)
      l2.position.y = LAYER_H + CREAM_H
      l2.scale.set(1, 1, 1)
      l3.position.y = (LAYER_H + CREAM_H) * 2
      l3.scale.set(1, 1, 1)
      c1.scale.set(1, 1, 1)
      c2.scale.set(1, 1, 1)
      cap.scale.set(1, 1, 1)
      roses.forEach(r => r.scale.set(1, 1, 1))
      cRose.scale.set(1, 1, 1)
      berry.position.y = TOP_WITH_CREAM + 0.28
      berry.scale.set(1, 1, 1)
      floatActive.current = false
      onChapter?.('THE SIGNATURE')
      onComplete?.()
      return
    }

    // Initial hidden/elevated state
    floatActive.current = false
    plate.scale.set(0.001, 0.001, 0.001)
    l1.position.y = 2.8
    l1.scale.set(0.95, 1.08, 0.95)
    l1.visible = false

    l2.position.y = 3.2
    l2.scale.set(0.95, 1.08, 0.95)
    l2.visible = false

    l3.position.y = 3.6
    l3.scale.set(0.95, 1.08, 0.95)
    l3.visible = false

    c1.scale.set(0.001, 0.001, 0.001)
    c2.scale.set(0.001, 0.001, 0.001)
    cap.scale.set(0.001, 0.001, 0.001)
    roses.forEach(r => r.scale.set(0.001, 0.001, 0.001))
    cRose.scale.set(0.001, 0.001, 0.001)

    berry.position.y = 3.9
    berry.scale.set(0.92, 1.12, 0.92)
    berry.visible = false

    const tl = gsap.timeline({
      onComplete: () => {
        floatActive.current = true
        onChapter?.('THE SIGNATURE')
        onComplete?.()
      },
    })

    // 1. Plate pops in
    tl.call(() => onChapter?.('THE PLATE'))
      .to(plate.scale, { x: 1, y: 1, z: 1, duration: 0.48, ease: 'back.out(1.7)' })

    // 2. Layer 1 drops with cute squash-and-stretch bounce
      .call(() => { l1.visible = true; onChapter?.('LAYER ONE') })
      .to(l1.position, { y: 0, duration: 0.5, ease: 'bounce.out' })
      .to(l1.scale, { x: 1.09, y: 0.84, z: 1.09, duration: 0.1, ease: 'power2.out' }, '<0.20')
      .to(l1.scale, { x: 0.97, y: 1.05, z: 0.97, duration: 0.12, ease: 'power1.inOut' })
      .to(l1.scale, { x: 1, y: 1, z: 1, duration: 0.18, ease: 'elastic.out(1, 0.5)' })

    // 3. Layer 2 drops separately
      .call(() => { l2.visible = true; onChapter?.('LAYER TWO') }, [], '-=0.14')
      .to(l2.position, { y: LAYER_H, duration: 0.5, ease: 'bounce.out' })
      .to(l2.scale, { x: 1.09, y: 0.85, z: 1.09, duration: 0.1, ease: 'power2.out' }, '<0.20')
      .to(l2.scale, { x: 0.98, y: 1.04, z: 0.98, duration: 0.12, ease: 'power1.inOut' })
      .to(l2.scale, { x: 1, y: 1, z: 1, duration: 0.18, ease: 'elastic.out(1, 0.5)' })

    // 4. Layer 3 drops separately
      .call(() => { l3.visible = true; onChapter?.('LAYER THREE') }, [], '-=0.14')
      .to(l3.position, { y: LAYER_H * 2, duration: 0.5, ease: 'bounce.out' })
      .to(l3.scale, { x: 1.09, y: 0.85, z: 1.09, duration: 0.1, ease: 'power2.out' }, '<0.20')
      .to(l3.scale, { x: 0.98, y: 1.04, z: 0.98, duration: 0.12, ease: 'power1.inOut' })
      .to(l3.scale, { x: 1, y: 1, z: 1, duration: 0.18, ease: 'elastic.out(1, 0.5)' })

    // 5. Pink cream puffs in between the 3 assembled layers + Malli Roses bloom on top
      .call(() => onChapter?.('PINK CREAM'))
      .to(l2.position, { y: LAYER_H + CREAM_H, duration: 0.36, ease: 'back.out(1.8)' }, 'cream')
      .to(l3.position, { y: (LAYER_H + CREAM_H) * 2, duration: 0.38, ease: 'back.out(1.8)' }, 'cream')
      .to(c1.scale, { x: 1, y: 1, z: 1, duration: 0.42, ease: 'back.out(2.0)' }, 'cream')
      .to(c2.scale, { x: 1, y: 1, z: 1, duration: 0.42, ease: 'back.out(2.0)' }, 'cream+=0.06')
      .to(cap.scale, { x: 1, y: 1, z: 1, duration: 0.38, ease: 'back.out(1.9)' }, 'cream+=0.14')
      .to(
        roses.map(r => r.scale),
        { x: 1, y: 1, z: 1, duration: 0.34, stagger: 0.055, ease: 'back.out(2.4)' },
        'cream+=0.22',
      )
      .to(cRose.scale, { x: 1, y: 1, z: 1, duration: 0.38, ease: 'back.out(2.2)' }, 'cream+=0.42')

    // 6. Cute bright red strawberry drops last and lands on top!
      .call(() => { berry.visible = true; onChapter?.('THE STRAWBERRY') }, [], '+=0.05')
      .to(berry.position, { y: TOP_WITH_CREAM + 0.28, duration: 0.56, ease: 'bounce.out' })
      .to(berry.scale, { x: 1.14, y: 0.82, z: 1.14, duration: 0.1, ease: 'power2.out' }, '<0.24')
      .to(cRose.scale, { x: 1.1, y: 0.86, z: 1.1, duration: 0.1, ease: 'power2.out' }, '<')
      .to(berry.scale, { x: 0.96, y: 1.06, z: 0.96, duration: 0.12, ease: 'power1.inOut' })
      .to(cRose.scale, { x: 1, y: 1, z: 1, duration: 0.26, ease: 'elastic.out(1, 0.5)' }, '<')
      .to(berry.scale, { x: 1, y: 1, z: 1, duration: 0.22, ease: 'elastic.out(1, 0.45)' })

    return () => {
      tl.kill()
    }
  }, [onChapter, onComplete, quality.reducedMotion, replayToken])

  // Gentle rotation & floating animation after assembly (drag overrides smoothly)
  useFrame(({ clock }, delta) => {
    const root = rootRef.current
    if (!root) return
    const t = clock.elapsedTime
    if (floatActive.current && !quality.reducedMotion) {
      root.position.y = Math.sin(t * 1.45) * 0.085 + 0.04
      if (!dragging.current) {
        spinAngle.current += delta * 0.28
      }
    } else {
      root.position.y = 0
    }
    const targetRot = spinAngle.current + dragOffset.current
    root.rotation.y = THREE.MathUtils.lerp(root.rotation.y, targetRot, dragging.current ? 0.22 : 0.08)
  })

  return (
    <group ref={rootRef} position={[quality.mobile ? 0 : 0.52, 0, 0]} scale={quality.mobile ? 0.78 : 0.95}>
      {/* White Ceramic Plate */}
      <group ref={plateRef}>
        <mesh geometry={geometries.plate} material={materials.plate} castShadow receiveShadow />
        <mesh geometry={geometries.rimTorus} material={materials.plateRim} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.085, 0]} />
      </group>

      {/* Sponge Layer 1 (Bottom) */}
      <group ref={layer1Ref}>
        <mesh geometry={geometries.layer} material={materials.sponge} castShadow receiveShadow />
      </group>

      {/* Pink Cream Between Layers 1 & 2 */}
      <group ref={cream1Ref} position={[0, LAYER_H, 0]}>
        <mesh geometry={geometries.creamDisc} material={materials.pinkCream} castShadow receiveShadow />
        {puffPositions.map((pos, i) => (
          <mesh key={i} position={pos} scale={[1, 0.52, 1]} geometry={geometries.creamPuff} material={materials.pinkCream} castShadow />
        ))}
      </group>

      {/* Sponge Layer 2 (Middle) */}
      <group ref={layer2Ref} position={[0, LAYER_H, 0]}>
        <mesh geometry={geometries.layer} material={materials.sponge} castShadow receiveShadow />
      </group>

      {/* Pink Cream Between Layers 2 & 3 */}
      <group ref={cream2Ref} position={[0, LAYER_H * 2, 0]}>
        <mesh geometry={geometries.creamDisc} material={materials.pinkCream} castShadow receiveShadow />
        {puffPositions.map((pos, i) => (
          <mesh key={i} position={pos} scale={[1, 0.52, 1]} geometry={geometries.creamPuff} material={materials.pinkCream} castShadow />
        ))}
      </group>

      {/* Sponge Layer 3 (Top) */}
      <group ref={layer3Ref} position={[0, LAYER_H * 2, 0]}>
        <mesh geometry={geometries.layer} material={materials.sponge} castShadow receiveShadow />
      </group>

      {/* Top Pink Frosting Cap + Scalloped Rim Beads */}
      <group ref={topCapRef} position={[0, TOP_WITH_CREAM, 0]}>
        <mesh geometry={geometries.topCap} material={materials.pinkCream} castShadow receiveShadow />
        {beadPositions.map((pos, i) => (
          <mesh key={i} position={pos} scale={[1.15, 0.85, 1.15]} geometry={geometries.topBead} material={materials.roseLight} />
        ))}
      </group>

      {/* Pink Malli Rose-Style Cream Decoration Ring */}
      {roseRing.map((rose, i) => (
        <group
          key={i}
          ref={(el) => { roseRefs.current[i] = el }}
          position={[rose.x, TOP_WITH_CREAM + 0.08, rose.z]}
          rotation={[0, rose.rotY, 0]}
        >
          <mesh
            geometry={geometries.rose}
            material={rose.deep ? materials.roseDeep : materials.roseLight}
            castShadow
            receiveShadow
          />
        </group>
      ))}

      {/* Center Pink Malli Rose Cushion */}
      <group ref={centerRoseRef} position={[0, TOP_WITH_CREAM + 0.075, 0]}>
        <mesh geometry={geometries.centerRose} material={materials.roseDeep} castShadow receiveShadow />
      </group>

      {/* Sugar Pearls */}
      {pearlPositions.map((pos, i) => (
        <mesh key={i} position={pos} geometry={geometries.pearl} material={materials.pearl} />
      ))}

      {/* Cute Bright Red Glossy Strawberry Topper */}
      <group ref={strawberryRef} position={[0, TOP_WITH_CREAM + 0.28, 0]} rotation={[0.04, 0.25, -0.09]}>
        <mesh geometry={geometries.strawberry} material={materials.strawberry} castShadow />
        <instancedMesh
          ref={seedsRef}
          args={[geometries.seed, materials.seed, quality.mobile ? 32 : 48]}
        />
        {/* Leafy Green Calyx */}
        <group position={[0, 0.56, 0]}>
          {Array.from({ length: 7 }, (_, i) => {
            const a = (i / 7) * Math.PI * 2
            return (
              <group key={i} rotation={[0, a, 0]}>
                <mesh
                  geometry={geometries.leaf}
                  material={materials.leaf}
                  rotation={[Math.PI * 0.42, 0, 0]}
                  position={[0, 0.01, 0.02]}
                />
              </group>
            )
          })}
          <mesh geometry={geometries.stem} material={materials.stem} position={[0, 0.01, 0]} />
        </group>
      </group>
    </group>
  )
}
