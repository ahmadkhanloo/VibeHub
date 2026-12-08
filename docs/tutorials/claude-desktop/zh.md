# Claude 台式机

在 VibeHub 中，打开 **Apps** 下的 **Claude Desktop** 卡，然后选择 **Guide**。如果还需要安装，在**Discover tools**下找到该卡，选择**官方下载**。安装完成后，选择**，再次查看**Apps**下的**。

## 添加API模型

1. 在 Claude 桌面中，选择 ** 帮助 → 故障排除 → 启用开发人员模式 **。应用程序重新启动后，打开 **Developer → 配置第三方 Inference**。
2. 在 **Connection** 下，为 Anthropic API 密钥选择 **Claude API**。对于网关，选择 **Gateway** 并输入网关记录的基本 URL、密钥和身份验证方案（`Bearer` 或 `x-api-key`）。输入基本 URL。 Claude 桌面附加 `/v1/messages`。
3. 在 **Models → 型号列表** 中，添加准确的型号 ID。如果网关服务于`GET /v1/models`，Claude Desktop 可以发现可识别的Claude ID。如果发现返回空列表，请手动输入路由别名的完整模型 ID。
4. 选择 ** 测试连接 **，然后选择 ** 应用更改 **。如果 Claude 提供从推理配置开始，请选择该选项。

![The Connection section of Claude Desktop’s gateway setup in Anthropic’s macOS screenshot](../../../apps/desktop/public/tutorials/screenshots/claude-desktop-inference.webp)

网关必须通过流媒体和工具使用来为 `POST /v1/messages` 提供服务。仅限 OpenAI 的 API 需要一个转换请求和响应的网关。 Anthropic 通过此路线正式支持 Claude 型号。 CLI 设置和 VibeHub 保存的 API 参考与 Claude Desktop 中配置的连接是分开的。

[In-app configuration](https://claude.com/docs/third-party/claude-desktop/in-app-configuration) · [Gateway and model requirements](https://claude.com/docs/third-party/claude-desktop/gateway#models)

## 在代码中测试模型

在测试文件夹中打开本地 **Code** 会话并选择模型。首先要求它仅回复 `API_OK`。然后将带有虚拟文本的 `probe.txt` 文件放入该文件夹中，并要求模型使用其文件工具读取该文件并返回内容。如果出现提示，请批准阅读。第一个回复检查生成。文件读取及其工具事件检查工具使用。如果您的网关有请求日志，也请检查那里的型号 ID。

如果 **Test 连接 ** 成功但会话失败，请检查模型 ID、密钥对该模型的访问权限以及对流和工具使用的网关支持。从伊朗连接时，请与模型权限和配额分开检查对已配置端点的网络访问。

## 修复 Windows 上的 Cowork 重新安装提示

如果 Cowork 显示 ** 重新安装桌面应用程序以访问 Cowork**，请打开 ** 帮助 → 故障排除 → 显示日志 ** 并检查功能检查。当 Claude 从 Squirrel 和 Cowork 等需要 MSIX 版本的安装运行时，会出现 `msix_required`。运行官方 Windows 安装程序并批准管理员 (**UAC**) 提示。

如果安装程序仍然打开旧副本，请从 Windows 部署指南下载适合您的架构的官方 **MSIX**（`x64` 或 `ARM64`）。打开 **Windows PowerShell** 和 ** 以管理员身份运行 ** 并将示例路径替换为下载文件的路径。

```powershell
Add-AppxPackage -Path 'C:\path\to\Claude.msix'
```

安装后，从“开始”或从 VibeHub 中的 **Claude Desktop** 卡打开 **Claude**。这些命令检查当前 Windows 用户和 Cowork 服务的程序包注册。

```powershell
Get-AppxPackage -Name Claude | Select-Object Name, Version, Status
Get-Service -Name CoworkVMService
```

查找状态为 `Ok` 的 `Claude` 软件包。使用 Cowork 时，检查 `Running` 服务。如果 MSIX 副本报告虚拟化或缺少 HCS 服务错误，请按照 Anthropic 的指南检查 ** 虚拟机平台 **。如果禁用，请在管理员 PowerShell 中运行 `Enable-WindowsOptionalFeature -Online -FeatureName VirtualMachinePlatform -All -NoRestart`，保存您的工作，然后使用 Windows **Restart**。

[Official download](https://claude.com/download) · [Windows installation and Cowork troubleshooting](https://support.claude.com/en/articles/12622703-deploy-claude-desktop-for-windows)

## 在 Cowork 中测试命令执行

第一个本地 Cowork 会话可以从 `downloads.claude.ai` 下载 VM 工作区。如果 ** 测试连接 ** 通过并且模型可以回复或读取文件，但命令报告工作区正在下载，请让下载完成。如果进度停止，请检查对 `downloads.claude.ai` 的网络访问。模型网关和工作区下载使用单独的端点。

下载后，要求本地 Cowork 会话在 Cowork 环境中运行 `printf 'COWORK_VM_OK\n'` 并返回其输出。检查 **Activity** 面板是否有成功的命令事件和输出 `COWORK_VM_OK`。这将验证 Cowork VM 中的 shell 是否可以运行命令。

[Execution and network access in Claude Desktop](https://claude.com/docs/third-party/claude-desktop/overview)
