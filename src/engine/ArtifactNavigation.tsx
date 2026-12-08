import { useCallback, useEffect, useState, useSyncExternalStore } from 'react'
import { artifacts } from '../artifacts/registry'
import { collection } from './navigation'

const pad = (n: number) => String(n).padStart(3, '0')

/**
 * The exhibition's only interface: the collection number, the artwork's name
 * and subtitle, two quiet dots, and one line inviting a touch. Everything
 * fades away while travelling between realms.
 */
export function ArtifactNavigation() {
  const nav = useSyncExternalStore(collection.subscribe, collection.getSnapshot)
  const def = artifacts[nav.index]
  const director = def.runtime.director
  const subscribe = useCallback((fn: () => void) => director.subscribe(fn), [director])
  const state = useSyncExternalStore(subscribe, director.getState)

  const [ready, setReady] = useState(false)
  useEffect(() => {
    const id = window.setTimeout(() => setReady(true), 1400)
    return () => window.clearTimeout(id)
  }, [])

  const travelling = nav.phase === 'leaving' || nav.phase === 'entering'
  const idle = nav.phase === 'idle'
  const prompt = state === 'DORMANT' ? def.prompts.cast : state === 'MANIFESTED' ? def.prompts.release : null

  // keep the last prompt text while it fades out
  const [label, setLabel] = useState(def.prompts.cast)
  useEffect(() => {
    if (prompt) setLabel(prompt)
  }, [prompt])

  const showPrompt = ready && idle && !!prompt
  const showTitle = nav.phase !== 'leaving'

  return (
    <>
      <header className={`plaque ${showTitle ? '' : 'is-hidden'}`} key={def.id}>
        <p className="plaque-collection">
          Living Artifacts <span aria-hidden="true">·</span>{' '}
          <span className="plaque-count">
            {def.number} / {pad(artifacts.length)}
          </span>
        </p>
        <h1 className="plaque-name">{def.name}</h1>
        <p className="plaque-subtitle">{def.subtitle}</p>
      </header>

      <nav className="dots" aria-label="Artifacts in the collection">
        {artifacts.map((a, i) => (
          <button
            key={a.id}
            type="button"
            className={`dot ${i === nav.index ? 'is-active' : ''}`}
            aria-label={`${a.number} — ${a.name}`}
            aria-current={i === nav.index ? 'true' : undefined}
            onClick={() => collection.goTo(i)}
          />
        ))}
      </nav>

      <button
        type="button"
        className={`prompt ${showPrompt ? 'is-visible' : ''}`}
        onClick={() => collection.isIdle && director.toggle()}
        aria-label={state === 'DORMANT' ? `Awaken ${def.name}` : `Return ${def.name} to its core`}
        tabIndex={idle ? 0 : -1}
      >
        <span className="prompt-line" aria-hidden="true" />
        {label}
      </button>

      <p className="sr-only" aria-live="polite">
        {travelling ? `Travelling to ${def.name}.` : def.announcements[state] ?? ''}
      </p>
    </>
  )
}
