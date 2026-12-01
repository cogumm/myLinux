# Product context — myLinux

Last updated: 2026-12-01

## Users

Primary: Gabriel (CoGUMm) on Ubuntu/Debian-family machines and WSL2.  
Secondary: anyone who clones the MIT repo and accepts root risk.

## Journeys

### A — Maintain system (Carcará 1.x)

1. `./start.sh --terminal` or `cd carcara && sudo bash startApp.sh`
2. Deps script ensures yad/curl/snap (and optional flatpak)
3. Zenity **license** checkbox Continuar
4. Main menu: update, install software, fix, clean, **Dotfiles**, Sair (i18n via `CARCARA_LANG`)
5. Yad shows progress; terminal shows apt detail; root scripts use `carcara_confirm` auto-yes

### B — Maintain / install via Carcará 2.0

1. `./start.sh --electron` (dev needs Bun; **desktop user**, no sudo) **or** install `carcara_*.deb` and run `carcara` (pkexec wrapper; **no Bun at runtime**)
2. License gate (same terms as 1.x) — checkbox Continuar or Sair
3. Rail: **Sistema** · **Software** · **Dotfiles** · **Sobre** + **PT|EN** + version pill (`package.json`)
4. Confirm dialog → helper → Activity console (light Terminal Replay; live stream)
5. Console: always on **Sistema**; hidden on Software/Dotfiles/Sobre until an action; **Ctrl+'** toggles (or Exibir menu)
6. Engine is still 1.x backends; UI never invents package policy
7. Releases: GitHub Release tag `vX.Y.Z` → CI attaches amd64 `.deb` + AppImage

### C — Install curated apps (either UI)

**Shipped today:** Wave 2 + **A–C** — see `.agents/idea/softwares.md` (office, passwords, Proton/Nord, Node toolchain, presets, …).  
**v2.0.2:** cut on `main`. Optional backlog: yavin GUI confirm + GitHub Release publish — see `memory-bank/TODO.md`.  
Policy: apt → Flatpak → Snap; vendor deb/AppImage/zip helpers (no curl\|bash).

### D — Apply dotfiles

1. Carcará 1.x menu **Dotfiles** or 2.0 rail **Dotfiles**, or CLI `cd dotfiles && ./apply.sh --dry-run --all`
2. Backups as `*.bak`; always as `$SUDO_USER` / your user — see `docs/dotfiles.md`

### E — WSL cleanup

1. `./cleanup-zone-identifiers.sh [dir] [--force]`
2. Removes Windows ADS leftover `*:Zone.Identifier` files

## UX principles

- Nested i18n (`locales/*.json`); verbs consistent across 1.x/2.0; rail language switch for speed
- Software catalog **paginated** (6/page) as the list grows
- License gate every launch (1.x Zenity / 2.0 license-gate) — same `license` file
- Root warning + disclaimer (1.x header; 2.0 Sobre + confirms)
- Prefer confirmations before destructive clean/repair (UI dialog; no terminal y/N when already root)
- Logs remain source of truth (Atividade merges stdout/stderr in order; live IPC chunks)
- Activity console is not permanent chrome on browse-only views — appear when work runs or user toggles
- Brand-first rail (logo + Carcará + **package version** pill); window title / ready log use `{version}` from the same source
- Flat Design tokens from `ui-ux-pro-max` — light shell (runtime `styles.css`); do not freestyle a new palette without updating `design-system/carcara-2-0/`
- Tile hover = teal accent bar; orange only on confirm CTAs
- Tile descriptions speak plain language (what happens), not apt jargon alone

## Non-goals

See `.agents/idea/mylinux.md` and product rules — not a SaaS, not a full distro installer, not a Snap Store mirror.
