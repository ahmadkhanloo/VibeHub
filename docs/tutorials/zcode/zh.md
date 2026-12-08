# ZCode — 英文指南

## 简介
ZCode 是与用户帐户一起使用的 AI 编码代理/IDE。 VibeHub 发现它、启动它并注入 RTL，以便正确呈现波斯语文本。

## 免费使用
- 免费路径附带提供商定义的条款和配额；检查 [official site](https://zcode.z.ai/) 的当前状态。
- “免费”并不意味着“开源”； ZCode 应用程序不是开源的。
- 配额更改 — VibeHub 从不硬编码配额号。

## 安装
1. 从供应商处获取官方安装程序（详细信息页面上的“官方下载”按钮；它与可选的邀请链接分开）。
2. 安装后，VibeHub 会自动检测标准安装位置。
3. 您不需要 Node.js — RTL 引擎内置在 VibeHub 内。

## 第一次运行
1. 在 **My Apps** 中，单击 **Launch with RTL**。
2. VibeHub 使用本地调试端口启动应用程序并激活 RTL 注入器。
3. 运行 **Doctor** 以端到端验证 RTL 状态。

## 代理和伊朗访问
- 直接访问状态：**未测试**。如果连接失败，请在代理中心配置本地代理配置文件。
- 通过代理启动并不能保证所有应用程序流量都通过隧道传输；尊重提供商的政策。

## RTL
- 状态：**verified**（实时测试2026年10月18日，版本3.15.3）。波斯语文本右对齐；代码/航站楼 LTR。
- 如果应用程序已在运行，请完全退出它（包括系统托盘）并从 VibeHub 重新启动。

## 故障排除
- **RTL 未应用：** Doctor → 检查端口 9222 和喷油器状态。
- **端口繁忙：**在设置中选择另一个端口或关闭占用的应用程序。
- **App 在没有 RTL 的情况下启动：** 完全退出，然后通过 VibeHub 再次启动。

## 型号选择
型号和配额来自提供商； BYOK 状态为“未知”，直到在后续版本中进行测试。

## 共享 RTL 设置

请参阅 [Persian text and RTL guide](/learning/rtl-setup) 了解常见安装、启动和恢复步骤。此应用程序的验证状态保留在上面的 RTL 部分。


## 图解练习：项目、模型和请求修正

1. 选择一次性项目文件夹。检查其名称和作曲家上方的分支。对于本练习，选择更改前询问并仅请求 hello.txt 的解释。

![Official ZCode workspace: project and branch above the composer, permissions at bottom left and model at bottom right.](../../../apps/desktop/public/tutorials/screenshots/zcode-new-task.webp)

2. 打开模型名称并选择通过您的连接可用的模型。管理模型打开提供者配置。屏幕截图的模型和示例帐户限额并不描述您自己的帐户。

![The model picker and Manage models entry in an official ZCode example; this is not a live model catalog.](../../../apps/desktop/public/tutorials/screenshots/zcode-model-menu.webp)

3. 要更正最新的请求，请等待执行完成，将鼠标悬停在您自己的消息上并选择铅笔图标。再次发送之前，请修改文本或路径并检查对文件的影响。当工作正在运行或消息排队时，编辑最新轮次可能不可用。

![Official macOS example of editing a previous request; the editable composer is above the conversation.](../../../apps/desktop/public/tutorials/screenshots/zcode-review-history.webp)

[Official getting started guide](https://zcode.z.ai/en/docs/welcome) · [Model configuration](https://zcode.z.ai/en/docs/configuration) · [Edit history](https://zcode.z.ai/en/docs/edit-history)
