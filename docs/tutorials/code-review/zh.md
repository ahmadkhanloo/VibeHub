# 与代理一起审查代码

## 从变更到发布

本地检查→人工智能审查→安全→测试和构建→人工批准→分阶段发布→监控和回滚

## 1. 拉取请求之前

运行项目测试、类型检查和构建；保持他们的输出。使用项目命令和约定编写简短的 CLAUDE.md。然后运行Claude代码中的/code-review和/security-review。

## 2.编写审核规则

在 REVIEW.md 中，指定重要故障、敏感路径以及要跳过的内容。询问每个发现的文件、行和原因。将重复出现的问题移至规则或 lint 检查中。

## 3. 在每个拉取请求上

启用自动代码和安全审查以及 CI 检查。修复每个发现或解决它并给出原因。在 PR 描述中记录测试、风险和回滚步骤。

## 4. 将批准与风险相匹配

从严格的规则开始。需要对身份验证、计费、CI 和发布等敏感领域进行人工审核和分支机构保护。机器人无法取代所需的人工批准；新提交后重新评估批准。

## 5. 发布与监控

如果可用，请使用合并队列、功能标志和分阶段发布。保持快速回滚。将事件和恢复转化为审阅者评估案例，并跟踪其比率和审阅时间。

## 6. 保持评审趋同

三轮审查之后，退后一步并重新评估该方法。在后面的几轮中，仅审查新的更改并避免重复的发现。

## 审核提示

对于 Claude 服务，请检查账户区域资格。来自伊朗的网络限制可能需要连接解决方​​法或代理；这不会消除帐户限制。 11月1日观察到的[Anthropic regions page](https://www.anthropic.com/legal/supported-regions)显示生效日期为2026年11月12日，使用时请检查该策略是否生效。

> 根据请求和周围代码检查当前更改。通过文件、行和原因报告真实的错误、安全风险和未经测试的行为。显示测试输出并审查限制；忽略美容发现。未经我的审查，请勿合并任何更改。

[Source: Claude Code team article](https://claude.dev/blog/solving-code-review-at-anthropic/)


## 图示示例：在 Claude 代码中运行审阅者

定义范围后，要求审阅者阅读更改并报告可重现的问题。此图像显示委托和文件读取，而不是最终报告或通过的测试。

![The code-reviewer in an official Claude Code example; tool activity appears below the agent name and should be followed through to the final report.](../../../apps/desktop/public/tutorials/screenshots/claude-review-agent.webp)

[Create a bounded reviewer](/learning/claude-code-handbook) · [Official Claude Academy example](https://academy.claude.com/courses/claude-code-101/the-explore-plan-code-commit-workflow) · [Compress output and score risk with RepoWise](/learning/repowise)
