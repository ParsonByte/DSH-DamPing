import assert from 'node:assert/strict'
import test from 'node:test'
import { layoutPulse, PULSE_LANE_HEIGHT } from '../src/client/context-pulse-model'

test('pulse timeline lane height fits native 12px typography without clipping', () => {
  const twoLineName = 12 * 1.1 * 2
  const metadataRows = 12 * 1.2 * 3
  const copyGaps = 3
  const verticalPadding = 4 * 2
  assert.ok(
    PULSE_LANE_HEIGHT >= twoLineName + metadataRows + copyGaps + verticalPadding,
    `${PULSE_LANE_HEIGHT}px cannot fit a two-line name and all metadata rows`,
  )
  const layout = layoutPulse([], ['lead', 'worker'])
  assert.deepEqual(layout.lanes.map(lane => lane.height), [PULSE_LANE_HEIGHT, PULSE_LANE_HEIGHT])
  assert.equal(layout.height, PULSE_LANE_HEIGHT * 2)
})
