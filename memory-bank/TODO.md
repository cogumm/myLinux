# TODO — myLinux inbox

Last updated: 2026-12-01

Unscheduled ideas (promote into active work deliberately).  
Canonical product ideas: `.agents/idea/mylinux.md`, `.agents/idea/carcara-2.0-electron.md`.  
Session dump: `memory-bank/activeContext.md`.

## Still open (summary)

| Track | Open item | Notes |
|-------|-----------|--------|
| **2.0.2** | Optional: GUI smoke on yavin | Confirm `./start.sh --electron` post-tag |
| **2.0.2** | GitHub Release publish | Tag `v2.0.2` cut; publish Release so CI attaches artifacts |

**v2.0.2 code on `main`** (package **`2.0.2`**, tag `v2.0.2`).  
Release notes: [`docs/releases/2.0.2.md`](../docs/releases/2.0.2.md).

## v2.0.2 — inbox

### Electron as desktop user (not root) — host report yavin

**Target design:**

- [x] Electron / `bun run dev` as desktop user (never UID 0 for GUI)
- [x] Privilege only on helper + `pkexec`
- [x] `start.sh` drop-root + session env; bare root errors
- [x] `CARCARA_REQUIRE_ROOT` default `0`
- [x] Package bump + tag `v2.0.2` (2026-12-01)
- [ ] Optional: owner confirms GUI on native Linux (yavin)
- [ ] Publish GitHub Release for CI artifacts

**Dev entry:** `./start.sh --electron` (no sudo).

### UX / Software / console (landed 2026-12-01)

- [x] Rail brand band ↔ `stage__head` (`--shell-head-*`)
- [x] Light shell palette + light Activity console (`--term-*`)
- [x] Terminal Replay chrome (vanilla) + resize + copy
- [x] Live helper stream + PolicyKit awaiting hint
- [x] Console **on-demand** on Software/Dotfiles/Sobre; always on Sistema
- [x] **Ctrl+'** toggle (main `before-input-event` + Exibir menu; `` Ctrl+` `` fallback)
- [x] Software **Todas/All**
- [x] Linux name **Carcará** + 256² icon
- [x] Sobre compact / full-width lead / footer not clipped
- [x] Sistema tile descriptions clarified (PT/EN)

### Other

- _(none yet — add as scoped)_

## Planned ideas (historical — done)

- [x] Wave 1–2 engine + cancel Wave 3 / Electron 2.0 (17 de Novembro de 2026)
- [x] Carcará 2.0 alpha UI + Zod + Dotfiles + license + i18n + sync-time (17 de Novembro de 2026)
- [x] Package `.deb` + AppImage + Release CI; `{version}` in locales (17 de Novembro de 2026)
- [x] **v2.0.1** Waves A–C catalog + Software UX (search/badges/pager/Sobre health) (17 de Novembro de 2026)
- [x] Software smoke harness + `--live-core` / `--live-extended` + `smoke:elevated` (17 de Novembro de 2026)

## Carcará 1.x / 2.0 (v2.0.1 closed)

All checklist items for 1.x engine + 2.0 alpha through v2.0.1 packaging/smoke are **done**.  
Detail: `memory-bank/progress.md`, `docs/releases/2.0.1.md`, playbook `carcara-2.0.md`.

### Smoke (operator)

```bash
cd carcara-electron
bun run smoke:software
bun run smoke:nopasswd-install          # one-time
bun run smoke:elevated -- --live-safe
bun run smoke:elevated -- --live-extended
```

### Explicitly out of v2.0.1 (still not goals unless re-opened)

- Snap Store mirror / install-everything
- LAMP PHP5 / RVM / Atom / dead PPAs from `old/`
- Popcorn, Skype i386, Docky, Ubuntu-Tweak, tutum Docker helpers
- Archive tools / GIMP / Slack / Signal / `gh` — only if promoted into a future TODO section

## Agent skills (skills.sh)

| Status | Skill | Path |
|--------|--------|------|
| Done | `shellcheck-configuration` | `.agents/skills/shellcheck-configuration` |
| Done | `ui-ux-pro-max` | `.agents/skills/ui-ux-pro-max` |
| Done | `bash-scripting` | `.agents/skills/bash-scripting` |
| Done | `debian-linux-triage` | `.agents/skills/debian-linux-triage` |

Playbook stays canonical: `.agents/playbook/`. Usage: `.agents/skills/README.md`.
