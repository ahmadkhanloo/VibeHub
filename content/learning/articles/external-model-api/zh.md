# 将外部模型连接到 Claude Code 或 OpenCode

从提供程序收集三个值：正确 API 协议的基本 URL、密钥或令牌以及确切的模型 ID。检查提供商的定价以及模型是否支持工具调用。仅成功的聊天回复并不能证明文件或终端工具可以正常工作。

## Claude 代码 CLI：使用 Anthropic 消息网关

选择在 `/v1/messages` 接受 Anthropic 消息请求的提供商或网关。在新的 PowerShell 窗口中，打开您的练习项目并使用您的提供商的值运行下面的示例。使用记录的基本 URL，而不附加 `/v1/messages`。

```powershell
$env:ANTHROPIC_BASE_URL = "https://gateway.example"
$key = Read-Host "Gateway key" -AsSecureString
$credential = [pscredential]::new("gateway", $key)
$env:ANTHROPIC_AUTH_TOKEN = $credential.GetNetworkCredential().Password
claude --model "provider-model-id"
```

此示例发送不记名令牌。如果提供商需要 `x-api-key`，请使用 `ANTHROPIC_API_KEY` 代替 `ANTHROPIC_AUTH_TOKEN`。仅配置网关所需的凭据。在 Claude 代码中，使用 `/status` 检查网关和凭证源。使用 `/model` 检查型号。如果提供商仅公开 OpenAI 聊天完成，请选择 OpenCode 或转换 Anthropic 消息的可信网关。

有关真实的提供商示例，请遵循 [OpenRouter’s Claude Code setup](https://openrouter.ai/docs/guides/coding-agents/claude-code-integration)。其 Claude 代码库 URL 为 `https://openrouter.ai/api`。如果您已使用 Anthropic 凭据，请按照其凭据冲突说明进行操作。此处的步骤适用于 Claude 代码 CLI。

![The PowerShell setup open in VS Code. The base URL is a placeholder, and the credential is read at runtime.](../../../../apps/desktop/public/tutorials/screenshots/course-claude-gateway.webp)

## OpenCode：连接列出的提供商或配置自定义端点

- **列出的提供商，例如OpenRouter.** 运行`/connect`，选择提供商，在OpenCode的提示中输入密钥，然后选择具有`/models`的型号。在 Desktop 中，使用提供商连接和模型选择器。
- **自定义聊天完成端点.** 将以下块合并到项目的 OpenCode 配置中。使用提供商的基本 URL（通常以 `/v1` 结尾）及其确切的型号 ID。从为您安装的版本记录的语法开始。

当前提供商配置 (`opencode.jsonc`)：

```json
{
  "$schema": "https://opencode.ai/config.json",
  "providers": {
    "external": {
      "package": "@opencode/ai/providers/openai-compatible",
      "env": ["EXTERNAL_API_KEY"],
      "settings": { "baseURL": "https://gateway.example/v1" },
      "models": { "provider-model-id": {} }
    }
  }
}
```

对于使用早期 `provider` / `npm` 语法 (`opencode.json`) 的 OpenCode 版本：

```json
{
  "$schema": "https://opencode.ai/config.json",
  "provider": {
    "external": {
      "npm": "@ai-sdk/openai-compatible",
      "options": {
        "baseURL": "https://gateway.example/v1",
        "apiKey": "{env:EXTERNAL_API_KEY}"
      },
      "models": { "provider-model-id": { "name": "External model" } }
    }
  }
}
```

**也可以跳过手动合并。** 在 VibeHub 的 API 笔记本中把同样的地址、密钥和模型保存为连接，然后在连接卡片上点击**安装到应用**。VibeHub 会把提供商条目（含密钥）写入 OpenCode 自己的配置文件并回读验证；之后 OpenCode 无需运行 VibeHub 即可使用。同一操作也会把提供商安装到 Codex 的 `config.toml`。

在启动 OpenCode 的进程中设置密钥。 CLI 示例：

```powershell
$key = Read-Host "Provider API key" -AsSecureString
$env:EXTERNAL_API_KEY = ([pscredential]::new("provider", $key)).GetNetworkCredential().Password
opencode
```

打开 `/models` 或 Desktop 的型号选择器，然后选择 `external` 下的型号。已运行的桌面实例可能需要完全关闭并从提供密钥的环境中启动。

![The custom OpenCode provider in VS Code. The file contains a sample endpoint, an environment variable name, and a model ID.](../../../../apps/desktop/public/tutorials/screenshots/course-opencode-config.webp)

![After connecting the provider, open the model selector below the OpenCode Desktop prompt.](../../../../apps/desktop/public/tutorials/screenshots/opencode-desktop.webp)

## 在项目中使用之前进行验证

1. 在一次性项目中提出一个简短的只读问题。确认所选型号并在提供商的仪表板中检查使用情况（如果可用）。
2. 要求代理读取测试文件。查看权限提示并确认它可以从文件中返回结果。然后尝试进行小的编辑并检查差异。这会检查普通聊天回复无法检查的功能。
3. 如果失败，检查状态：`401`表示检查key和header； `403`表示检查帐户或模型访问； `404`表示检查URL和型号ID； `429` 表示检查配额或速率限制。当聊天正常但工具调用失败时，请检查提供商的工具调用和流媒体支持。
4. 让真正的密钥远离项目配置、Git、屏幕截图和提示。完成后关闭示例 PowerShell 窗口。 VibeHub 的 API 笔记本可以帮助查找和测试连接。对于这些示例，应用编码工具本身中的配置。

[Claude Code gateway documentation](https://code.claude.com/docs/en/llm-gateway-connect) · [OpenCode provider documentation](https://opencode.ai/docs/providers) · [Earlier OpenCode configuration examples](https://github.com/anomalyco/opencode/blob/dev/packages/web/src/content/docs/providers.mdx)
