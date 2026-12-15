# VibeHub third-party license inventory

**State:** development inventory; production release is blocked until the version-specific SBOM and complete transitive license review are attached.

VibeHub's own source is MIT licensed (see the root `LICENSE`). Runtime and build dependency versions are pinned by `pnpm-lock.yaml` and `apps/desktop/src-tauri/Cargo.toml`; the production SBOM must be regenerated from the exact release commit. This summary is not a substitute for checking the license of every resolved direct and transitive component before publishing.

## Bundled font

| Component | Use | License / notice |
|---|---|---|
| Vazirmatn | Bundled Persian UI font files and the derived VibeHub Terminal Arabic fallback | SIL Open Font License 1.1; notice is included beside the font files under `apps/desktop/src/assets/fonts/OFL.txt` |

## Tool identification marks

The helper links use the [Playwright project mark](https://playwright.dev/img/playwright-logo.svg) and the [Ponytail icon](https://github.com/DietrichGebert/ponytail/blob/5def46b/assets/codex-icon.png) to identify their respective guides. Playwright's repository license is [Apache-2.0](https://github.com/microsoft/playwright/blob/main/LICENSE), and Ponytail's repository license is [MIT](https://github.com/DietrichGebert/ponytail/blob/5def46b/LICENSE). The marks identify the upstream projects.

## Private Windows runtime

The Windows Setup includes the Node.js 24.22.1 x64 executable for the RTL injectors. The build downloads the official Node.js archive, verifies its SHA-256, and includes the upstream `LICENSE` file as `NODE-LICENSE.md`. The runtime is installed privately under VibeHub and does not modify the system PATH. Confirm the exact release artifact and its complete upstream notices as part of the release SBOM review.

## Direct application dependencies

The following direct dependencies are used by the desktop frontend. The release SBOM must include their resolved versions and transitive dependencies; license metadata must be checked from the exact locked packages.

| Component | Use | License metadata |
|---|---|---|
| Tauri 2 APIs and plugins | Native IPC, opening official URLs, notifications, process relaunch, signed updates | MIT and/or Apache-2.0; verify each locked crate/package |
| React and React DOM | UI | MIT |
| React Router | Navigation | MIT |
| i18next and react-i18next | fa/en localization | MIT |
| Zod | Catalog/feed schema validation | MIT |
| Lucide React | UI icons | ISC |
| React Markdown | Bundled guides | MIT |
| Vite, Tailwind CSS, TypeScript | Frontend build | MIT; verify exact transitive packages in the SBOM |

## Explicitly not bundled

VibeHub does not bundle third-party AI coding tools, model weights, API credentials, or proprietary inference clients. Users reach a vendor's official installation route. JetBrainsMono Nerd Font is a separately licensed optional host-font recommendation and is not bundled with this desktop build.

## Release verification

For each release, generate a CycloneDX or SPDX SBOM from the exact source revision and build lockfiles, inspect all detected licenses and notices, and attach both the SBOM and this file to the public GitHub Release. An unknown or incompatible license blocks release until resolved and recorded.

## Adapted day/night switch artwork

The animated day/night switch in the top bar adapts the visual scene and motion of "interactive-day-night-toggle" by Hamzeh Ghoreyshi (https://github.com/HamzehGhoreyshi/interactive-day-night-toggle) under the MIT license. VibeHub re-implements the markup in React, scopes every style under `.vh-daynight`, and drives the state from its own theme setting; the upstream project, its build step and its GitHub star-count request are not bundled, and the switch makes no network request.

## Bundled Claude terminal RTL plugin

VibeHub bundles rtl-terminal 1.0.7 from https://github.com/MohammedSaud404/rtl-terminal at commit c0572309deeec3695c0d82e5eae0d54459422373 under MIT. Its hooks, plugin manifest, upstream LICENSE and VIBEHUB-PROVENANCE.json are distributed in apps/ClaudeRtlPlugin. The vendored bidi-js notices remain beside its source. This is a rendering extension; Claude Code itself is not bundled. No RtlTerminal fork is required for this launch path.

## GitHub Docs tutorial screenshots

GitHub's Compare & pull request and Files changed screenshots come from [Creating a pull request](https://docs.github.com/en/pull-requests/how-tos/create-pull-requests/creating-a-pull-request). GitHub Docs is licensed under [Creative Commons Attribution 4.0 International](https://creativecommons.org/licenses/by/4.0/). The bundled copies were converted from PNG to lossless WebP. The screenshot manifest records each original image URL.
