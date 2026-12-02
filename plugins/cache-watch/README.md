# cache-watch

Shows Claude Code's prompt cache status and warns before it expires.

- **Band above the prompt**: `● cache warm · 3:42 left (5m TTL · read 45.2k · wrote 1.2k)`. It is green while the cache is warm, yellow in the warning window and red once the cache has expired. A Hide button removes it.
- **Status line**: `cache 3:42`, counting down every second.
- **Toasts**: one 60 s before a 5-minute cache expires (5 min before a 1-hour cache), and another when it expires.
- **`/cache`**: prints the current status. Use `/cache hide` or `/cache show` to toggle the band.

The countdown starts from when the main loop's last model request was sent, which is also when the cache's lifetime starts. The TTL comes from the response's `ephemeral_1h_input_tokens` and `ephemeral_5m_input_tokens`. Subagent requests are ignored.
