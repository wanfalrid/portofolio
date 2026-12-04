import { useLoader } from '@react-three/fiber'
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js'
import { MeshoptDecoder } from 'three/examples/jsm/libs/meshopt_decoder.module.js'
import { useStore } from '../store/useStore'

const extend = (loader: GLTFLoader) => {
  loader.setMeshoptDecoder(MeshoptDecoder)
}

/** glTF with meshopt, reporting real download progress (bytes) to the loader UI. */
export function useModel(url: string) {
  return useLoader(GLTFLoader, url, extend, (e: ProgressEvent) => {
    useStore.getState().setLoadBytes(url, e.loaded, e.lengthComputable ? e.total : 0)
  })
}

export function preloadModel(url: string) {
  useLoader.preload(GLTFLoader, url, extend)
}
