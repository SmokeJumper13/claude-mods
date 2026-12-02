import { expect, test } from 'claude-code/testing'

const entry = { at: 1_000_000, ttl: '5m', read: 45_200, written: 1_200, model: 'claude-opus-5-5' }

function seed(on: any, now: number) {
  on('state.get', (_: unknown, e: any) => {
    if (e.key === 'last') return { value: { value: { shape: 'entry-1', value: entry }, version: 1 } }
    if (e.key === 'now') return { value: { value: now, version: 1 } }
    return { value: { value: false, version: 1 } }
  })
}

const BAND = { plugin: 'cache-watch', component: 'AbovePrompt', props: { hasSurvey: false } } as const

test('band shows time left while warm', async ($, on) => {
  seed(on, entry.at + 60_000)
  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' } as any)
  expect((await ui.find({ type: 'Text', text: /cache warm/ }))?.text).toBe('● cache warm · 4:00 left')
  await ui.unmount()
})

test('band shows expired', async ($, on) => {
  seed(on, entry.at + 310_000)
  const ui = await $.ui.mount({ ...BAND, surface: 'desktop' } as any)
  expect((await ui.find({ type: 'Text', text: /expired/ }))?.text).toBe('○ cache expired 0:10 ago')
  await ui.unmount()
})
