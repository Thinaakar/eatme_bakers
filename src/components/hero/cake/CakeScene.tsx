import { useEffect, useMemo, useRef } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Environment, Lightformer, PerspectiveCamera } from '@react-three/drei'
import * as THREE from 'three'
import type { CakeAnim } from './anim'
import { applyScrollProgress, createCakeAnim } from './anim'
import { createCakeAssets } from './assets'
import { CakeFinish } from './CakeFinish'
import { CakeLayers } from './CakeLayers'
import { FloatingIngredients } from './FloatingIngredients'
import { GoldParticles } from './GoldParticles'
import { HeroStrawberry } from './HeroStrawberry'
import type { CakeQuality } from './quality'

export type CakeInteraction = {
  drag: number
  dragging: boolean
  hover: number
}

type Props = {
  quality: CakeQuality
  progress: { current: number }
  interaction: { current: CakeInteraction }
  onFinale: () => void
}

export function CakeScene({ quality, progress, interaction, onFinale }: Props) {
  const anim = useRef<CakeAnim>(createCakeAnim(quality.reducedMotion))
  const world = useRef<THREE.Group>(null)
  const pointer = useRef({ x: 0, y: 0 })
  const key = useRef<THREE.DirectionalLight>(null)
  const rim = useRef<THREE.DirectionalLight>(null)
  const fill = useRef<THREE.DirectionalLight>(null)
  const ambient = useRef<THREE.AmbientLight>(null)
  const cameraRef = useRef<THREE.PerspectiveCamera>(null)
  const floorMat = useRef<THREE.MeshStandardMaterial>(null)
  const wallMat = useRef<THREE.MeshStandardMaterial>(null)
  const { gl, scene } = useThree()
  const finaleSent = useRef(quality.reducedMotion)
  const idle = useRef(0)
  const hover = useRef(0)

  const assets = useMemo(() => createCakeAssets(quality), [quality])
  const bgCream = useMemo(() => new THREE.Color('#F8F3EA'), [])
  const background = useMemo(() => new THREE.Color('#F8F3EA'), [])

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = 0.9
    gl.outputColorSpace = THREE.SRGBColorSpace
    scene.background = background
    scene.fog = new THREE.Fog('#F8F3EA', 9.2, 17)
  }, [background, gl, scene])

  useEffect(() => {
    const move = (event: PointerEvent) => {
      pointer.current.x = (event.clientX / window.innerWidth) * 2 - 1
      pointer.current.y = (event.clientY / window.innerHeight) * 2 - 1
    }
    window.addEventListener('pointermove', move, { passive: true })
    return () => window.removeEventListener('pointermove', move)
  }, [])

  useEffect(() => {
    if (quality.reducedMotion) {
      Object.assign(anim.current, createCakeAnim(true))
      onFinale()
    }
  }, [onFinale, quality.reducedMotion])

  useFrame((_, delta) => {
    const state = anim.current
    idle.current += delta
    if (!quality.reducedMotion) applyScrollProgress(state, progress.current)
    hover.current = THREE.MathUtils.lerp(hover.current, interaction.current.hover, 0.08)
    state.hover = hover.current
    if (progress.current > 0.97 && !finaleSent.current) {
      finaleSent.current = true
      onFinale()
    }
    const parallaxX = quality.reducedMotion || interaction.current.dragging ? 0 : pointer.current.x * 0.08
    const parallaxY = quality.reducedMotion || interaction.current.dragging ? 0 : pointer.current.y * 0.035
    const camera = cameraRef.current
    if (!camera) return
    const drift = quality.reducedMotion ? 0 : Math.sin(idle.current * 0.16) * 0.025
    camera.position.set(
      0.18 + Math.sin(state.orbit) * 0.12 + parallaxX + drift,
      state.cameraY - parallaxY + hover.current * 0.03,
      state.cameraZ + (quality.mobile ? 0.95 : 0) - hover.current * 0.08,
    )
    camera.lookAt(quality.mobile ? 0.0 : 0.16, quality.mobile ? 0.02 : 0.52, 0)
    if (world.current) {
      const auto = quality.reducedMotion ? 0.2 : idle.current * (0.045 + state.spin * 0.08)
      const target = state.orbit * 0.18 + interaction.current.drag + auto + parallaxX * 0.05
      world.current.rotation.y = THREE.MathUtils.lerp(world.current.rotation.y, target, interaction.current.dragging ? 0.22 : 0.06)
      world.current.position.y = (quality.mobile ? 0.46 : -0.12) + hover.current * 0.03
    }
    background.copy(bgCream)
    if (scene.fog && 'color' in scene.fog) scene.fog.color.copy(background)
    if (floorMat.current) floorMat.current.color.copy(background)
    if (wallMat.current) wallMat.current.color.copy(bgCream)
    if (key.current) key.current.intensity = 1.85 + state.keyLight * 1.7
    if (rim.current) rim.current.intensity = 0.62 + state.keyLight * 0.78
    if (fill.current) fill.current.intensity = 0.22 + (1 - state.darkness) * 0.12
    if (ambient.current) ambient.current.intensity = 0.16 + (1 - state.darkness) * 0.08
  })

  return (
    <>
      <PerspectiveCamera ref={cameraRef} makeDefault position={[0.18, 1.28, 6.7]} fov={30} near={0.1} far={40} />
      <ambientLight ref={ambient} intensity={0.24} color="#fff6ea" />
      <hemisphereLight args={['#fff8ee', '#EFE5D7', 0.42]} />
      <directionalLight
        ref={key}
        position={[4.4, 4.8, 1.4]}
        intensity={2.1}
        color="#ffe8cc"
        castShadow={quality.shadows}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-near={1}
        shadow-camera-far={16}
        shadow-camera-left={-4}
        shadow-camera-right={4}
        shadow-camera-top={4}
        shadow-camera-bottom={-4}
        shadow-bias={-0.00025}
        shadow-radius={4}
      />
      <directionalLight ref={fill} position={[-3.2, 2.2, 2.8]} intensity={0.46} color="#fff7ee" />
      <directionalLight ref={rim} position={[-2.2, 3.4, -3.4]} intensity={0.7} color="#f0d7b0" />
      <directionalLight position={[0.2, 0.6, 3.6]} intensity={0.22} color="#fffaf3" />
      <Environment resolution={quality.lowPower ? 64 : 256}>
        <Lightformer intensity={2.4} position={[3.5, 4.5, 2]} rotation={[0, -0.6, 0]} scale={[8, 6, 1]} color="#ffe9cc" />
        <Lightformer intensity={1.05} position={[-4, 2.2, 1.5]} scale={[6, 5, 1]} color="#fff6ea" />
        <Lightformer intensity={1.2} position={[0.4, 3.2, -5]} scale={[10, 5, 1]} color="#f0d7b0" />
        <Lightformer intensity={0.5} position={[0, -2, 2]} scale={[8, 3, 1]} color="#EFE5D7" />
      </Environment>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.22, 0]} receiveShadow>
        <circleGeometry args={[7.5, 48]} />
        <meshStandardMaterial ref={floorMat} color="#F8F3EA" roughness={0.94} metalness={0} />
      </mesh>
      <mesh position={[0, 2.4, -4.6]}>
        <planeGeometry args={[16, 10]} />
        <meshStandardMaterial ref={wallMat} color="#F8F3EA" roughness={1} metalness={0} />
      </mesh>
      <group ref={world} position={[quality.mobile ? 0 : 0.22, quality.mobile ? 0.46 : -0.08, 0]} scale={quality.mobile ? 0.62 : 0.86}>
        <HeroStrawberry anim={anim} quality={quality} assets={assets} />
        <CakeLayers anim={anim} quality={quality} assets={assets} />
        <CakeFinish anim={anim} quality={quality} assets={assets} />
      </group>
      <FloatingIngredients anim={anim} quality={quality} assets={assets} />
      <GoldParticles anim={anim} quality={quality} />
      {quality.shadows && (
        <ContactShadows position={[0, -0.2, 0]} opacity={0.5} scale={6.2} blur={2.2} far={2.6} color="#4B2E24" />
      )}
    </>
  )
}
