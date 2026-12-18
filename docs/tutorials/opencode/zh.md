# 开放代码桌面

## 安装并启动
从 [official website](https://opencode.ai/) 安装桌面应用程序。刷新其在VibeHub中的状态；如果未检测到，请选择应用程序可执行文件并选择 opencode-desktop.exe（2.5 及更早版本中为 OpenCode.exe）。启动应用程序并打开其中的项目文件夹。


打开提示下方的模型选择器并选择可用模型。首先询问测试文件的解释而不对其进行编辑。

![The prompt composer and model selector in OpenCode Desktop on Windows.](../../../apps/desktop/public/tutorials/screenshots/opencode-desktop.webp)


## 连接模型
打开 OpenCode 的“自定义 API”标签，输入提供商名称、地址和密钥，获取模型并选择一个或多个，然后选择“应用到 OpenCode”。也可在 API 连接卡片中使用设置按钮。仅保存参考不会更改 OpenCode。应用后，请在 OpenCode 中选择模型。密钥以明文写入 OpenCode 配置，配置备份也可能包含密钥。费用和配额取决于提供商。

## 网络和故障排除
新安装后刷新。对于自定义安装，请手动选择可执行文件。桌面应用程序中的代理路由和 RTL 行为尚未单独验证。

## 终端界面对比

![Official macOS TUI example: the request is at the top, file reads in the middle, and model and Build mode at the bottom.](../../../apps/desktop/public/tutorials/screenshots/opencode-workspace.webp)

### 已在 OpenCode CLI 2.6.3 中验证的命令

在练习目录中运行这些命令。先用 `opencode --version` 检查课堂电脑的版本。如果 PATH 中没有 `opencode`，请使用已安装的 CLI 可执行文件的完整路径。

| 命令 | 用途和实测结果 |
|---|---|
| `opencode models` | 列出可选的模型 ID。本次运行显示了十个模型。 |
| `opencode run --archived -- "Reply exactly WORKSHOP_OK. Do not use tools or change files."` | 默认模型返回了 `WORKSHOP_OK`，练习文件未发生变化。 |
| `opencode session list` | 在同一项目中重新打开 CLI 后找到了两个练习会话。 |
| `opencode mcp list` | 列出已识别的连接及其状态。本次运行显示 `No MCP servers configured`。 |
