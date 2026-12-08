# KiroCrew CLI

KiroCrew is distinct from Kiro CLI and Kiro IDE. VibeHub has not tested Kiro account or agent access from Iran. See the [official Windows guide](https://github.com/kirodotdev/KiroCrew/blob/main/docs/guides/windows-install.md) for installation and prerequisites.

Run `kirocrew token` in PowerShell. If the command is not found and KiroCrew Desktop is installed, versions with the Scripts layout can use:

```powershell
& "$env:LOCALAPPDATA\Programs\KiroCrew\resources\backend-dist\kirocrew-backend\Scripts\kirocrew.cmd" token
```

Some versions put the file in `bin` instead of `Scripts`; check your actual install location. If the gateway is not running, run the same command with `gateway` instead of `token` in a separate window and keep it open. Open the resulting local link in your browser and keep its token private. Investigate configuration warnings separately; a warning alone does not mean the command failed.

The image shows Pi as an example of a CLI tile in VibeHub.

![Example Pi CLI tile in VibeHub](../../../apps/desktop/public/tutorials/screenshots/pi-vibehub.webp)
