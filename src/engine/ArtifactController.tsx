import { useFrame, useThree, type ThreeEvent } from '@react-three/fiber'
import { useEffect, useMemo, useRef, useSyncExternalStore } from 'react'
import * as THREE from 'three'
import { artifacts } from '../artifacts/registry'
import { interaction, travel } from './config'
import { Atmosphere } from './Atmosphere'
import { Effects } from './Effects'
import { GestureController } from './GestureController'
import { collection, transit } from './navigation'
import { ArtifactActiveContext } from './QualityContext'
import { SceneTransition } from './SceneTransition'
import type { ArtifactDefinition } from './types'

const DORMANT_DOLLY = 0.68
const damp = THREE.MathUtils.damp
const noFx = new URLSearchParams(window.location.search).get('fx') === '0'

/**
 * The stage. Owns everything artifacts share — camera, atmosphere, gestures,
 * travelling between realms, post-processing — and mounts the artifact on
 * stage plus its neighbours (hidden and pre-compiled, so arriving never
 * stutters). Hidden artifacts neither render nor run their frame logic.
 */
export function ArtifactController() {
  const { camera, gl, size } = useThree()
  const nav = useSyncExternalStore(collection.subscribe, collection.getSnapshot)
  const gestures = useMemo(() => new GestureController(() => collection.active.runtime.director.toggle()), [])

  useEffect(() => {
    gestures.attach(gl.domElement)
    return () => gestures.detach()
  }, [gestures, gl])

  // camera framing for whichever artifact is on stage
  useFrame((_, rawDt) => {
    const dt = Math.min(rawDt, 0.1)
    const def = collection.active
    gestures.update(dt, def.runtime.motion())
    const cam = camera as THREE.PerspectiveCamera
    const aspect = size.width / size.height
    const fit = def.fitRadius / (Math.tan(THREE.MathUtils.degToRad(cam.fov / 2)) * Math.min(aspect, 1))
    const dist = fit * THREE.MathUtils.lerp(DORMANT_DOLLY, 1, def.runtime.dolly())
    const look = gestures.look
    cam.position.set(look.x * interaction.parallax.x, look.y * interaction.parallax.y, dist)
    cam.lookAt(0, 0, 0)
  })

  const mounted = new Set([nav.index - 1, nav.index, nav.index + 1, transit.from])

  return (
    <>
      <Atmosphere gestures={gestures} />
      {artifacts.map((def, i) =>
        mounted.has(i) ? (
          <ArtifactSlot key={def.id} def={def} onStage={i === nav.index} gestures={gestures} />
        ) : null,
      )}
      <SceneTransition />
      {!noFx && <Effects />}
    </>
  )
}

interface SlotProps {
  def: ArtifactDefinition
  onStage: boolean
  gestures: GestureController
}

function ArtifactSlot({ def, onStage, gestures }: SlotProps) {
  const { gl, camera, scene } = useThree()
  const root = useRef<THREE.Group>(null)
  const tilt = useRef<THREE.Group>(null)
  const spin = useRef<THREE.Group>(null)
  const rot = useRef({ z: 0, rx: 0, ry: 0 })

  // pre-compile hidden neighbours so travelling never stalls on shaders
  useEffect(() => {
    const g = root.current
    if (!g || onStage) return
    g.visible = true
    gl.compileAsync(g, camera, scene).catch(() => {})
    g.visible = false
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  useFrame((state, rawDt) => {
    if (!onStage || !root.current || !tilt.current || !spin.current) return
    const dt = Math.min(rawDt, 0.1)
    const t = state.clock.elapsedTime
    const rt = def.runtime
    rt.frame({ dt, time: t, pixelRatio: state.gl.getPixelRatio(), aspect: state.size.width / state.size.height })

    const manifest = rt.manifest()
    const motion = rt.motion()
    const r = rot.current

    // travelling: rise out of the realm / arrive from the opposite side
    const isFrom = transit.from === collection.getSnapshot().index
    const out = isFrom ? transit.out : 0
    const inn = transit.in
    const D = travel.distance
    root.current.position.y = transit.dir * out * D - transit.dir * inn * D + transit.bump * 0.35 + transit.pull
    root.current.scale.setScalar(1 - 0.62 * Math.max(out, inn))

    // inspecting depth
    r.rx = damp(r.rx, gestures.drag.tx, 8, dt)
    r.ry = damp(r.ry, gestures.drag.ty, 8, dt)
    const idleX = Math.sin(t * 0.21) * 0.05 * manifest * motion
    const idleY = Math.sin(t * 0.17 + 1.3) * 0.07 * manifest * motion
    tilt.current.rotation.set(r.rx + idleX, r.ry + idleY, 0)
    tilt.current.position.y = Math.sin(t * 0.8) * def.life.floatAmp * (1 - manifest * 0.5) * motion

    // idle life
    r.z += dt * def.life.rotationSpeed * manifest * motion
    spin.current.rotation.z = r.z
    spin.current.scale.setScalar(1 + Math.sin(t * 0.6) * def.life.breathe * manifest * motion)
  })

  return (
    <group ref={root} visible={onStage}>
      <group ref={tilt}>
        <group ref={spin}>
          <ArtifactActiveContext.Provider value={onStage}>
            <def.Scene />
          </ArtifactActiveContext.Provider>
        </group>
        <TouchTarget def={def} onStage={onStage} />
      </group>
    </group>
  )
}

/** Invisible disc that grows with the sculpture: touch it to cast or return. */
function TouchTarget({ def, onStage }: { def: ArtifactDefinition; onStage: boolean }) {
  const mesh = useRef<THREE.Mesh>(null)
  useFrame(() => {
    if (onStage && mesh.current) mesh.current.scale.setScalar(def.runtime.targetRadius())
  })
  const onClick = (e: ThreeEvent<MouseEvent>) => {
    if (e.delta > 8 || !onStage || !collection.isIdle) return // a drag or swipe, or travelling
    e.stopPropagation()
    def.runtime.director.toggle()
  }
  return (
    <mesh
      ref={mesh}
      onClick={onClick}
      onPointerOver={() => onStage && (document.body.style.cursor = 'pointer')}
      onPointerOut={() => (document.body.style.cursor = '')}
    >
      <circleGeometry args={[1, 48]} />
      <meshBasicMaterial colorWrite={false} depthWrite={false} transparent opacity={0} />
    </mesh>
  )
}
