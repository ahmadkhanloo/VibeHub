工作坊课程·建议时间：45-60 分钟练习

最后，您可以创建一个小项目，向助手描述您想要的内容，并在浏览器中查看结果。

## 振动编码循环

描述一个小结果，给助手一个具体的例子，查看它更改的文件并亲自尝试结果。根据您观察到的情况来决定下一步的改变。对于此项目，成功意味着您可以添加任务并将其标记为完成。您决定该功能应该做什么以及结果是否准备就绪。

## 准备好

本课程不需要 Git 或 GitHub 帐户；安装一个具有良好连接的编码应用程序就足够了。如果您尚未测试模型连接，请先在 VibeHub 中打开该应用程序的指南并运行连接测试。

创建练习文件夹；远离实际项目：

```powershell
mkdir first-vibe
```

使用应用程序中的 ** 打开文件夹 ** 打开 `first-vibe`。如果应用程序在 VibeHub 中有“最近的项目”部分，您还可以在其中使用“选择项目文件夹”。

![In OpenCode Desktop, use the prompt box to describe the task and the model selector below it to choose a model.](../../../../apps/desktop/public/tutorials/screenshots/opencode-desktop.webp)

## 描述你想要什么

助手通过精确的描述做得更好。一个好的请求包含三个部分：什么、为谁、有什么限制。逐字尝试这个例子：

```text
Build a single-file HTML page called "My tasks": a list of today's tasks,
an add button, and a strike-through for done items. Dark theme,
no external libraries.
```

询问你想要什么；不要丢弃你拥有的东西。如果助理假设了您不想要的内容，请立即纠正并继续。

## 在浏览器中查看结果

助手应创建 `index.html`。在浏览器中打开它：

```powershell
start index.html
```

创意工坊检查点：页面打开，任务添加，已完成的项目被删除。如果出现故障，这是您的第一个调试练习：准确地告诉助手发生了什么以及您的期望；粘贴完整的错误文本，而不是摘要。

![The practice page running in Edge. Both tasks were added in the form, and the first is marked done.](../../../../apps/desktop/public/tutorials/screenshots/course-first-project.webp)

## 不要相信助手——验证

在继续之前，请自行检查三件事：

- 新文件仅存在于 `first-vibe` 内，不存在于其他地方。
- 助手的解释与实际情况相符；没有不明原因的添加或删除的文件。
- 任何文件中都不会出现 API 密钥或个人数据。

在研讨会上，辅导员故意打破了一个小变化，以便你们可以一起找到它。独自一人时，您也可以做同样的事情：故意更改线路，看看会发生什么，然后要求助手将其恢复。

## 自己尝试一下

添加您自己的一个小功能：剩余任务计数器或已完成任务的不同颜色。首先为自己写下该功能的一句台词，然后将其交给助手。浏览器中的结果必须与您的单行代码匹配。
