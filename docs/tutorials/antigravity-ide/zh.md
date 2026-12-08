# Antigravity 集成开发环境

## IDE、App 和 CLI 是不同的界面
此条目启动 ** 独立 Antigravity IDE 代码编辑器 **，而不是 Antigravity 应用程序或 `agy` CLI。安装或登录一个表面并不能证明另一个表面的代理有效。 VibeHub 检查 Antigravity IDE.exe 和 IDE 产品元数据。专用 RTL 适配器未经过验证。

## 安装并启动
在 [official getting-started guide](https://antigravity.google/docs/getting-started/) 中，选择 ** 对于 IDE **，然后选择 **standalone Antigravity IDE**。不要选择单独的 Antigravity 应用程序安装程序。从 [official download page](https://antigravity.google/download) 安装 Windows IDE，然后刷新 VibeHub。

通常的路径是`%LOCALAPPDATA%\Programs\Antigravity IDE\Antigravity IDE.exe`。使用“选择应用程序可执行文件”进行自定义安装。其 resources/app/product.json 必须作为健康 IDE 安装的一部分存在。在“启动”选项卡中选择一个项目文件夹。

## 伊朗：网络路由和帐户资格
伊朗缺席 [Google's availability list](https://antigravity.google/docs/faq)。代理可以修复传输故障，而无需使帐户符合资格。相关的国家/地区、年龄和帐户类型也会影响访问权限。如果 Google 记录的帐户国家/地区不正确，常见问题解答会链接到官方更正请求；请勿提交虚假信息。

2026年11月4日，**Antigravity CLI 1.5.0**下载直接返回403，但通过HTTP代理成功。 Google 登录已完成，但模型请求失败，并显示：

```text
Your current account is not eligible for Antigravity,
because it is not currently available in your location.
```

这是 CLI 帐户资格证据，而不是来自伊朗的成功 IDE 代理测试。不要将此消息视为仅端口或 DNS 问题。

## 配置网络
使用连接工具的 HTTP 或混合端口在 VibeHub 中创建 HTTP 代理配置文件，然后在连接中为 Antigravity IDE 选择它。设置将在下次启动时生效。首先自行关闭现有的 IDE windows：新窗口可能会重用未接收新环境的现有进程。

对于手动 PowerShell 测试，请将示例端口替换为您的实际侦听器：

```powershell
$env:HTTP_PROXY = 'http://127.0.0.1:10808'
$env:HTTPS_PROXY = $env:HTTP_PROXY
$env:NO_PROXY = 'localhost,127.0.0.1,::1'
& "$env:LOCALAPPDATA\Programs\Antigravity IDE\Antigravity IDE.exe"
```

登录浏览器还需要工作路由。 VibeHub 的代理测试不会为每个代理请求或帐户资格建立路由。不要禁用 TLS 验证。对于资格错误，请咨询 [Google's account FAQ](https://antigravity.google/docs/faq)。

## 在编辑器中使用另一个 API
此处尚未验证 **native Antigravity IDE 代理 ** 的任意 API 替换。不要假设 Radeon 密钥可以取代 Google 登录。单独的路由是具有 API 功能的扩展，例如集成终端中的 **Cline** 或 Claude 代码。这些是单独的助手，不会改变 Google 的本地服务或配额。

[Cline's installation guide](https://docs.cline.bot/getting-started/installing-cline) 列出了 Antigravity 支持。通过Extensions安装官方的Cline扩展。在**C线自己的设置**中，选择OpenAI Compatible并配置：

- 基本网址：`https://developer.amd.com.cn/radeon/api/v1`
- 型号 ID：当前服务 ID，例如 `Qwen3.8-Flash-Next`
- API 密钥：扩展程序安全配置中的 Radeon 密钥

[Token Factory documentation](https://amd-aim.github.io/radeon-cloud-docs/guides/token-factory/) 描述了其 OpenAI 兼容 API。此 Cline/IDE 组合尚未在此进行过现场测试；首先在一次性测试文件夹中尝试一个简短的请求。在 VibeHub 中选择 API 参考不会自动配置扩展。

## Claude IDE 终端中的代码
打开集成终端并按照 [Claude Code CLI guide](/app/claude-code?tab=guide) 中的 Radeon 设置进行操作，然后运行 `claude --model Qwen3.8-Flash-Next`。编辑器仍然是Antigravity IDE，而助手是连接到Radeon的Claude CLI。独立 CLI 文本和读取工具测试成功； IDE 的集成终端未经独立测试。

## 诊断相关层
缺少安装：检查 IDE 路径和产品元数据。浏览器登录成功，但应用程序停止：检查回调处理和应用程序路由。位置或资格错误：检查帐户资格。扩展 API 错误：检查扩展本身的基本 URL、模型 ID、密钥、配额和所选协议。


## 打开文件夹并检查信任提示

使用 README.md 和 hello.txt 创建一个新文件夹，然后使用“打开文件夹”。在资源管理器中检查其名称和文件。下图是使用本教程的一次性文件夹捕获的真实 Windows Antigravity IDE。

![Folder trust prompt in Antigravity IDE on Windows; Explorer contains only demo files. No trust or permission choice was approved during this capture.](../../../apps/desktop/public/tutorials/screenshots/antigravity-folder-trust.webp)

根据文件夹内容做出您自己的信任决定；对于此练习，无需向整个父文件夹授予信任。此图演示了打开文件夹并显示提示，帐户、模型或代理访问不成功。代理面板在本次本地运行期间未能初始化；将失败与编辑器打开区分开来。

## Antigravity 命令行

对于终端使用，请使用 [official guide](https://antigravity.google/docs/cli-getting-started) 单独安装 Antigravity CLI 并检查 `agy --version`。 IDE 不需要 CLI；来自伊朗的服务访问尚未经过测试。
