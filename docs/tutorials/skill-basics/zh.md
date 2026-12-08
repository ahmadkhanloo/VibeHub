# 安装和管理技能和插件

## 了解格式

技能是客服人员可重复使用的工作流程指南。插件可以捆绑技能和连接的工具。编辑器扩展安装在编辑器（例如 VS Code）内，并遵循单独的路径。共享格式并不能保证每个主机都支持。

![A SKILL.md file open in an editor. Inspect the heading, description and instructions before adding a skill.](../../../apps/desktop/public/tutorials/screenshots/claude-skill-file.webp)

## 检查兼容性和访问权限

阅读源代码以了解支持的主机、版本、登录需求和工作区权限。插件可用性本身并不能保证每个 Codex 或 ChatGPT 版本都支持。互联服务也有自己的区域和帐户条款。

## 小心安装

安装前检查源文件和项目文件；检查请求的访问权限。在Codex中，使用主机的官方技能安装指南或包管理器。从编辑器的官方市场获取编辑器扩展。引导命令永远不会自动运行。

![The Discover tab in Claude Code lists plugins and shows the source next to each one.](../../../apps/desktop/public/tutorials/screenshots/claude-plugin-discover.webp)

## 使用与维护

选择适合任务的技能，并将代理指向相关文件。如果未出现，请检查 `SKILL.md` 位置、主机支持及其先决条件。配置更改后可能需要新会话。

删除项目时，仅删除其自己的文件夹或连接，并单独检查项目文件和访问。使用插件的卸载选项（如果提供）。删除插件可能不会让您退出。

![The Claude Code skills list lets you check whether the installed skill is available by name.](../../../apps/desktop/public/tutorials/screenshots/claude-skills-list.webp)
