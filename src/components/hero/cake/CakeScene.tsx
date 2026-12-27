import { ContactShadows, Environment, Lightformer, PerspectiveCamera } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import { useThree } from '@react-three/fiber'
import * as THREE from 'three'
import { CartoonCake } from './CartoonCake'
import type { CakeQuality } from './quality'

type Props = {
  quality: CakeQuality
  dragging: { current: boolean }
  dragOffset: { current: number }
  replayToken: number
  onChapter?: (label: string) => void
  onComplete?: () => void
}

export function CakeScene({ quality, dragging, dragOffset, replayToken, onChapter, onComplete }: Props) {
  const { gl, scene } = useThree()
  const bgColor = useMemo(() => new THREE.Color('#FCE8ED'), [])

  useEffect(() => {
    gl.toneMapping = THREE.ACESFilmicToneMapping
    gl.toneMappingExposure = 1.05
    gl.outputColorSpace = THREE.SRGBColorSpace
    scene.background = bgColor
    scene.fog = new THREE.Fog('#FCE8ED', 11, 20)
  }, [bgColor, gl, scene])

  return (
    <>
      <PerspectiveCamera
        makeDefault
        position={[quality.mobile ? 0 : 0.25, quality.mobile ? 2.15 : 1.95, quality.mobile ? 6.8 : 5.65]}
        fov={32}
        near={0.1}
        far={40}
        onUpdate={(cam) => cam.lookAt(quality.mobile ? 0 : 0.15, 0.72, 0)}
      />

      {/* Bright, soft animated-dessert-commercial studio lighting */}
      <ambientLight intensity={0.72} color="#FFF9F6" />
      <hemisphereLight args={['#FFFFFF', '#F7B3C8', 0.85]} />
      <directionalLight
        position={[4.2, 6.2, 3.8]}
        intensity={2.1}
        color="#FFF9F2"
        castShadow={quality.shadows}
        shadow-mapSize-width={1024}
        shadow-mapSize-height={1024}
        shadow-camera-near={1}
        shadow-camera-far={18}
        shadow-camera-left={-3.5}
        shadow-camera-right={3.5}
        shadow-camera-top={3.5}
        shadow-camera-bottom={-3.5}
        shadow-bias={-0.0003}
        shadow-radius={4}
      />
      <directionalLight position={[-4.0, 2.8, 2.5]} intensity={0.85} color="#FCE8ED" />
      <directionalLight position={[-1.5, 4.0, -4.0]} intensity={1.05} color="#FFFFFF" />

      <Environment resolution={quality.lowPower ? 64 : 128}>
        <Lightformer intensity={2.6} position={[3.5, 5, 3]} rotation={[0, -0.6, 0]} scale={[8, 6, 1]} color="#FFFFFF" />
        <Lightformer intensity={1.5} position={[-4.5, 2.5, 2]} scale={[6, 5, 1]} color="#FCE8ED" />
        <Lightformer intensity={1.6} position={[0, 4, -5]} scale={[10, 5, 1]} color="#F7B3C8" />
        <Lightformer intensity={0.9} position={[0, -2.5, 2]} scale={[8, 3, 1]} color="#FFF7F2" />
      </Environment>

      <CartoonCake
        quality={quality}
        dragging={dragging}
        dragOffset={dragOffset}
        replayToken={replayToken}
        onChapter={onChapter}
        onComplete={onComplete}
      />

      {quality.shadows && (
        <ContactShadows
          position={[quality.mobile ? 0 : 0.52, -0.26, 0]}
          opacity={0.22}
          scale={6.4}
          blur={2.4}
          far={2.8}
          color="#814E60"
        />
      )}
    </>
  )
}
