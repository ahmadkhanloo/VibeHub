# Freebuff Desktop — 英文指南

## 简介

Freebuff Desktop 是官方桌面客户端，具有与在终端中运行的 Freebuff CLI 不同的身份和启动路径。官方页面列出了 macOS（Apple Silicon 和 Intel）、Windows（64 位、ARM64 和较旧的 PC 版本）和 Linux（适用于 x86_64 和 ARM64 的 deb 和 AppImage）。

## 安装

从 [official Freebuff Desktop page](https://freebuff.com/desktop) 下载适合您的操作系统和架构的版本。 2026年11月2日，其官方Windows路线返回Freebuff-0.0.196-win-x64.exe；在运行之前检查安装程序签名。

## 第一次运行

打开官方安装程序安装的应用程序并按照其自己的登录流程进行操作。 VibeHub 不会修改已安装的应用程序文件，并且此版本的 Freebuff Desktop 不支持 RTL。

## 波斯语和劳教

尚未在已安装的副本中检查渲染器结构和消息表面。因此，VibeHub 不会将选择器或方向/字体更改注入到应用程序中。只有在观察和测试特定构建的实际渲染器后才能启用 RTL。

## Freebuff CLI 是独立的

Freebuff CLI 通过官方 `freebuff` 命令在终端中运行，并保留 VibeHub 目录 ID `freebuff`。本指南涵盖 ID 为 `freebuff-desktop` 的独立桌面产品；更改 CLI 终端输出超出了此应用程序的 RTL 范围。

## 图解安装和第一次聊天

运行官方Windows安装程序并等待进度条完成。

![Freebuff Desktop installation progress on Windows.](../../../apps/desktop/public/tutorials/screenshots/freebuff-install-progress.webp)

在代码中打开一个新聊天。使用“新建项目”选择一次性文件夹并检查是否选择了“本地”。询问“解释 README.md 而不更改它”，然后将答案与文件进行比较。

![Freebuff Desktop composer with New project and Local controls above it.](../../../apps/desktop/public/tutorials/screenshots/freebuff-new-chat.webp)
