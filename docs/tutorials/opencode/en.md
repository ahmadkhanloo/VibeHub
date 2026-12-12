# OpenCode Desktop

## Install and launch
Install the desktop app from the [official website](https://opencode.ai/). Refresh its status in VibeHub; if it is not detected, choose the app executable and select OpenCode.exe. Launch the app and open your project folder inside it.


Open the model selector below the prompt and choose an available model. Start by asking for an explanation of a test file without editing it.

![The prompt composer and model selector in OpenCode Desktop on Windows.](../../../apps/desktop/public/tutorials/screenshots/opencode-desktop.webp)


## Connect a model
In v0.4.3, open the OpenCode **Custom API** tab, save an OpenAI-compatible connection with its URL, key, and model ID, and choose **Apply to OpenCode**. You can also use the setup button on a saved connection in the API notebook. Saving a reference alone does not change OpenCode. After applying, choose the model in OpenCode. The key is written as plaintext in OpenCode’s configuration and may also remain in configuration backups. Pricing and quotas depend on the provider.

## Network and troubleshooting
Refresh after a new installation. For a custom installation, choose the executable manually. Proxy routing and RTL behavior in the desktop app have not been separately verified.

## Terminal interface comparison

![Official macOS TUI example: the request is at the top, file reads in the middle, and model and Build mode at the bottom.](../../../apps/desktop/public/tutorials/screenshots/opencode-workspace.webp)
