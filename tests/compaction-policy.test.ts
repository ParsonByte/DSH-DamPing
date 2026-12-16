import assert from 'node:assert/strict'
import test from 'node:test'
import {
  compactionWarningDue,
  idleCompactionDue,
  idleCompactionRatio,
  isIdleCompactionThreshold,
  isToggleOnOff,
} from '../src/core/compaction-policy'

test('idle compaction thresholds map to their occupancy ratios', () => {
  assert.equal(idleCompactionRatio('off'), null)
  assert.equal(idleCompactionRatio('90'), 0.9)
  assert.equal(idleCompactionRatio('85'), 0.85)
  assert.equal(idleCompactionRatio('80'), 0.8)
  assert.equal(isIdleCompactionThreshold('90'), true)
  assert.equal(isIdleCompactionThreshold('70'), false)
  assert.equal(isToggleOnOff('on'), true)
  assert.equal(isToggleOnOff('show'), false)
})

test('idle compaction fires exactly at the selected occupancy and only with a usable window', () => {
  assert.equal(idleCompactionDue(899, 1000, '90'), false)
  assert.equal(idleCompactionDue(900, 1000, '90'), true)
  assert.equal(idleCompactionDue(850, 1000, '85'), true)
  assert.equal(idleCompactionDue(1000, 1000, 'off'), false)
  assert.equal(idleCompactionDue(1000, undefined, '90'), false)
  assert.equal(idleCompactionDue(1000, 0, '90'), false)
  assert.equal(idleCompactionDue(Number.NaN, 1000, '90'), false)
})

test('buffer warning activates ten percentage points before the selected trigger', () => {
  assert.equal(compactionWarningDue(790, 1000, '90'), false)
  assert.equal(compactionWarningDue(800, 1000, '90'), true)
  assert.equal(compactionWarningDue(690, 1000, '80'), false)
  assert.equal(compactionWarningDue(700, 1000, '80'), true)
  assert.equal(compactionWarningDue(800, 1000, 'off'), true)
  assert.equal(compactionWarningDue(1000, undefined, '90'), false)
})
