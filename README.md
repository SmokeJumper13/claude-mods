# claude-mods

Mods for Claude Code.

| Mod | What it does |
| --- | --- |
| [cache-watch](plugins/cache-watch) | Shows a live countdown of the prompt cache above the prompt and in the status line, and warns before the cache expires. |

## Install

From a shell:

```bash
claude plugin marketplace add SmokeJumper13/claude-mods
claude plugin install cache-watch@claude-mods --scope user
```

Or at the prompt of a Claude Code session:

```
/plugin marketplace add SmokeJumper13/claude-mods
/plugin install cache-watch@claude-mods
```

and pick **user** scope so the mod loads in every session. Start a new session afterwards.
