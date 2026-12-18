# OpenCode Desktop

## Install and launch
Install the desktop app from the [official website](https://opencode.ai/). Refresh its status in VibeHub; if it is not detected, choose the app executable and select opencode-desktop.exe (OpenCode.exe in older 2.5 and earlier installs). Launch the app and open your project folder inside it.


Open the model selector below the prompt and choose an available model. Start by asking for an explanation of a test file without editing it.

![The prompt composer and model selector in OpenCode Desktop on Windows.](../../../apps/desktop/public/tutorials/screenshots/opencode-desktop.webp)


## Connect a model
Configure the provider and API key in OpenCode using its documentation. Saving or selecting an API in VibeHub alone does not connect the application. Pricing and quotas depend on the provider and model.

## Network and troubleshooting
Refresh after a new installation. For a custom installation, choose the executable manually. Proxy routing and RTL behavior in the desktop app have not been separately verified.

## Terminal interface comparison

![Official macOS TUI example: the request is at the top, file reads in the middle, and model and Build mode at the bottom.](../../../apps/desktop/public/tutorials/screenshots/opencode-workspace.webp)

### Commands verified in OpenCode CLI 2.6.3

Run these commands in the practice folder. Check the classroom computer with `opencode --version` first. If `opencode` is missing from PATH, use the full path of the installed CLI executable.

| Command | Purpose and observed result |
|---|---|
| `opencode models` | Lists selectable model IDs. Ten models appeared in this run. |
| `opencode run --archived -- "Reply exactly WORKSHOP_OK. Do not use tools or change files."` | The default model returned `WORKSHOP_OK` and the practice file stayed unchanged. |
| `opencode session list` | Found two practice sessions after reopening the CLI in the same project. |
| `opencode mcp list` | Lists recognized connections and their status. This run returned `No MCP servers configured`. |
