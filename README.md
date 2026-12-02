# claude-mods

Mods for Claude Code.

| Mod | What it does |
| --- | --- |
| [cache-watch](plugins/cache-watch) | Shows a live countdown of the prompt cache above the prompt and in the status line, and warns before the cache expires. |

## Install

At the prompt of a Claude Code session:

```
/plugin install cache-watch --marketplace SmokeJumper13/claude-mods
```

Answer `y` to add the marketplace, then pick **user** scope so the mod loads in every session.

From a shell:

```bash
claude plugin install cache-watch --marketplace SmokeJumper13/claude-mods
```
