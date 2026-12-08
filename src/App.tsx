import { PerformanceMonitor } from '@react-three/drei'
import { Canvas } from '@react-three/fiber'
import gsap from 'gsap'
import { Suspense, useEffect, useMemo, useState } from 'react'
import { artifacts } from './artifacts/registry'
import { ArtifactController } from './engine/ArtifactController'
import { ArtifactNavigation } from './engine/ArtifactNavigation'
import { collection } from './engine/navigation'
import { QualityContext } from './engine/QualityContext'
import { detectQuality, prefersReducedMotion } from './shared/device'

/**
 * Deep links & art-direction helpers:
 *   ?artifact=nocturne   open on a given artifact (id or number)
 *   ?state=manifested    start it fully grown
 *   ?t=4.5               freeze its spell at a moment of the timeline
 *   ?fx=0                disable post-processing
 */
function applyUrlParams() {
  const params = new URLSearchParams(window.location.search)
  const wanted = params.get('artifact')
  const index = artifacts.findIndex((a) => a.id === wanted || a.number === wanted)
  collection.start(index >= 0 ? index : 0)

  const director = collection.active.runtime.director
  const t = params.get('t')
  if (t !== null) director.tl.pause(Number(t))
  else if (params.get('state') === 'manifested') director.jump('MANIFESTED')

  if (import.meta.env.DEV) {
    ;(window as unknown as { __spell: unknown }).__spell = { collection, artifacts, gsap }
  }
}

applyUrlParams()

export default function App() {
  const quality = useMemo(detectQuality, [])
  const [dpr, setDpr] = useState<number>(Math.min(window.devicePixelRatio, quality.dpr[1]))

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)')
    const apply = (reduced: boolean) => {
      artifacts.forEach((a) => a.runtime.director.setReducedMotion(reduced))
      collection.setReducedMotion(reduced)
    }
    apply(prefersReducedMotion())
    const onChange = () => apply(mq.matches)
    mq.addEventListener('change', onChange)
    return () => mq.removeEventListener('change', onChange)
  }, [])

  return (
    <QualityContext.Provider value={quality}>
      <div className="stage">
        <Canvas
          dpr={dpr}
          flat
          gl={{ antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false }}
          camera={{ fov: 38, near: 0.1, far: 100, position: [0, 0, 16] }}
          onCreated={({ gl }) => gl.setClearColor('#020406')}
        >
          <PerformanceMonitor
            onDecline={() => setDpr((d) => Math.max(1, d * 0.75))}
            onIncline={() => setDpr((d) => Math.min(quality.dpr[1], d * 1.15))}
          />
          <Suspense fallback={null}>
            <ArtifactController />
          </Suspense>
        </Canvas>
        <ArtifactNavigation />
      </div>
    </QualityContext.Provider>
  )
}
