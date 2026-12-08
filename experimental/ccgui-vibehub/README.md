# VibeHub Lab for CC GUI

Independent prototype. It never imports the main VibeHub application and the
bridge does not read credentials or session files. Start `node bridge.mjs`, then
install `plugin/` from CC GUI's local plugin installer.

The bridge exposes a stable health/catalog/launch contract, bounded requests and
periodic panel refresh. A failed endpoint leaves the last good panel data visible.
The plugin sends network calls through CC GUI's `ctx.bridge.invoke` permission gate
(`network:127.0.0.1:47831`) rather than reaching into Tauri or using direct fetch.
Local account metadata can be added, selected, deleted and atomically persisted.
Token/password/session fields are rejected. Each account can carry a manually
entered quota preview labelled `verified: false` and `source: manual-preview`;
the panel also has a real-quota button backed by CC GUI's `ctx.limits.get`
(`limits.read`). CC GUI owns the consent prompt and the plugin removes
token-shaped fields before rendering. Bridge quota refresh still returns
`liveQuotaUnavailable` instead of pretending that a preview is provider data.

Cursor remains `unknown` for installation and live launch/RTL acceptance still
requires a real CC GUI check. Automated Node tests cover the bridge contract and
panel cleanup; they do not claim a live CC GUI visual pass.

## Manual CC GUI check

Start `node bridge.mjs`, install `plugin/` from CC GUI's local plugin installer, and
open the **VibeHub Lab** panel. Confirm the bridge status, app cards, refresh button,
and account section render after a refresh.
