# KiroCrew CLI

KiroCrew 与 Kiro CLI 和 Kiro IDE 不同。 VibeHub 尚未测试来自伊朗的 Kiro 帐户或代理访问。请参阅 [official Windows guide](https://github.com/kirodotdev/KiroCrew/blob/main/docs/guides/windows-install.md) 了解安装和先决条件。

在 PowerShell 中运行 `kirocrew token`。如果未找到该命令并且安装了 KiroCrew Desktop，则具有脚本布局的版本可以使用：

```powershell
& "$env:LOCALAPPDATA\Programs\KiroCrew\resources\backend-dist\kirocrew-backend\Scripts\kirocrew.cmd" token
```

有些版本将文件放在`bin`而不是`Scripts`中；检查您的实际安装位​​置。如果网关未运行，请在单独的窗口中使用 `gateway` 而不是 `token` 运行相同的命令，并使其保持打开状态。在浏览器中打开生成的本地链接并将其令牌保密。单独调查配置警告；单独的警告并不意味着命令失败。

该图显示 Pi 作为 VibeHub 中 CLI 磁贴的示例。

![Example Pi CLI tile in VibeHub](../../../apps/desktop/public/tutorials/screenshots/pi-vibehub.webp)
