# Claude 代码：完整的 CLI 手册

要使用第三方模型或网关，请参阅 [Connect an external model with an API](/learning/external-model-api) 进行设置和验证。

Claude Code 是一个命令行工具，而不是一个单独的窗口应用程序：您在项目文件夹内运行它，它与该项目的上下文一起工作，并且一切都由命令和配置文件驱动。该页面将每个主题集中在一处；每个部分都是独立的，因此请跳至您需要的部分。

## 1. 从事实际项目

在实践项目中运行 `claude`。首先要求它解释项目结构和测试命令，然后交给它一个具体的错误和修复计划，并在审查后批准更改：

> 找到空输入错误。先说明原因和方案；经我批准后，修复并运行相关测试。

![Plan mode is on at the bottom of the official sample terminal; Shift+Tab cycles modes.](../../../../apps/desktop/public/tutorials/screenshots/claude-plan-mode.webp)


![The official sample reviewing a plan before execution: the checklist on top and the approve or revise choice below.](../../../../apps/desktop/public/tutorials/screenshots/claude-plan-review.webp)

## 2. 权限和计划模式

使用 `/permissions` 检查权限并使用计划模式了解项目和设计变更。在批准命令之前，阅读其路径和效果；切勿用审查来换取广泛的许可授予。

> 阅读相关文件并提出变更计划。暂时不要编辑任何内容。

![The npm-test permission prompt; review the command and its scope before choosing Yes.](../../../../apps/desktop/public/tutorials/screenshots/claude-permissions.webp)

## 3.项目内存：CLAUDE.md

Write a short CLAUDE.md in the project root: the test command, essential rules and important paths. `/init` 起草了一份，但您必须对其进行审阅。 `/memory` 显示加载的指令。 Auto memory is Claude's own note-keeping and is not the same as explicit CLAUDE.md rules;将漫长的流程转化为技能。

```markdown
# Project instructions
- Run npm test after changing application logic.
- Keep UI strings in the existing translation files.
- Ask before adding a new dependency.
```

![A sample CLAUDE.md in VS Code: project intro, commands and coding rules in one file.](../../../../apps/desktop/public/tutorials/screenshots/claude-project-memory.webp)


![In the official sample the user asks Claude to record a project decision in CLAUDE.md; review the file itself after saving.](../../../../apps/desktop/public/tutorials/screenshots/claude-save-memory.webp)

## 4. 技能

使用名称/描述 frontmatter 和正文中的步骤创建 `.claude/skills/review-checklist/SKILL.md`。该技能仅在您显式调用时才会运行：

```markdown
---
name: review-checklist
description: Review changes against the requested behavior.
disable-model-invocation: true
---
Read the current diff. Compare it with the requested behavior.
List concrete logic errors with file references.
State which checks ran and which did not. Do not edit files.
```

使用 `/review-checklist` 调用它并根据其目标判断报告。如果技能文件夹是在会话开始后创建的，请运行 `/reload-skills`。技能在宿主模型和工具上运行；他们不提供帐户或免费模型。

![A SKILL.md file in the editor; each skill has its own folder and step text.](../../../../apps/desktop/public/tutorials/screenshots/claude-skill-file.webp)


![The sample list of available skills in Claude Code; the name and description must match your file.](../../../../apps/desktop/public/tutorials/screenshots/claude-skills-list.webp)

## 5. 将工具与 MCP 连接

Pick a server from a trusted source and match the install command with Claude's docs; check the connection with `/mcp` and start with read-only requests.切勿在请求中嵌入密钥或令牌。

```powershell
claude mcp add --transport http linear-server https://mcp.linear.app/mcp
claude mcp list
```

![Adding an HTTP server in PowerShell; take each service's URL from its own source.](../../../../apps/desktop/public/tutorials/screenshots/claude-mcp-add.webp)

实时连接并不意味着可以更改所有数据；请勿将 `connected` 与 `needs authentication` 混淆。


![The /mcp list on Windows: connected differs from needs authentication; the sample server still requires sign-in.](../../../../apps/desktop/public/tutorials/screenshots/claude-mcp-status.webp)


![Server details for the sample: connection status, tool count and the View tools, Reconnect and Disable options.](../../../../apps/desktop/public/tutorials/screenshots/claude-mcp-detail.webp)

## 6. 委托给子代理

对于有界审查任务，构建一个只读代理。 `.claude/agents/` 是项目范围的，`~/.claude/agents/` 是跨项目的个人的：

```markdown
---
name: code-quality-reviewer
description: Review project code for concrete logic errors without editing files.
tools: Read, Grep, Glob
model: inherit
---
Inspect the requested files. Report concrete logic errors with file references.
Explain the failure scenario and any uncertainty. Do not modify files.
```

交互式 `/agents` 构建器在 2.1.198 中被删除；新版本仅打印文件写入指南。在请求中提供文件范围或差异 - 只读代理无法运行 shell 命令来获取它。代理模型需要花费代币，而代理的报告本身并不能证明更改是正确的。

![Official CLI sample: delegating to a reviewer and reading files under the agent's name.](../../../../apps/desktop/public/tutorials/screenshots/claude-review-agent.webp)

## 7. 恢复会话和管理上下文

`claude --continue` 恢复上次对话，`claude --resume` 打开选取器，`/resume` 在会话内工作。使用 `/context` 查看使用情况，使用 `/compact` 进行压缩 — 列出请求中的决策和未完成的项目。 `/clear` 清空了活动对话，并且不能替代记录项目决策。


![Typing /compact in the CLI; it compresses the conversation and differs from /clear.](../../../../apps/desktop/public/tutorials/screenshots/claude-compact-command.webp)

![A Claude Code Compact summary showing the goal, technical context and file references for continuing work.](../../../../apps/desktop/public/tutorials/screenshots/claude-compact-summary.webp)

## 8. 在 VS Code 中工作

官方 VS Code 扩展与 UI 背后的引擎相同：在打开的文件中选择几行以精确引用该范围，并在接受任何编辑之前读取差异 - 绿色表示添加的文本。

![Referencing utils.py lines 2–3 in the VS Code panel; the answer is about empty input.](../../../../apps/desktop/public/tutorials/screenshots/claude-vscode-context.webp)

![A docstring proposal in the left diff with the edit approval prompt on the right.](../../../../apps/desktop/public/tutorials/screenshots/claude-vscode-diff.webp)

## 9. 插件

插件捆绑了技能、代理、挂钩和 MCP 连接；对于一个简单的个人命令，一项独立技能就足够了。打开 `/plugin`，查看源代码和内容（永远不要假设第三方存储库是官方的），选择安装范围，然后运行带有插件名称前缀的插件命令。从同一 `/plugin` 视图中禁用或删除。

![The plugin Discover tab; each entry shows its repo name.](../../../../apps/desktop/public/tutorials/screenshots/claude-plugin-discover.webp)

## 官方消息来源

- [Claude Code — common-workflows](https://code.claude.com/docs/en/common-workflows) · [permissions](https://code.claude.com/docs/en/permissions) · [memory](https://code.claude.com/docs/en/memory) · [skills](https://code.claude.com/docs/en/skills) · [mcp](https://code.claude.com/docs/en/mcp) · [sub-agents](https://code.claude.com/docs/en/sub-agents) · [vs-code](https://code.claude.com/docs/en/vs-code) · [plugins](https://code.claude.com/docs/en/plugins)
- [Claude Academy — Claude Code 101](https://academy.claude.com/courses/claude-code-101/your-first-prompt) · [Agent Skills](https://academy.claude.com/courses/introduction-to-agent-skills/creating-your-first-skill) · [Subagents](https://academy.claude.com/courses/introduction-to-subagents/creating-a-subagent)
