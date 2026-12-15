import assert from 'node:assert/strict'
import { after, test } from 'node:test'
import { act, useState } from 'react'
import gsap from 'gsap'
import { ReasoningSlider } from '../src/client/components/reasoning-slider'
import { particleCountFor, particleSpeedFactor, type EffortLevel } from '../src/client/core/model-control'
import { installDom, mount, stubMatchMedia } from './support/test-env'

const removeDom = installDom()
after(() => { removeDom() })

const levels: readonly EffortLevel[] = [
  { id: 'low', name: 'Low' },
  { id: 'high', name: 'High' },
  { id: 'max', name: 'Max' },
]

interface HarnessProps {
  initial: number
  allLevels?: readonly EffortLevel[]
  disabled?: boolean
  onCommit: (index: number) => void
  onPreview: (index: number | null) => void
}

function Harness({ initial, allLevels = levels, disabled = false, onCommit, onPreview }: HarnessProps) {
  const [value, setValue] = useState(initial)
  const [preview, setPreview] = useState<number | null>(null)
  return (
    <ReasoningSlider
      levels={allLevels}
      value={value}
      preview={preview}
      dark={false}
      disabled={disabled}
      label="Reasoning effort for Test Model"
      onPreview={(index) => {
        setPreview(index)
        onPreview(index)
      }}
      onCommit={(index) => {
        onCommit(index)
        setValue(index)
        setPreview(null)
      }}
    />
  )
}

function sliderIn(container: HTMLElement): HTMLDivElement {
  const slider = container.querySelector<HTMLDivElement>('[role="slider"]')
  if (slider === null) throw new Error('slider not rendered')
  return slider
}

function visibleParticles(container: HTMLElement): HTMLElement[] {
  return [...container.querySelectorAll<HTMLElement>('.damping-particle[data-visible]')]
}

function particleTimeScale(container: HTMLElement, index = 0): number {
  const node = container.querySelectorAll<HTMLElement>('.damping-particle')[index]
  if (node === undefined) throw new Error('particle missing')
  const tween = gsap.getTweensOf(node)[0]
  const parent = tween?.parent
  if (parent === null || parent === undefined) throw new Error('particle timeline missing')
  return parent.timeScale()
}

async function press(slider: HTMLElement, key: string): Promise<boolean> {
  let notCancelled = true
  await act(async () => {
    const event = new window.KeyboardEvent('keydown', { key, bubbles: true, cancelable: true })
    notCancelled = slider.dispatchEvent(event)
  })
  return notCancelled
}

function stubRailGeometry(slider: HTMLElement, left = 100, width = 248): void {
  slider.getBoundingClientRect = () => ({
    left, width, top: 0, right: left + width, bottom: 28, height: 28, x: left, y: 0, toJSON: () => ({}),
  })
}

async function pointer(type: string, target: EventTarget, clientX: number): Promise<void> {
  await act(async () => {
    target.dispatchEvent(new window.MouseEvent(type, { bubbles: true, cancelable: true, clientX, button: 0 }))
  })
}

async function setup(initial = 2, allLevels: readonly EffortLevel[] = levels, disabled = false) {
  const commits: number[] = []
  const previews: (number | null)[] = []
  const mounted = await mount(
    <Harness
      initial={initial}
      allLevels={allLevels}
      disabled={disabled}
      onCommit={(index) => { commits.push(index) }}
      onPreview={(index) => { previews.push(index) }}
    />,
  )
  return { ...mounted, commits, previews }
}

test('slider exposes the ARIA range and localized value text', async () => {
  const view = await setup(2)
  try {
    const slider = sliderIn(view.container)
    assert.equal(slider.getAttribute('role'), 'slider')
    assert.equal(slider.getAttribute('aria-label'), 'Reasoning effort for Test Model')
    assert.equal(slider.getAttribute('aria-valuemin'), '0')
    assert.equal(slider.getAttribute('aria-valuemax'), '2')
    assert.equal(slider.getAttribute('aria-valuenow'), '2')
    assert.equal(slider.getAttribute('aria-valuetext'), 'Max')
    assert.equal(slider.tabIndex, 0)
    assert.equal(slider.style.getPropertyValue('--damping-fill-from'), '#3a83f7')
    assert.equal(view.container.querySelectorAll('.damping-tick').length, 3)
    assert.equal(slider.hasAttribute('data-peak'), true)
    assert.equal(view.container.querySelectorAll('.damping-particle').length, 22)
    assert.equal(visibleParticles(view.container).length, 22)
    assert.equal(view.container.querySelector('.damping-particles')?.getAttribute('aria-hidden'), 'true')
    assert.ok(Math.abs(particleTimeScale(view.container) - particleSpeedFactor(1)) < 1e-6)
    assert.notEqual(slider.querySelector('.damping-fill .damping-particles'), null)
    assert.notEqual(slider.querySelector('.damping-fill .damping-peak-fill'), null)
    assert.notEqual(slider.querySelector('.damping-track'), null)
  } finally {
    await view.unmount()
  }
})

test('keyboard arrows, Home, and End move one published level and clamp at the ends', async () => {
  const view = await setup(2)
  try {
    const slider = sliderIn(view.container)
    assert.equal(await press(slider, 'ArrowLeft'), false)
    assert.deepEqual(view.commits, [1])
    assert.equal(slider.getAttribute('aria-valuenow'), '1')
    assert.equal(slider.getAttribute('aria-valuetext'), 'High')
    assert.equal(slider.hasAttribute('data-peak'), false)
    const midCount = particleCountFor(0.5, 22)
    assert.equal(visibleParticles(view.container).length, midCount)
    assert.equal(view.container.querySelectorAll('.damping-particle').length, 22)
    assert.ok(Math.abs(particleTimeScale(view.container) - particleSpeedFactor(0.5)) < 1e-6)

    assert.equal(await press(slider, 'ArrowUp'), false)
    assert.deepEqual(view.commits, [1, 2])
    assert.equal(await press(slider, 'ArrowRight'), false)
    assert.deepEqual(view.commits, [1, 2])

    assert.equal(await press(slider, 'Home'), false)
    assert.deepEqual(view.commits, [1, 2, 0])
    assert.equal(await press(slider, 'ArrowDown'), false)
    assert.deepEqual(view.commits, [1, 2, 0])
    assert.equal(visibleParticles(view.container).length, 3)
    assert.ok(Math.abs(particleTimeScale(view.container) - particleSpeedFactor(0)) < 1e-6)

    assert.equal(await press(slider, 'End'), false)
    assert.deepEqual(view.commits, [1, 2, 0, 2])
    assert.equal(slider.hasAttribute('data-peak'), true)
    assert.equal(visibleParticles(view.container).length, 22)
    assert.ok(Math.abs(particleTimeScale(view.container) - particleSpeedFactor(1)) < 1e-6)
    assert.equal(await press(slider, 'x'), true)
    assert.deepEqual(view.commits, [1, 2, 0, 2])
  } finally {
    await view.unmount()
  }
})

test('a model that publishes Ultra gets a fourth selectable level with the fastest particle chase', async () => {
  const allLevels: readonly EffortLevel[] = [
    { id: 'low', name: 'Low' },
    { id: 'high', name: 'High' },
    { id: 'max', name: 'Max' },
    { id: 'ultra', name: 'Ultra' },
  ]
  const view = await setup(0, allLevels)
  try {
    const slider = sliderIn(view.container)
    assert.equal(slider.getAttribute('aria-valuemax'), '3')
    assert.equal(slider.getAttribute('aria-valuetext'), 'Low')
    assert.equal(view.container.querySelectorAll('.damping-tick').length, 4)
    assert.equal(visibleParticles(view.container).length, 3)
    assert.equal(await press(slider, 'End'), false)
    assert.deepEqual(view.commits, [3])
    assert.equal(slider.getAttribute('aria-valuetext'), 'Ultra')
    assert.equal(visibleParticles(view.container).length, 22)
    assert.ok(Math.abs(particleTimeScale(view.container) - particleSpeedFactor(1)) < 1e-6)
  } finally {
    await view.unmount()
  }
})

test('a disabled or single-level slider does not commit or receive tab focus', async () => {
  const disabled = await setup(1, levels, true)
  try {
    const slider = sliderIn(disabled.container)
    assert.equal(slider.getAttribute('aria-disabled'), 'true')
    assert.equal(slider.tabIndex, -1)
    await press(slider, 'ArrowRight')
    stubRailGeometry(slider)
    await pointer('pointerdown', slider, 300)
    await pointer('pointerup', document, 300)
    assert.deepEqual(disabled.commits, [])
  } finally {
    await disabled.unmount()
  }

  const single = await setup(0, [{ id: 'only', name: 'Only' }])
  try {
    const slider = sliderIn(single.container)
    assert.equal(slider.getAttribute('aria-valuemax'), '0')
    assert.equal(slider.getAttribute('aria-valuetext'), 'Only')
    assert.equal(slider.style.getPropertyValue('--damping-pos'), '0.5')
    assert.equal(single.container.querySelectorAll('.damping-tick').length, 0)
    assert.equal(single.container.querySelectorAll('.damping-particle').length, 0)
    await press(slider, 'End')
    assert.deepEqual(single.commits, [])
  } finally {
    await single.unmount()
  }
})

test('pointer drag previews continuously, snaps on release, and commits one level', async () => {
  const view = await setup(1)
  try {
    const slider = sliderIn(view.container)
    stubRailGeometry(slider)
    await pointer('pointerdown', slider, 100 + 10 + 228 * 0.9)
    assert.equal(slider.hasAttribute('data-dragging'), true)
    assert.equal(slider.getAttribute('aria-valuenow'), '2')
    assert.equal(slider.getAttribute('aria-valuetext'), 'Max')
    assert.equal(view.previews.at(-1), 2)
    assert.deepEqual(view.commits, [])

    await pointer('pointermove', document, 100 + 10 + 228 * 0.1)
    assert.equal(slider.getAttribute('aria-valuenow'), '0')
    assert.equal(slider.getAttribute('aria-valuetext'), 'Low')
    assert.equal(view.previews.at(-1), 0)
    assert.ok(Math.abs(Number(slider.style.getPropertyValue('--damping-pos')) - 0.1) < 1e-9)

    await pointer('pointermove', document, 100 + 10 + 228 * 0.52)
    await pointer('pointerup', document, 100 + 10 + 228 * 0.52)
    assert.deepEqual(view.commits, [1])
    assert.equal(view.previews.at(-1), null)
    assert.equal(slider.hasAttribute('data-dragging'), false)
    assert.equal(slider.getAttribute('aria-valuenow'), '1')
    assert.equal(slider.getAttribute('aria-valuetext'), 'High')
  } finally {
    await view.unmount()
  }
})

test('a click without dragging snaps to the nearest level and clamps outside the track', async () => {
  const view = await setup(0)
  try {
    const slider = sliderIn(view.container)
    stubRailGeometry(slider)
    await pointer('pointerdown', slider, 100 + 10 + 228 * 0.74)
    assert.equal(slider.getAttribute('aria-valuenow'), '1')
    await pointer('pointerup', document, 100 + 10 + 228 * 0.74)
    assert.deepEqual(view.commits, [1])

    await pointer('pointerdown', slider, -500)
    await pointer('pointerup', document, 5000)
    assert.deepEqual(view.commits, [1, 2])
  } finally {
    await view.unmount()
  }
})

test('pointer cancel and window blur roll back the preview without committing', async () => {
  const view = await setup(0)
  try {
    const slider = sliderIn(view.container)
    stubRailGeometry(slider)
    await pointer('pointerdown', slider, 300)
    assert.equal(slider.getAttribute('aria-valuenow'), '2')
    await pointer('pointercancel', document, 300)
    assert.deepEqual(view.commits, [])
    assert.equal(slider.hasAttribute('data-dragging'), false)
    assert.equal(slider.getAttribute('aria-valuenow'), '0')
    assert.equal(view.previews.at(-1), null)

    await pointer('pointerdown', slider, 300)
    await act(async () => { window.dispatchEvent(new window.Event('blur')) })
    assert.deepEqual(view.commits, [])
    assert.equal(slider.hasAttribute('data-dragging'), false)
    assert.equal(slider.getAttribute('aria-valuenow'), '0')
    assert.equal(view.previews.at(-1), null)
  } finally {
    await view.unmount()
  }
})

test('unmounting while dragging detaches document listeners', async () => {
  const view = await setup(0)
  const slider = sliderIn(view.container)
  stubRailGeometry(slider)
  await pointer('pointerdown', slider, 300)
  const previewCount = view.previews.length
  await view.unmount()
  await pointer('pointermove', document, 150)
  await pointer('pointerup', document, 150)
  assert.equal(view.previews.length, previewCount)
  assert.deepEqual(view.commits, [])
})

test('a preview prop overrides the displayed value without committing', async () => {
  const view = await mount(
    <ReasoningSlider
      levels={levels}
      value={2}
      preview={0}
      dark
      disabled={false}
      label="Effort"
      onPreview={() => {}}
      onCommit={() => {}}
    />,
  )
  try {
    const slider = sliderIn(view.container)
    assert.equal(slider.getAttribute('aria-valuenow'), '0')
    assert.equal(slider.getAttribute('aria-valuetext'), 'Low')
    assert.equal(slider.style.getPropertyValue('--damping-fill'), '#448dff')
  } finally {
    await view.unmount()
  }
})

test('particle elements stay mounted and only their visible subset changes with the level', async () => {
  const view = await setup(2)
  try {
    const slider = sliderIn(view.container)
    const before = [...view.container.querySelectorAll<HTMLElement>('.damping-particle')]
    assert.equal(before.length, 22)
    await press(slider, 'ArrowLeft')
    const after = [...view.container.querySelectorAll<HTMLElement>('.damping-particle')]
    assert.equal(after.length, 22)
    for (const [index, node] of before.entries()) assert.equal(after[index], node)
    assert.equal(visibleParticles(view.container).length, particleCountFor(0.5, 22))
  } finally {
    await view.unmount()
  }
})

test('reduced motion snaps the slider position without a GSAP tween', async () => {
  const restore = stubMatchMedia(true)
  const view = await setup(2)
  try {
    const slider = sliderIn(view.container)
    const particle = view.container.querySelector<HTMLElement>('.damping-particle')
    assert.notEqual(particle, null)
    assert.equal(gsap.getTweensOf(particle as HTMLElement).length, 0)
    await press(slider, 'Home')
    assert.equal(slider.style.getPropertyValue('--damping-pos'), '0')
  } finally {
    await view.unmount()
    restore()
  }
})

test('unmounting kills the slider GSAP tweens and particle timelines', async () => {
  const view = await setup(2)
  const slider = sliderIn(view.container)
  const knob = slider.querySelector<HTMLElement>('.damping-knob') as HTMLElement
  const peak = slider.querySelector<HTMLElement>('.damping-peak-fill') as HTMLElement
  const particle = view.container.querySelector<HTMLElement>('.damping-particle') as HTMLElement
  assert.ok(gsap.getTweensOf(knob).length > 0)
  assert.ok(gsap.getTweensOf(peak).length > 0)
  assert.ok(gsap.getTweensOf(particle).length > 0)
  await view.unmount()
  assert.equal(gsap.getTweensOf(knob).length, 0)
  assert.equal(gsap.getTweensOf(peak).length, 0)
  assert.equal(gsap.getTweensOf(particle).length, 0)
})
