# 使用 CLI 工具
在练习项目中打开终端。运行 `Get-Location` 以确认文件夹，并运行 `Get-ChildItem` 以查看其文件。 CLI 命令通常具有程序名称、选项（例如 `--help`）以及参数（例如文件路径）。引用包含空格的路径。在 PowerShell 中，在命令之后立即使用 `$LASTEXITCODE` 检查本机程序的退出状态。错误消息和退出代码告诉您不同的事情：请阅读两者。

![PowerShell in VS Code shows the practice folder and its Python files, followed by Claude Code’s command-line help.](../../../../apps/desktop/public/tutorials/screenshots/course-cli.webp)

## 与编码代理一起练习
以Claude代码为例。在 shell 中运行 `claude --help`，然后从练习目录运行 `claude` 以启动交互式会话。在该会话中给出指示。在允许编辑之前，要求它列出相关文件并解释现有功能。查看每个建议的文件写入或 shell 命令。退出会话返回到 PowerShell 并在那里运行 `git diff` 以检查更改。

使用另一个 CLI 重复该例程：查找其帮助、验证其工作目录、区分 shell 命令和聊天指令、尝试一项小任务并检查其输出。 Claude 代码手册解释了应用程序的特定权限和会话控制。
