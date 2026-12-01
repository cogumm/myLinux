# Active context — myLinux

Last updated: 2026-12-01

## Current focus

**v2.0.2 in progress** — most UX code landed on `feat/v2.0.2`; await **yavin GUI smoke**, then bump package → tag.

| Surface | State |
|---------|--------|
| **2.0** (`carcara-electron/`, package still **`2.0.1`** until cut) | Desktop-user Electron; light shell; on-demand Activity console; Ctrl+' toggle |
| **1.x** (`carcara/`) | Install/maintenance **engine** + CLI/fallback (still root) |
| **Packaging** | `.deb` + AppImage; GHA `release-deb.yml` |
| **Default branch** | `main` (feature branch: `feat/v2.0.2`) |
| **Smoke** | `smoke:software` + `smoke:elevated` (after `smoke:nopasswd-install`) |

**Next:** Owner confirms GUI on yavin → bump `package.json` → `docs/releases/2.0.2.md` already drafted → commit → annotated `v2.0.2` → GitHub Release.

## Session dump — 2026-12-01 (v2.0.2 UX)

Knowledge agents must keep:

### Privilege / entry (already landed)

- Electron / `bun run dev` runs as **desktop user**, never UID 0 for the GUI.
- `./start.sh --electron` (no sudo); accidental sudo → `drop_root_for_electron` → `SUDO_USER` + session env.
- `CARCARA_REQUIRE_ROOT` default **`0`**. Privilege only via allowlisted helper + `pkexec`.
- WSL: start.sh adds `--no-sandbox --disable-gpu --disable-dev-shm-usage` + soft GL.

### Activity console (critical UX)

| Rule | Detail |
|------|--------|
| **Sistema** | Console **always on** |
| **Software / Dotfiles / Sobre** | Console **hidden** (`stage--console-off`) until a helper `runAction` |
| After action | Sticky on that view until **navigate** |
| Manual toggle | **Ctrl+'** (also `` Ctrl+` `` fallback) |
| Implementation | **Main process** `before-input-event` + menu **Exibir** accelerator → IPC `app:toggle-console` → preload → `toggleConsole()` in `app.ts`. Do **not** rely on renderer `keydown` alone — fails under WSL/IBUS/ABNT. |
| Live stream | `helper:chunk` / `helper:status` (`elevating`) → append in console; PolicyKit hint string in locales |
| Chrome | Terminal Replay vanilla (dots, inset, copy on cmd rows, drag resize, `--console-h` in `localStorage`) |
| Colors | Light shell `--term-*` (not Dracula) |

Code: `app.ts` (`CONSOLE_DEFAULT_ON`, `consoleSticky`, `consoleHidden`), `activity-console.ts` (`setVisible`), `main.ts`, `app-menu.ts`, `preload.ts`, `styles.css` (`.stage--console-off`).

### Sobre layout

- Structure: `banner` (hero + lead) → `columns` (produto \| host) → `footer` (note + link buttons).
- Lead: full remaining width (`flex: 1`); no `max-width: …ch`.
- Columns scroll if needed; cards `overflow: visible` so facts (Licença / Repositório) are not clipped.
- Footer `flex-shrink: 0` so Ko-fi / Telegram / MIT / GitHub are never cut by the console/stage.
- Compact density (56px hero, tighter gaps) so content fits without inner panel scroll.

### Software / Sistema copy

- Software nav leading category **Todas** / **All** (search spans whole catalog).
- Sistema tile `desc.*` are **human** outcomes, not raw apt flags — keep PT/EN parity (`tile.update|fix|clean|sync.desc`).

### Linux desktop identity

- `productName` / `app.setName("Carcará")`; window/dock icon via NativeImage resized **256²** (GNOME ignores huge PNGs).

### i18n / menu

- Nested `locales/{pt,en}.json` stay shape-matched.
- Native menu: Arquivo · **Exibir** (toggle terminal) · Sobre.
- New keys: `console.toggleHint`, `native.view`, `native.toggleConsole`.

## Canonical agent how-to

| Doc | Role |
|------|------|
| `.agents/playbook/references/carcara-2.0.md` | 2.0 UI, helper, console, shortcuts, packaging, WSL, smoke |
| `design-system/carcara-2-0/pages/app-shell.md` | Rail / console visibility / brand band |
| `.agents/playbook/references/i18n.md` | Nested locales + `{version}` + rail PT\|EN |
| `docs/releases/2.0.2.md` | In-progress release notes |
| `memory-bank/TODO.md` | Inbox (yavin smoke + tag) |

## Standing notes (not backlog)

- Prefer `smoke:elevated` on WSL (polkit often has no agent/TTY).
- Never bare `sudo bun` — `secure_path` drops `~/.bun/bin`.
- PolicyKit password **cannot** appear inside the Activity console (by design) — only the awaiting-auth hint.
- If `dist/` is root-owned from an old sudo build → `EACCES`; chown or rebuild as user.
- `electron-builder.yml` under `carcara-electron/` only.
- FPM afterInstall: avoid `${LetterOnly}` macros.
- Do not commit/push/tag unless the owner asks in that message.
