# 与编码助理一起工作

规划、选择模型和检查助理工作的实用指导。

这是专门针对 Claude 代码的教育示例，而不是每个助手都可以使用的现成系统。有用的模式包括在检查证据之前失败的标准、具有新背景的单独评估员以及将工作移交给下一个会话的进度注释。其作者将其描述为来自 Claude 事件代码的示例成分；适应其他工具的想法，而不是盲目复制钩子。

## 定义完成的含义

在开始之前写下验收标准；在检查证据之前，让每一项都不完整。

![Claude Code shows the proposed plan before execution. Use this checkpoint to verify the deliverables and the order of work.](../../apps/desktop/public/tutorials/screenshots/claude-plan-review.webp)

## 一次完成一个步骤

让每一轮都专注于一件小而完整的工作。

## 检查结果与证据

检查真实的运行、屏幕截图或报告，而不是依赖代理的声明。

## 留下交接

记录更改、检查和下一步，以便下一个会话可以继续。

## 实用技巧

- 对于跨多个文件的更改，请首先编写目标和完成标准。向助理询问一个简短的计划，并在实施前进行审查。
- 对问题和小编辑使用低推理，对常规多文件工作使用中推理，对困难的设计或调试使用高推理。更高的级别会增加时间和成本。
- 更改后，读取差异和测试结果。对于跨会话的工作，在项目文件中记录当前状态、剩余任务和下一步。

## 即可使用提示

First summarize the goal and completion criteria.对于多部分工作，在实施前提出一个简短的计划并解决悬而未决的问题。将工作分成小步骤；检查每个标准的真实证据，没有证据就不要将其标记为完整。最后，在 PROGRESS.md 中记录更改、测试、剩余工作和下一步。

[Source](https://github.com/anthropics/cwc-long-running-agents)
