export type CacheEntry = {
  /** When the request that last touched the cache was sent (ms since epoch). */
  at: number
  ttl: '5m' | '1h'
  read: number
  written: number
  model: string
}

declare module 'claude-code' {
  interface PluginState {
    'cache-watch': {
      last: Shaped<CacheEntry | null>
      now: number
      isHidden: boolean
    }
  }
}
