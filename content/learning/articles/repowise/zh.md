# RepoWise：您的代理的存储库智能

压缩嘈杂的命令输出、对更改风险进行评分并检查代码运行状况。

## 它给你什么

三种用途：帮助理解代码和架构，在代理读取工具输出之前缩小工具输出，以及评估变更风险和代码运行状况。这些都不能取代阅读代码或运行测试。

## 设置

```bash
repowise --version
repowise status
repowise login
repowise init
repowise doctor
```

- `status` 报告每个存储库的索引状态（页数、上次索引、同步状态）。
- 如果页数为零，则所有索引支持的内容（`context`、`search`、`ask`）在 `repowise init` 运行之前不会返回任何内容。
- `init` 和其他生成命令使用该模型：使用 `repowise login` 登录并知道它花费了代币。不要随便运行。
- `doctor` 检查 wiki 设置的运行状况。

这些无需索引即可工作：`health`、`risk`、`dead-code`、`distill`、`expand`、`security`。

## 保持索引新鲜

```bash
repowise update
repowise watch
repowise hook install
repowise reindex
```

- `update` 增量刷新已更改的文件页面。
- `watch` 监控文件更改并自动更新。
- `hook install` 设置 git hook，以便提交自动同步——推荐的例程。
- `reindex`仅从现有页面重建搜索索引；它不会改进代码。

检查 `repowise --help` 以获得完整的、版本准确的命令列表；版本之间的表面会发生变化。

## 细节：压缩、扩展、询问

```bash
repowise distill npm test
repowise distill git diff
repowise expand <ref>
repowise symbol <name>
repowise context src/lib
repowise saved
```

- `distill` 运行命令并打印紧凑、可逆的渲染图；对于测试运行，它会保留失败和摘要。
- `expand <ref>` 打印 `[repowise#<ref>]` 省略标记后面的完整内容 - 压缩丢失的内容。
- `symbol` 通过实时验证的行边界读取一个符号的主体； `context` 打印文件、模块或符号的分类卡。
- `saved` 显示您已保存的令牌。
- `search` 和 `ask` 需要索引； `ask` 通过引用回答。

只要输出本身就是证据，就保留原始输出——确切的故障列表、最终数字、不可重现的行为。工具摘要并不是主要证据。

## 风险与健康

```bash
repowise health
repowise risk
repowise impacted-tests main...HEAD
```

- `health` 在没有模型或网络的情况下运行，并对每个文件的运行状况进行评分。
- `risk` 估计未提交变更的风险。
- `impacted-tests` 需要获取覆盖范围数据，并且在发布之前绝不会替换整套套件。

这些是诊断，而不是正确性证明。

## 使其成为代理循环的一部分

该工具作为例行程序的一部分而不是一次性运行获得回报：更改代码之前的 `status` 和上下文，工作时的噪声输出 `distill`，然后是 `health`/`risk` 以及之后的实际测试运行。这些规则属于项目指令文件（例如 `AGENTS.md`），因此代理每次都会读取它们。

## 下一步

[Review code with an agent](/learning/code-review) 和 [Debugging with an assistant](/learning/debugging-with-agent) 是最有帮助的地方。
