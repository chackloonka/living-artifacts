# Living Artifacts

A collection of interactive, living reconstructions of hand-drawn mandalas.
Each artifact rests dormant in the dark; touch it and the drawing grows into a
luminous 2.5D sculpture. Touch it again and the spell returns to silence.
Swipe vertically (or use the mouse wheel, Arrow Up/Down, or the dots) to travel
between artifacts.

| # | Artifact | Reference |
| --- | --- | --- |
| 001 | **Bloom**: The Art of Blooming | `reference/botanical-mandala.webp` |
| 002 | **Nocturne**: The Spell of Resonance | `reference/nocturne.webp` |
| 003 | **Solstice**: The Spell of Equilibrium | (illustration attached in chat) |

```bash
npm install
npm run dev      # http://localhost:5173
npm run build    # static output in dist/ — deploys to Vercel as-is (Vite preset)
```

## Structure

```
src/
  engine/       shared stage: camera, atmosphere, gestures, travelling, post-processing
    ArtifactController.tsx   mounts the artifact on stage plus pre-compiled neighbours
    ArtifactNavigation.tsx   plaque ("002 / 002", name, subtitle), dots, prompt, announcements
    SceneTransition.tsx      the core dissolving into motes / gathering on arrival
    GestureController.ts     tap vs drag vs swipe, wheel, keys — one transition per gesture
    navigation.ts            collection state + realm-to-realm travel sequence
    SpellDirector.ts         reversible-timeline state machine shared by every artifact
  shared/       tube & surface geometry builders, noise/easing GLSL, PRNG
  artifacts/
    registry.ts              the collection, in order
    bloom/                   001 — config, geometry, materials, timeline, components, runtime
    nocturne/                002 — same layout
    solstice/                003 — same layout
```

## Adding an artifact

1. Create `src/artifacts/<name>/` with its own geometry, materials and timeline.
2. Export an `ArtifactDefinition` from `index.ts`. It holds the number, name, subtitle, prompts, atmosphere, idle life, framing radius, the `Scene` component and a runtime: a `SpellDirector` plus a `frame()` that is only called while the artifact is on stage.
3. Add it to `artifacts/registry.ts`.

Artifacts keep their geometry, shaders and choreography to themselves. Only the
runtime interface is shared. Hidden artifacts neither render nor run per-frame
work, and components gate their own `useFrame` with `useArtifactActive()`.

## Nocturne in brief

- **Resonance Core**: an extruded golden four-pointed star. Its heartbeat phase is integrated on the CPU and quickens while awakening.
- **Resonators**: eight instanced vesica lenses. The diagonal ones are rose with an orange lattice and a beaded tail. The cardinal ones are lavender, threaded on an orange axis. Golden energy flows along them on each beat.
- **Stems**: flattened tube ribbons that grow along their curves. While growing, the tip searches the field. Once alive, each stem sways on its own clock.
- **Wings**: one instanced (along, across) sheet per wing. Folded, the membrane rolls around the hinge, so the spike extends first. Unfolding unrolls it in a clockwise radial rhythm. The outline, scalloped rim, peach band, turquoise tufts, ribs, veins and claws are drawn from the wing's rest-space shape in the fragment shader.
- **Threads and waves**: nearly invisible threads that light up as resonance rings pass. They are joined by octagonal harmonic waves and periodic living pulses.
- **Return to silence**: the same timeline plays backwards. Threads dissolve, membranes fold, stems retract, resonators collapse, and particles spiral back into the nucleus.

## Solstice in brief

- **Crystalline Core**: crossed translucent bipyramids around a faceted heart, with a golden spark inside. The cold shell and the warm spark pulse on different clocks.
- **Frost Formation**: four instanced sheets along the diagonals, gently curved into alternating depths. The silhouette is an SDF of a tapering spine with irregular thorns. Crystallisation advances along the crystal's own growth paths, so the edges *extend* rather than scale. Fine hexagonal dendrites run ahead, the translucent surface and its internal texture follow, and sparkles ride the front. Inclusions appear as the front passes them.
- **Golden Filament / Botanical Connector**: four golden streams leave the core along the cardinals, and twisting violet strands form around them.
- **Celestial Lantern**: four independently swaying vessels. Each forms in layers: golden filaments, lavender ribs, an unfolding pink membrane, a coral–magenta shell that inflates with light, then a lace finial. A flame nucleus sits suspended inside.
- **Ignition**: the lanterns light one by one. Each sends a pulse home, the crystal flashes from within and an aurora ring rolls outward. The fourth ignition is the strongest. All of this is derived each frame from one `uIgnite` tween.
- **Ethereal Filigree**: weightless field lines that grow in, flicker in and out once alive, and light up as the aurora passes.

## Debug URL parameters

- `?artifact=solstice` (or `?artifact=003`): start on an artifact
- `?state=manifested`: start fully grown
- `?t=4.2`: freeze the timeline at a moment
- `?fx=0`: disable post-processing

## Accessibility & performance

- The instruction line is a real button, so Space/Enter casts the spell. State changes and arrivals are announced politely.
- `prefers-reduced-motion` gives a faster, calmer transformation and journey, with almost no idle motion or parallax.
- Lower tier on touch, small-screen or low-memory devices: fewer particles, lighter geometry, cheaper bloom, no MSAA or grain. `PerformanceMonitor` lowers DPR if frames drop.
