工作坊课程 · 建议时间：练习 45–60 分钟

制作一个简单的任务清单并在浏览器中检查。你需要一个连接正常的编程应用，无需 Git 或 GitHub 账号。

**练习流程：** 确定目标 → 请求助手 → 检查更改 → 测试结果 → 改进

## 1. 创建练习文件夹

在真实项目之外创建文件夹，并在应用中用 **Open Folder** 打开：

```powershell
mkdir first-vibe
```

如果还没有测试模型连接，请先在 VibeHub 中阅读该应用的指南并检查连接。

![在 OpenCode Desktop 的输入框中描述任务，并用下方的选择器选择模型。](../../../../apps/desktop/public/tutorials/screenshots/opencode-desktop.webp)

## 2. 提出明确请求

示例请求：创建名为“我的任务”的单文件页面，包含今日任务列表、添加按钮和完成标记；使用深色主题，不使用外部库。

```text
Build a single-file HTML page called "My tasks": a list of today's tasks,
an add button, and a strike-through for done items. Dark theme,
no external libraries.
```

纠正不符合要求的假设。接受更改前，检查新增或删除的文件及其差异；不要将 API 密钥或登录信息放入项目文件。

## 3. 测试结果

助手应创建 `index.html`。在浏览器中打开它；也可以在练习文件夹的终端运行：

```powershell
start index.html
```

检查页面能否打开、添加任务和为已完成任务添加删除线。如果出错，向助手说明实际结果、预期结果和完整错误信息。

![练习页面在 Edge 中运行：表单添加了两个任务，第一个已标记完成。](../../../../apps/desktop/public/tutorials/screenshots/course-first-project.webp)

## 4. 再试一次修改

请求一个小功能，例如剩余任务计数器。再次检查文件并在浏览器中测试；助手的说明本身不能证明成功。
