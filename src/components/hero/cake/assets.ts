import * as THREE from 'three'
import {
  makeBerrySliceGeometry,
  makeChocolateCurlGeometry,
  makeCreamFillGeometry,
  makeGanacheCapGeometry,
  makeGanacheDripGeometry,
  makeLeafGeometry,
  makeOuterCreamGeometry,
  makePlateGeometry,
  makeRosetteGeometry,
  makeSeedGeometry,
  makeSpongeGeometry,
  makeStrawberryGeometry,
} from './geometry'
import type { CakeQuality } from './quality'
import {
  makeBerryMaps,
  makeCeramicMaps,
  makeChocolateMaps,
  makeCreamMaps,
  makeLeafMaps,
  makeSpongeMaps,
} from './textures'

export type CakeAssets = ReturnType<typeof createCakeAssets>

function creamMaterial(maps: ReturnType<typeof makeCreamMaps>, color: string, quality: CakeQuality) {
  const material = new THREE.MeshPhysicalMaterial({
    map: maps.map,
    roughnessMap: maps.roughnessMap,
    normalMap: maps.normalMap,
    normalScale: new THREE.Vector2(0.55, 0.55),
    color,
    roughness: 0.5,
    metalness: 0,
    sheen: 0.85,
    sheenColor: new THREE.Color('#f6ead8'),
    sheenRoughness: 0.5,
    clearcoat: 0.03,
    clearcoatRoughness: 0.8,
    transmission: quality.lowPower ? 0 : 0.045,
    thickness: 0.38,
    attenuationColor: new THREE.Color('#ead9c4'),
    attenuationDistance: 0.7,
    ior: 1.36,
    envMapIntensity: 0.38,
  })
  maps.map.repeat.set(2.2, 1.6)
  maps.roughnessMap.repeat.set(2.2, 1.6)
  maps.normalMap.repeat.set(2.2, 1.6)
  return material
}

export function createCakeAssets(quality: CakeQuality) {
  const spongeMaps = makeSpongeMaps(quality.lowPower ? 256 : 512)
  const creamMaps = makeCreamMaps([236, 222, 204], quality.lowPower ? 256 : 512)
  const berryCreamMaps = makeCreamMaps([236, 214, 208], quality.lowPower ? 256 : 512)
  const berryMaps = makeBerryMaps(quality.lowPower ? 256 : 512)
  const chocolateMaps = makeChocolateMaps()
  const leafMaps = makeLeafMaps()
  const ceramicMaps = makeCeramicMaps()

  spongeMaps.map.repeat.set(2.4, 2.2)
  spongeMaps.roughnessMap.repeat.set(2.4, 2.2)
  spongeMaps.normalMap.repeat.set(2.4, 2.2)

  const spongeMat = new THREE.MeshStandardMaterial({
    map: spongeMaps.map,
    roughnessMap: spongeMaps.roughnessMap,
    normalMap: spongeMaps.normalMap,
    normalScale: new THREE.Vector2(1.8, 1.8),
    color: '#e4c48a',
    roughness: 0.9,
    metalness: 0,
    envMapIntensity: 0.28,
  })

  const creamMat = creamMaterial(creamMaps, '#f0e2d0', quality)
  creamMat.normalScale = new THREE.Vector2(0.62, 0.62)
  creamMat.roughness = 0.46
  const berryCreamMat = creamMaterial(berryCreamMaps, '#f0d8d2', quality)
  berryCreamMat.sheenColor = new THREE.Color('#f3d2cc')

  const outerMat = creamMaterial(creamMaps, '#eadccb', quality)
  outerMat.normalScale = new THREE.Vector2(0.7, 0.7)
  outerMat.roughness = 0.48
  const rosetteMat = creamMaterial(creamMaps, '#f4eadc', quality)
  rosetteMat.normalScale = new THREE.Vector2(0.7, 0.7)
  rosetteMat.roughness = 0.44

  const berryMat = new THREE.MeshPhysicalMaterial({
    map: berryMaps.map,
    roughnessMap: berryMaps.roughnessMap,
    normalMap: berryMaps.normalMap,
    normalScale: new THREE.Vector2(0.85, 0.85),
    color: '#c81b28',
    roughness: 0.34,
    metalness: 0,
    sheen: 0.45,
    sheenColor: new THREE.Color('#ff8b78'),
    sheenRoughness: 0.38,
    clearcoat: 0.32,
    clearcoatRoughness: 0.28,
    transmission: quality.lowPower ? 0 : 0.05,
    thickness: 0.55,
    attenuationColor: new THREE.Color('#8d1220'),
    attenuationDistance: 0.6,
    envMapIntensity: 0.7,
  })

  const leafMat = new THREE.MeshStandardMaterial({
    map: leafMaps.map,
    roughnessMap: leafMaps.roughnessMap,
    normalMap: leafMaps.normalMap,
    color: '#3d7a3a',
    roughness: 0.52,
    metalness: 0,
    side: THREE.DoubleSide,
    envMapIntensity: 0.35,
  })

  const seedMat = new THREE.MeshStandardMaterial({
    color: '#e6d08a',
    roughness: 0.42,
    metalness: 0.02,
  })

  const dropMat = new THREE.MeshPhysicalMaterial({
    color: '#ffffff',
    roughness: 0.04,
    transmission: quality.lowPower ? 0.4 : 1,
    thickness: 0.12,
    ior: 1.33,
    transparent: true,
    opacity: 0.92,
    envMapIntensity: 1.1,
  })

  const chocolateMat = new THREE.MeshPhysicalMaterial({
    map: chocolateMaps.map,
    roughnessMap: chocolateMaps.roughnessMap,
    normalMap: chocolateMaps.normalMap,
    color: '#e6d3b4',
    roughness: 0.3,
    metalness: 0,
    clearcoat: 0.34,
    clearcoatRoughness: 0.32,
    sheen: 0.25,
    sheenColor: new THREE.Color('#fff6ea'),
    side: THREE.DoubleSide,
    envMapIntensity: 0.8,
  })

  const plateMat = new THREE.MeshPhysicalMaterial({
    map: ceramicMaps.map,
    roughnessMap: ceramicMaps.roughnessMap,
    normalMap: ceramicMaps.normalMap,
    color: '#f4eee4',
    roughness: 0.2,
    metalness: 0.02,
    clearcoat: 0.7,
    clearcoatRoughness: 0.18,
    envMapIntensity: 0.9,
  })

  const goldMat = new THREE.MeshStandardMaterial({
    color: '#C4A477',
    roughness: 0.28,
    metalness: 0.82,
    envMapIntensity: 0.9,
  })

  return {
    spongeGeo: makeSpongeGeometry(1.02, 0.2, quality.segments),
    creamGeo: makeCreamFillGeometry(1.045, 0.085, quality.segments),
    berryFillGeo: makeCreamFillGeometry(1.04, 0.09, quality.segments),
    outerGeo: makeOuterCreamGeometry(1.1, 1.02, quality.segments),
    rosetteGeo: makeRosetteGeometry(8, 1.7, quality.mobile ? 0.15 : 0.168),
    berryGeo: makeStrawberryGeometry(quality.mobile ? 36 : 56),
    berrySmallGeo: makeStrawberryGeometry(quality.mobile ? 24 : 36),
    leafGeo: makeLeafGeometry(),
    seedGeo: makeSeedGeometry(),
    dropGeo: new THREE.SphereGeometry(0.018, 10, 10),
    plateGeo: makePlateGeometry(quality.segments),
    ganacheCapGeo: makeGanacheCapGeometry(1.08, quality.segments),
    ganacheDripGeo: makeGanacheDripGeometry(),
    sliceGeo: makeBerrySliceGeometry(),
    curlGeos: [0, 1, 2, 3, 4].map((variant) => makeChocolateCurlGeometry(variant)),
    spongeMat,
    creamMat,
    berryCreamMat,
    outerMat,
    berryMat,
    leafMat,
    seedMat,
    dropMat,
    chocolateMat,
    plateMat,
    goldMat,
    rosetteMat,
  }
}
