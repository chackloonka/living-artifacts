import type { LobeSpec } from '../geometry/composition'
import { BotanicalLeaf } from './BotanicalLeaf'
import { BotanicalStem } from './BotanicalStem'
import { SeedDots } from './SeedDots'

/**
 * One of the eight paisley lobes: volute, spirals, tendrils, hooks, seeds and
 * its leaves. All timing offsets are baked into its geometry, so the branch
 * needs no per-frame React work at all.
 */
export function RadialBranch({ lobe }: { lobe: LobeSpec }) {
  return (
    <group name={`branch-${lobe.index}`}>
      <BotanicalStem specs={lobe.stems} drive="growth" sparkles seed={100 + lobe.index} />
      <BotanicalLeaf leaves={lobe.leaves} />
      <SeedDots dots={lobe.dots} />
    </group>
  )
}
