import { atom, read, update } from 'claude-code'
import type { Register } from 'claude-code'

import type { CacheEntry } from '../types'

const last = atom({ plugin: 'cache-watch', key: 'last' } as const, null, {
  shape: 'entry-1',
})
const clockNow = atom({ plugin: 'cache-watch', key: 'now' } as const, 0)
const isHidden = atom({ plugin: 'cache-watch', key: 'isHidden' } as const, false)

const TTL_MS = { '5m': 300_000, '1h': 3_600_000 } as const
// Warn this long before expiry.
const WARN_MS = { '5m': 60_000, '1h': 300_000 } as const

export function remainingMs(entry: CacheEntry, now: number): number {
  return entry.at + TTL_MS[entry.ttl] - now
}

export function clock(ms: number): string {
  const s = Math.max(0, Math.ceil(ms / 1000))
  const m = Math.floor(s / 60)
  return `${m}:${String(s % 60).padStart(2, '0')}`
}

function tokens(n: number): string {
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M`
  if (n >= 1000) return `${(n / 1000).toFixed(1)}k`
  return String(n)
}

function describe(entry: CacheEntry | null, now: number): string {
  if (!entry) return 'Prompt cache: no requests yet this session.'
  const left = remainingMs(entry, now)
  const state = left > 0 ? `warm, ${clock(left)} left` : `expired ${clock(-left)} ago`
  return `Prompt cache (${entry.ttl}): ${state}. Last request read ${tokens(entry.read)} and wrote ${tokens(entry.written)} cached tokens on ${entry.model}.`
}

export const register: Register = on => {
  // Which entry (by `at`) we already warned / announced expiry for.
  let warnedFor = 0
  let expiredFor = 0

  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'cache',
      description: 'Show prompt cache status (or "/cache hide" / "/cache show" for the band)',
    })

    $.clock.every(1000, async () => {
      const now = await $.clock.now()
      const entry = await read($, last)
      if (!entry) return
      const left = remainingMs(entry, now)
      const hidden = await read($, isHidden)
      // Only redraw the band while it's visible and the cache is warm or just lapsed.
      if (!hidden && left > -60_000) await update($, clockNow, () => now)

      if (left > 0) {
        $.ui.status(`cache ${clock(left)}`)
        if (left <= WARN_MS[entry.ttl] && warnedFor !== entry.at) {
          warnedFor = entry.at
          $.ui.toast(
            `Prompt cache expires in ${clock(left)}. Send a message soon to keep it warm.`,
            { timeoutMs: 10_000 },
          )
        }
      } else {
        $.ui.status('cache expired')
        if (expiredFor !== entry.at) {
          expiredFor = entry.at
          $.ui.toast('Prompt cache expired. The next message will re-write the cache at full cost.', {
            timeoutMs: 10_000,
          })
        }
      }
    })

    return next(e)
  })

  // Every model request of the main loop: note when it was sent and what it did to the cache.
  on('turn.step', async function* ($, e, next) {
    if (e.agentId) return yield* next(e)
    const at = await $.clock.now()
    const result = yield* next(e)
    const usage = result.usage
    if (!usage) return result
    const readTokens = usage.cache_read_input_tokens
    const written = usage.cache_creation_input_tokens
    if (readTokens + written === 0) return result

    await update($, last, prev => {
      let ttl: CacheEntry['ttl']
      if ((usage.ephemeral_1h_input_tokens ?? 0) > 0) ttl = '1h'
      else if ((usage.ephemeral_5m_input_tokens ?? 0) > 0) ttl = '5m'
      else ttl = prev?.ttl ?? '5m'
      return { at, ttl, read: readTokens, written, model: usage.model }
    })
    await update($, clockNow, () => at)
    const fresh = await read($, last)
    if (fresh) $.ui.status(`cache ${clock(TTL_MS[fresh.ttl])}`)

    return result
  })

  on('command.run', { command: 'cache' }, async ($, e) => {
    const arg = (e.args ?? '').trim()
    if (arg === 'hide' || arg === 'show') {
      await update($, isHidden, () => arg === 'hide')
      return { text: `Cache band ${arg === 'hide' ? 'hidden' : 'shown'}.` }
    }
    return { text: describe(await read($, last), await $.clock.now()) }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    const entry = await read($, last)
    if (e.props.hasSurvey || !entry || (await read($, isHidden))) return next(e)

    const now = Math.max(await read($, clockNow), entry.at)
    const left = remainingMs(entry, now)
    const { Box, Text, Button } = $.ui.resolve(e)
    const color = left <= 0 ? 'error' : left <= WARN_MS[entry.ttl] ? 'warning' : 'success'
    const label =
      left > 0 ? `● cache warm · ${clock(left)} left` : `○ cache expired ${clock(-left)} ago`

    return (
      <Box>
        <Text color={color}>{label}</Text>
        <Text dimColor>
          {' '}
          ({entry.ttl} TTL · read {tokens(entry.read)} · wrote {tokens(entry.written)}){' '}
        </Text>
        <Button key="hide" label="Hide" onPress={() => update($, isHidden, () => true)} />
      </Box>
    )
  })
}
