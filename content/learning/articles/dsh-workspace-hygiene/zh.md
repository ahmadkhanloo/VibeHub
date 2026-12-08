# dsh-workspace-hygiene：保持代理工作区整洁

长时间的代理任务会堆积中间文件；杂乱的工作空间意味着更多的搜索、更多的标记和更嘈杂的推理。该插件评估文件价值并提出建议；最终决定权在你手中。

## 安装

共享命令位于 [DeepSeek Harness plugins](/learning/dsh-plugins-basics) 中。对于这个插件：

```bash
dsh plugin --profile desktop add github:taoshi1999/dsh-workspace-hygiene
```

## 命令及使用

- 插件面板 — 使用当前会话的模型批量评估文件和目录；刷新按钮重新运行它。
- 建议 - 每个文件：保留（使用建议的名称和文件夹）、删除或未决定供您审阅；您接受、修改或拒绝。
- 自动模式——建议在每次对话结束时到达； `autoScan: false` 关闭定期监控。
- 代理工具`workspace_hygiene_review`——为主代理注册的唯一工具。
- 单独审查——在申请之前，独立的无头会话仅使用 `hygiene_verdict` 工具审查证据；差评就意味着回滚。

## 注释

- 基于模型的评估花费代币和配额，并针对大型工作空间批量运行；模型错误或不完整的覆盖范围会停止组织。
- 该插件的对话历史记录是在 `~/.dsh-workspace-hygiene/private` 下加密的 AES-256-GCM，并且从不存储密码；丢失密码意味着历史记录无法恢复。
- 价值评估与行动故意分开：明显无价值的文件被标记为删除，而不清楚的案件则留在您身边。在接受删除建议之前先阅读该建议。
- 有关长任务模式，请参阅 [Long-running agent tasks](/learning/long-running)。
