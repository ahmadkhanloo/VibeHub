# Claude 代码 CLI

## 此条目推出的内容
Claude 代码在终端中运行并在项目上运行。此条目不是 Claude 桌面版。使用符合条件的 Claude 帐户或兼容 API 的凭据。连接其他型号不会将其变成 Claude 型号；功能、质量和计费取决于该提供商。

## 特征学习路径
- [Work on a project](/learning/claude-workflow)
- [Planning and permissions](/learning/claude-permissions)
- [Project instructions with CLAUDE.md](/learning/claude-memory)
- [Create and use skills](/learning/claude-skills)
- [Connect tools with MCP](/learning/claude-mcp)
- [Delegate to subagents](/learning/claude-agents)
- [Resume sessions and manage context](/learning/claude-sessions)
- [Reference code and review edits in VS Code](/learning/claude-vscode)
- [Install and manage plugins](/learning/claude-plugins)

## 安装并启动
遵循 [official Windows setup](https://code.claude.com/docs/en/setup)。官方的 PowerShell 安装程序是：

```powershell
irm https://claude.ai/install.ps1 | iex
```

打开新终端并运行 `claude --version`。如果选择 npm，请使用受支持的 Node 版本和 `npm install -g @anthropic-ai/claude-code`（如文档所述）。刷新 VibeHub 以检测本机 `.local/bin` 安装、npm 包装器或 PATH 命令。对于自定义位置，请选择 `claude.exe` 或 `claude.cmd`； Claude Desktop 可执行文件是不同的产品。在“启动”选项卡中选择一个项目以在其中打开一个终端。

对于正常帐户路径，运行`claude auth login`并完成浏览器登录。下面的 API 路由不需要 Claude 帐户，但需要有效的提供商凭据和模型访问权限。

## 伊朗和网络设置
伊朗没有出现在 [Claude access list](https://support.claude.com/en/articles/8461763-where-can-i-access-claude) 中。代理更改路由，而不是帐户资格。其他 API 提供商有自己的可用性和条款。

Claude 代码接受 HTTP/HTTPS 代理，而不是直接 SOCKS 代理。在本地代理应用程序中找到 **HTTP 或 Mixed** 端口，然后在 VibeHub 中选择 HTTP 配置文件。示例端口10808是在一台机器上测试的；它不是普遍的默认值：

```powershell
$env:HTTP_PROXY = 'http://127.0.0.1:10808'
$env:HTTPS_PROXY = $env:HTTP_PROXY
$env:NO_PROXY = 'localhost,127.0.0.1,::1'
```

浏览器登录还需要有效的浏览器路由。 VibeHub 将所选设置传递给下一个启动的进程；现有终端不采用后续变更。成功的代理握手并不是成功的模型请求。 [Network documentation](https://code.claude.com/docs/en/network-config)

## 没有 Claude 帐户的 Radeon
Radeon 提供 Anthropic 消息兼容性。对于 Claude 代码，基础是 `https://developer.amd.com.cn/radeon/api`、**，不含 `/v1`**：SDK 附加 `/v1/messages`。 OpenAI 兼容客户端改为使用 `/api/v1` 底座。 [Radeon Messages documentation](https://amd-aim.github.io/radeon-cloud-docs/api/messages/)

在运行 CLI 的同一终端中设置这些。密钥是通过隐藏提示输入的，而不是写入文件或命令历史记录中：

```powershell
$secureKey = Read-Host 'Radeon API key' -AsSecureString
$env:ANTHROPIC_API_KEY = ([pscredential]::new('api', $secureKey)).GetNetworkCredential().Password
$secureKey.Dispose()
$env:ANTHROPIC_AUTH_TOKEN = $null
$env:CLAUDE_CODE_OAUTH_TOKEN = $null
$env:ANTHROPIC_BASE_URL = 'https://developer.amd.com.cn/radeon/api'
$env:ANTHROPIC_DEFAULT_SONNET_MODEL = 'DeepSeek-V4.1-Flash'
$env:ANTHROPIC_DEFAULT_HAIKU_MODEL = 'DeepSeek-V4.1-Flash'
$env:CLAUDE_CODE_SUBAGENT_MODEL = 'DeepSeek-V4.1-Flash'
$env:MAX_THINKING_TOKENS = '0'
claude --model 'DeepSeek-V4.1-Flash'
```

关键在于该终端的进程环境及其子进程；之后关闭终端或运行 `$env:ANTHROPIC_API_KEY = $null`。 MAX_THINKING_TOKENS=0 会阻止基于预算的思维，而 Radeon 目前拒绝这种思维。从服务中获取当前模型 ID；可用性可能会发生变化。 Radeon 以点为单位计量每日使用情况； Claude 代码的估计美元金额不是 Radeon 账单。

要直接启动，请在 VibeHub 中保存连接并在 Claude 的启动面板中选择它。 VibeHub 从 Windows 凭据管理器读取其密钥，并将其仅传递给子进程。上面的隐藏提示示例是手动 CLI 配置的替代方法。

## 其他API
使用提供商的 Anthropic 兼容端点和实际型号 ID。某些网关需要 ANTHROPIC_AUTH_TOKEN 作为 Bearer 标头，其他网关则需要 ANTHROPIC_API_KEY 作为 x-api-key。避免配置冲突的凭据。单独使用 OpenAI 兼容端点是不够的。 [Gateway setup](https://code.claude.com/docs/en/llm-gateway-connect)

[Ollama](https://docs.ollama.com/integrations/claude-code) 和 [Hugging Face](https://huggingface.co/docs/inference-providers/integrations/claude-code) 记录了它们自己的集成。非Claude型号支持必须与提供商核实并进行真实测试； Anthropic 不对此提供保证。

## 测试设置和故障排除
2026年11月4日，本机Claude代码**2.1.318**、捆绑的rtl终端**1.0.7**和Radeon **DeepSeek-V4.1-Flash**通过了实时流波斯语响应、实际的读取工具往返和同一对话的继续。此流程/协议测试不建立交互式波斯语渲染。 Qwen3.8-Flash-Next 在此 Claude 版本上失败并出现 `System message must be at the beginning`。 2.1.63 的早期成功不适用于当前的插件要求。没有请求说明被删除或重新排序。

- 401：检查密钥、所需标头和提供者帐户。
- 型号错误：使用当前 Radeon 型号 ID，而不是 Claude 型号名称。
- 思维错误：禁用基于预算的思维。
- 连接错误：检查HTTP端口、监听器和运行时版本。
- 配额或 429：检查提供商的使用情况和容量。

从一个小型测试项目开始并检查工具权限。此 CLI 未验证专用 RTL 适配器。

## Claude 中的波斯语书写和 RTL
当前的启动面板使用捆绑的 rtl-terminal 插件直接在常用终端中启动 Claude。它不打开 RtlTerminal 或需要复制命令。需要 Claude 代码 >=2.1.294。

该插件列出回复并预览草稿；它无法重绘Claude的输入框。仅靠正确的预览并不能建立可接受的打字。在实际窗口中验证连接字母、ZWNJ、混合英文/数字、cursor 移动、删除、多行输入、选择、调整大小和滚动。使用 `/rtl mode` 检查活动模式，使用 `/rtl on` 启用布局。仅在诊断时比较`auto`、`claude`和`terminal`；不要假设一种模式可以修复整形。

使用 `/copy` 作为回复的原始逻辑文本。鼠标选择可以复制视觉顺序；单独测试一下。不会授予经过验证的 RTL 徽章。 RtlTerminal 仅在常用终端明显失败后才作为后备方案； Quick Input 是一个单独的编辑器，不会修复现有的 CLI 草稿。

## 使用选定的连接直接启动

在 Claude 的启动面板中选择模型连接。管理连接和测试模型打开现有连接编辑器；秘密保留在 Windows 凭证管理器中。选择网关的x-api-key或Bearer认证模式。端点必须支持 Anthropic 消息：仅进行 OpenAI 兼容测试并不能建立 Claude 兼容性。

Run in Persian 在普通终端中加载此会话的捆绑渲染插件，无需复制命令。需要 Claude 代码 >=2.1.294。运行通常使用相同的连接，无需插件。所选连接也适用于后续共享卡启动。使用现有的 Claude 配置保留 CLI 配置。

Claude 启动时无需 PowerShell 配置文件或 Oh My Posh 初始化。在 cursor、编辑和剪贴板行为通过实时终端验收之前，波斯语渲染仍处于实验阶段。


## 指挥批准

Claude 在运行工具之前可能会请求许可。这个官方示例显示了 npm test；批准一次与允许未来匹配命令不同。请参阅 [permissions lesson](/learning/claude-permissions)。

![CLI permission prompt for npm test; inspect the command and approval choices before proceeding.](../../../apps/desktop/public/tutorials/screenshots/claude-permissions.webp)
