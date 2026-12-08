# DeepSeek 线束 — 英文指南

## 简介
DeepSeek Harness 是 DeepSeek 代理的桌面客户端。 VibeHub 检测到它、启动它并应用 RTL。

## 免费使用
- 根据 DeepSeek 的当前条款；核实官方来源的配额。
- 检查 [official Harness repository](https://github.com/deepseek-ai/deepseek-harness) 中的代码和许可；模型访问条款与软件许可是分开的。

## 安装
从官方源安装（标准文件夹`Programs\DeepSeek Harness`）； VibeHub 搜索该路径。

## 第一次运行
**Launch with RTL** → VibeHub 打开端口 9228，确认真实的 `dsh-app://` 窗口，并激活注入。

## 代理和伊朗访问
未测试。如果连接失败，请在代理中心设置本地代理配置文件。

## RTL
已验证（实时测试2026-10-18，版本0.2.1-rc.2）。 Vazirmatn 字体是通过样式表注入的。

## 故障排除
- 应用程序在没有端口的情况下打开：完全退出并重新启动。
- 端口打开但没有 dsh 窗口：等待几秒钟； VibeHub 等待最多 30 秒，然后报告明确的错误。

## 型号选择
遵循DeepSeek服务； BYOK 在测试之前未知。

## 中级：网络登录和免费模型津贴

阅读 [Learning](/learning/dsh-deepseek-web-login) 中的 **DeepSeek 网页登录（免费模型）**。 [shared skill guide](/learning/skill-basics) 涵盖了常见的兼容性和删除步骤。 [Plugin source](https://github.com/cv-superding/dsh-deepseek-web-login)

这使用 Web 帐户津贴，而不是无限免费的官方 API 访问。文件检查日期：2026 年 11 月 1 日；安装和验证使用尚未经过测试。

## 共享 RTL 设置

请参阅 [Persian text and RTL guide](/learning/rtl-setup) 了解常见安装、启动和恢复步骤。此应用程序的验证状态保留在上面的 RTL 部分。


## 图解练习：配置 Harness 模型

打开设置 → 型号和 DeepSeek 卡。仅在设置字段中输入 API 密钥并保存。屏幕截图中的空输入并不意味着不存在保存的凭据：官方指南指出存储的密钥不会返回到界面。

![The Models page in the official Harness guide, with the DeepSeek card and Add model provider at the bottom.](../../../apps/desktop/public/tutorials/screenshots/dsh-models.webp)

对于其他服务，请打开添加模型提供程序。如果提供的目录中不存在，请选择自定义模型 API 并使用该服务的文档输入其提供商 ID、基本 URL、API 协议、凭据和模型。区分 OpenAI 聊天完成、OpenAI 响应和 Anthropic 消息。

![The official Harness Custom model API form; API protocol must match the actual service protocol.](../../../apps/desktop/public/tutorials/screenshots/dsh-custom-provider.webp)

保存后，在对话中选择模型并在一次性项目中尝试只读请求。显示配置或检测凭证不会验证连接或模型访问。这些截图来自官方 Harness Web UI 指南；您安装的桌面布局可能有所不同。

[Official model configuration guide](https://github.com/deepseek-ai/deepseek-harness/blob/master/docs/user/guide/providers.md)
