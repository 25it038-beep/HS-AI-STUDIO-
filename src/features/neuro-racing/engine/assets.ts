import * as THREE from 'three'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'

export const RACE_MODEL_URL = '/assets/neuro-racing/models/neuro-hypercar.glb'

export const RACE_AUDIO_URLS = {
  loop: '/assets/neuro-racing/audio/neuro-racing-loop.mp3',
  engineStart: '/assets/neuro-racing/audio/engine-start.mp3',
  gearShift: '/assets/neuro-racing/audio/gear-shift.mp3',
  tireSkid: '/assets/neuro-racing/audio/tire-skid.mp3',
  collision: '/assets/neuro-racing/audio/collision.mp3',
} as const

let cachedHypercarPromise: Promise<THREE.Group | null> | null = null

/**
 * Loads and normalizes the verified `neuro-hypercar.glb` model once:
 * - Source mesh spans X: [-0.5, 0.5] (length), Y: [-0.15, 0.15] (height), Z: [-0.302, 0.302] (width)
 * - Nose (+X) is rotated -90° around Y to point along +Z (matching TrackWorld tangent heading)
 * - Scaled to ~4.4m long and lifted so bottom sits flush at y = 0
 */
export function loadHypercarModel(): Promise<THREE.Group | null> {
  if (cachedHypercarPromise) return cachedHypercarPromise
  const loader = new GLTFLoader()
  cachedHypercarPromise = new Promise((resolve) => {
    loader.load(
      RACE_MODEL_URL,
      (gltf) => {
        const wrapper = new THREE.Group()
        wrapper.name = 'neuro-hypercar-glb'
        const model = gltf.scene
        model.traverse((obj) => {
          if (obj instanceof THREE.Mesh) {
            obj.castShadow = true
            obj.receiveShadow = true
          }
        })
        model.rotation.y = -Math.PI / 2
        wrapper.add(model)
        wrapper.updateMatrixWorld(true)

        const box = new THREE.Box3().setFromObject(wrapper)
        const size = new THREE.Vector3()
        const center = new THREE.Vector3()
        box.getSize(size)
        box.getCenter(center)

        const targetLength = 4.4
        const scale = size.z > 0.001 ? targetLength / size.z : 4.4
        model.scale.setScalar(scale)
        wrapper.updateMatrixWorld(true)

        const scaledBox = new THREE.Box3().setFromObject(wrapper)
        const scaledCenter = new THREE.Vector3()
        scaledBox.getCenter(scaledCenter)
        model.position.x -= scaledCenter.x
        model.position.z -= scaledCenter.z
        model.position.y -= scaledBox.min.y

        resolve(wrapper)
      },
      undefined,
      () => {
        cachedHypercarPromise = null
        resolve(null)
      }
    )
  })
  return cachedHypercarPromise
}
