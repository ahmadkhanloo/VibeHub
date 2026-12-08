# Cursor

Install Cursor from the [official downloads page](https://cursor.com/downloads), then refresh VibeHub. VibeHub looks for the standard Windows installation and can launch the detected executable.

## Persian RTL status

Cursor RTL is included in the VibeHub 0.3.0 development path. The bundled adapter uses a localhost DevTools connection and scopes its stylesheet to the observed chat/composer surfaces. The editor, code, diff and terminal surfaces remain LTR.

![Illustrative VS Code-style workbench view](../../../apps/desktop/public/tutorials/screenshots/antigravity-folder-trust.webp)

The renderer and Persian input path are **not verified yet** against a live Cursor build. Until that acceptance is complete, the catalog keeps RTL as unknown. Do not treat the presence of the adapter as proof that every Cursor view is correctly right-to-left.

If the RTL shortcut is available, close every Cursor window, including the tray process, and start **Cursor RTL** from the VibeHub shortcut. If the shortcut is unavailable, use normal launch and report the installed Cursor version with a renderer screenshot before changing selectors.
