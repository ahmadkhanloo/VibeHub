# VibeHub

[Course and offline updates](content/learning/README.md) · [0.5.5 audit](docs/AUDIT_055_FA.md)

<div align="center">

[![CI](https://github.com/ahmadkhanloo/VibeHub/actions/workflows/ci.yml/badge.svg)](https://github.com/ahmadkhanloo/VibeHub/actions/workflows/ci.yml)
[![Release](https://img.shields.io/github/v/release/ahmadkhanloo/VibeHub)](https://github.com/ahmadkhanloo/VibeHub/releases)
[![License](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Platform](https://img.shields.io/badge/platform-Windows%2010%20%2F%2011-blue)
![Languages](https://img.shields.io/badge/language-fa%20%7C%20en%20%7C%20zh-orange)

**A free, open-source desktop hub for discovering, launching, and learning AI coding tools — Persian-first, with English and Simplified Chinese.**

**[Download the latest Windows installer](https://github.com/ahmadkhanloo/VibeHub/releases/latest/download/VibeHub-Setup.exe)** · [فارسی](README.fa.md) · [Release notes](https://github.com/ahmadkhanloo/VibeHub/releases/latest)

The latest stable release link excludes previews. See [all releases](https://github.com/ahmadkhanloo/VibeHub/releases) for prereleases; contributors can run `pnpm version:status` to verify the current checkout against the newest published release and `origin/main`.

<img src="docs/screenshots/vibehub-feature-illustration.png" alt="Illustration of VibeHub bringing coding tools, accounts, API connections, Persian terminal, network settings, and learning resources together" width="100%">

*Feature illustration; the screenshot below shows the application.*

<img src="docs/screenshots/home-fa-dark.png" alt="VibeHub workspace in Persian, showing installed AI coding apps with normal and RTL launch buttons" width="100%">

</div>

## What is VibeHub?

VibeHub is a companion app for people who code with AI assistants. Instead of juggling installers, terminals, and per-tool settings, VibeHub gives you one workspace to:

- **Discover and launch AI coding tools** — detect what is already installed, open it on your project folder, or focus its existing window.
- **Set up Persian text correctly** — one-click RTL launchers for supported tools, with terminal, font, and PowerShell guidance for right-to-left work.
- **Keep API choices in one notebook** — save endpoints and model IDs, test connections, and explicitly apply a saved connection to OpenCode or Codex.
- **Learn the workflow** — a bilingual (فارسی/English) learning library with topic and difficulty filters, bundled for offline reading and refreshed from a signed content feed.
- **Diagnose problems** — a built-in doctor for shell, app, and connection checks.

VibeHub does not host models, proxy traffic, or provide accounts. It separates each tool's license, free-access terms, and regional eligibility — and shows unavailable values as explicitly unavailable.

## AI connections and system tray

The **AI connections** page groups provider references and saved connections in a searchable grid. Select a provider to see its suggested API address, saved connections, and personal note; **My notes** collects notes for quick editing. Notes are stored locally as plain text; API keys are stored separately in the system credential vault. Existing custom URLs use a fallback icon when no bundled logo is available.

Choose **Try a custom URL** to list models or test a selected model before saving. Model tests send a real request and may consume quota; saving is a separate action. Model prices marked unknown have not been established as free or paid. Cloudflare Workers AI requires an account ID and uses its official model documentation instead of in-app listing. See the [connection guide](docs/tutorials/rtl-setup.en.md#ai-connections).

Open **OpenCode → Custom API** or choose **Manage OpenCode** on a saved connection to fetch, add, or remove models under a provider. **Manage Codex** saves selected models as profiles; one model is active at a time. Applying explicitly writes the API key as plaintext in the destination app’s configuration; retained backups may also contain keys. A saved API reference alone does not configure the app.

For Claude Code, use **Manage Claude Code** to add models from an Anthropic Messages-compatible API. Each is stored as a Claude account; up to 16 accounts are supported and one model is active at a time. Activation writes the key into Claude Code settings.

Connection metadata is kept in `%APPDATA%\com.ahmadkhanloo.vibehub\provider-connections.json` and keys in Windows Credential Manager for the current Windows user. Ordinary uninstall leaves app data unless you select its removal; choosing to delete app data removes the connection list, so reinstalling alone cannot restore it. This behavior is based on the installer code; a real uninstall/reinstall with saved connections has not been independently tested.

Closing the window hides VibeHub in the Windows notification area. Select its tray icon to reopen it, or choose **Quit / خروج** from the tray menu to exit completely. The tray menu also lists one **· RTL** entry for every detected app that has an RTL launcher, so a Persian-text run is one click away without reopening the window; running apps are marked with a dot. VibeHub runs as a single instance — launching it again focuses the existing window. Tray interaction in the installed beta has not yet been independently verified.

The screenshots below may show an earlier interface.

## Screenshots

| Learning library (فارسی) | Learning library (English) | API notebook (English) |
|---|---|---|
| <img src="docs/screenshots/learning-fa-dark.png" alt="Learning library in Persian with category filters and lesson list" width="100%"> | <img src="docs/screenshots/learning-en-light.png" alt="Learning library in English, light theme" width="100%"> | <img src="docs/screenshots/connections-api-en-dark.png" alt="API notebook with saved connections and provider references" width="100%"> |

## Supported apps

| App | Notes |
|---|---|
| ZCode | Launch, RTL launcher, guides |
| Qoder | Launch, RTL launcher, guides |
| DeepSeek Harness | Launch, RTL launcher, guides |
| Antigravity | Launch, RTL launcher (chat RTL experimental), guides |
| ChatGPT / Codex | Launch plus Codex CLI account management (currently Codex CLI 0.148.0) |
| OpenCode, Cursor, Claude Code, Claude Desktop, MiMo Code, Freebuff, Freebuff Desktop | Catalog entry, manual setup reference, and guides |

Automatic account switching for Codex is **off by default**, requires explicit confirmation for open desktop apps, and remains experimental and unverified on Windows.

## Two-day beginner workshop

Enable **Show learning path** in **Settings → Appearance** to show the course in the sidebar and its lessons in Ctrl+K search. Progress stays on this device.

**Prompt notebook** includes copyable templates and a local personal collection. The HTML teaching slides template includes a sample image that opens at a larger size. You can create your own prompt or save a copy of a template and edit it.

The Persian course includes an introduction, 15 numbered lessons, and six two-card project sessions. After the first installation, [course updates](content/learning/book/README.md) deliver edited lessons and files separately from the installer. Completed lessons keep their progress and carry an update marker when revised. New interactive components require an app update.

<p align="center"><img src="docs/screenshots/workshop-fa-dark.png" alt="The workshop path in Persian: eight guided steps with progress markers and links to each lesson" width="100%"></p>

The curriculum, facilitator checklist, and machine-reset routine live in the [workshop plan (فارسی)](docs/product/VibeHub_Workshop_2Day_Plan_FA.md); the lesson content is in the in-app **Learn** section and the [tutorials library](docs/tutorials/README.md).

## Windows setup

Download and run [`VibeHub-Setup.exe`](https://github.com/ahmadkhanloo/VibeHub/releases/latest/download/VibeHub-Setup.exe). The installer offers two choices:

- **Full VibeHub** — the desktop hub and bundled RTL adapters.
- **RTL launchers only** — install selected RTL shortcuts without the hub.

The setup bundles a private, checksum-verified Node.js 24.22.1 LTS runtime; it does not touch your system Node installation or PATH. Install the target tools from their official sources first, or point the RTL shortcut at a custom executable. See [RTL setup](docs/tutorials/rtl-setup.en.md) for per-app details.

**Updates:** the app checks a signed update feed only when you ask it to (Settings → Updates); nothing downloads or installs in the background. The installer itself carries no Authenticode signature; the updater archive is separately signed and verified by the app.

## Documentation

| Document | Contents |
|---|---|
| [Tutorials](docs/tutorials/README.md) | Per-app guides and general RTL, long-running, and code-review lessons (فارسی/English) |
| [Workshop plan](docs/product/VibeHub_Workshop_2Day_Plan_FA.md) | Two-day beginner curriculum and facilitator kit |
| [Content editing guide](content/learning/README.md) | How to add or edit lessons, news, and offers |
| [Release acceptance matrix](docs/validation/VibeHub_Release_Acceptance_Matrix.md) | Current test evidence per release scenario |
| [Persian master plan](docs/product/VibeHub_Final_Master_Plan_v4_FA.md) | Product direction and constraints |

## Development

Use `develop` for ongoing development and keep it up to date with `origin/main`.
`main` is protected; integrate changes through a pull request and its required
checks. Run `pnpm version:status` before starting work to check the current
checkout against the latest main and published release, including previews.

Requirements: Node.js 20+, pnpm 12.15.0, a stable Rust toolchain, and WebView2 on Windows.

```powershell
corepack pnpm install --frozen-lockfile
corepack pnpm test          # Node + core package tests
corepack pnpm check         # TypeScript checks
corepack pnpm build         # Production web build
corepack pnpm --filter @vibehub/desktop tauri dev   # Native desktop from source
corepack pnpm test:ui       # Playwright suite (starts dev servers)
```

For hacking on the UI without reinstalling, `pnpm dev:browser` serves a simulated preview at `http://127.0.0.1:1422/`; `pnpm dev:desktop` runs the real native app with hot reload. A successful web build does not validate the Tauri runtime, native adapters, or installer — those have their own gates.

To build the Windows installer:

```powershell
./scripts/prepare-windows-rtl-payload.ps1
corepack pnpm --filter @vibehub/desktop tauri build --bundles nsis
```

## Privacy and safety

- No VibeHub account, subscription, telemetry, hosted model API, or internal VPN.
- Third-party free access, licensing, and regional availability are separate properties and can change.
- Catalog and guide feeds are data; they cannot carry commands or executable code.
- Referral signup and a tool's official download route are separate, optional actions. For ZCode, the non-referral route is [zcode.z.ai](https://zcode.z.ai/).

## License

[MIT](LICENSE) © 2026 ahmadkhanloo
