# Qoder — 学习接口并使用免费模型津贴

英文 | [فارسی](fa.md)

## 0. 学习路径与产品选择——初学者

按顺序学习第 1-6 课； 7-8 为中间。结果：打开一个项目，识别界面，完成一个小任务，并检查成本和产出。

**Qoder IDE** 提供代码编辑器； **Qoder** 组织代理任务。他们的布局不同。阅读适合您的产品的课程。来源检查**2026年11月1日**；这是文档审查，而不是经过身份验证的帐户测试。

## 1. 安装、登录并打开项目 — 初学者

从 [official site](https://qoder.com/download) 下载您的产品并登录。创建一个包含 `hello.txt` 且文本为“Hello”的练习文件夹。

- **Qoder IDE:** 打开文件夹； Ctrl+L 在 Windows 上打开聊天。
- **Qoder:** 选择左上角的“编码”并将该文件夹添加为工作区。

检查点：确认目标文件夹并打开文件。 [IDE quick start](https://docs.qoder.com/quick-start) · [Qoder quickstart](https://docs.qoder.com/qoder/quickstart)

## 2. 认识Qoder IDE——初学者

找到文件列表、显示文件的编辑器和聊天 (Ctrl+L)。查找作曲家、历史记录、模式和模型控件。

**Ask** 无需编辑代码即可回答问题。 **Agent** 可以搜索、编辑文件和使用工具。在 Ask 中练习：“解释 hello.txt；不要更改任何内容。”检查答案是否涉及您的文件及其内容是否保持不变。 [Interface and modes](https://docs.qoder.com/user-guide/chat/overview)

## 3. 识别Qoder桌面——初学者

**Coding** 按工作区组织工作； ** 一般 ** 按文件夹。在侧边栏中找到您的任务。在composer下方，检查模型和访问权限。 **Local** 使用当前文件夹； **Worktree** 为支持的 Git 存储库制作单独的工作副本。

每次从**A 开始询问**。请求：“阅读 hello.txt 并解释它，但不要更改它。”检查选定的工作区。 [Official quickstart](https://docs.qoder.com/qoder/quickstart)

## 4. 选择免费型号并检查费用 — 初学者

打开作曲家附近的模型选择器并显式选择一个模型。在发送 ** 之前，请阅读其 ** 当前费率和免费徽章。列出的模型不一定是免费的。在此练习中避免使用“自动”，以便您的预期模型是明确的。 [IDE selector](https://docs.qoder.com/user-guide/chat/model-tier-selector) · [Qoder selector](https://docs.qoder.com/qoder/model-selector)

优惠条件、配额和截止日期发生变化；检查 [News and offers](/offers) 的当前状态。选择型号后，请重新检查您帐户的费率。调用其他模型的功能可能会产生单独的费用。 [Qwen terms](https://docs.qoder.com/events/flashoffer) · [DeepSeek terms](https://docs.qoder.com/events/deepseek-flash-free)

检查点：验证所选模型和当前速率，发送一个简短请求并检查使用情况。如果免费利率或津贴不可用，请停止。

## 5. 每日积分与免费模型 — 初学者

礼品积分是可使用的余额；符合条件的免费模特通话不会消耗其限额内的积分。检查 [Qoder's current offer](/offers) 和使用情况，了解资格、索赔时间和有效期。 [Official source](https://docs.qoder.com/events/100credits)

## 6. 做出并验证一个小改变——实用

使用IDE中的代理，或Qoder中的编码任务。重新检查型号和费率，然后请求：

> 仅将“我的第一个 Qoder 练习”行添加到 hello.txt。不更改其他文件。解释更改以及您如何检查它。

阅读实际文件并将其与您的要求进行比较。当该单行出现在目标文件中时通过。对于真实代码，也运行相关测试或构建；提交前进行审查。

## 7. 自带 API 密钥 — 中级

BYOK 遵循提供商账户的定价和限额；它不保证免费使用。在 IDE 中，打开 Qoder IDE 设置 → 型号 → + 添加，选择提供商/型号，提供您的密钥，验证，然后在聊天中选择它。 Repo Wiki 可以单独消耗 Qoder 积分。 [Custom models](https://docs.qoder.com/user-guide/chat/custom-models)

“DeepSeek 网页登录（免费模型）”属于**DeepSeek Harness**。不要安装在Qoder中；在 VibeHub 的插件和技能页面中找到它的教程。

## 8. VibeHub、RTL 和故障排除 — 中级

安装后，在VibeHub中重新扫描。请参阅 [shared RTL guide](/learning/rtl-setup) 了解常见步骤。

- ** 缺少型号：** 检查产品版本、帐户和可用型号。
- **C 扣除的积分：** 检查使用情况、津贴、实际型号、汽车和具有单独模型调用的功能。
- **登录/网络错误：** 请参阅[Qoder troubleshooting](https://docs.qoder.com/qoder/troubleshooting)。
- **RTL启动失败：**检查VibeHub的错误并请医生；在重新启动之前完全关闭已经运行的应用程序。


## 9. 在Qoder中选择自定义代理——高级

本节使用 Qoder 应用程序，而不是 Qoder IDE。打开“新建任务”，然后打开 Qoder 名称或顶部的相邻箭头。在自定义代理下选择审阅者。发送前确认执行者名称已更改为该代理。

![The executor picker on Qoder's macOS New Task page; Custom Agents are in the middle and Customize Agents is at the bottom.](../../../apps/desktop/public/tutorials/screenshots/qoder-agent-picker.webp)

如果尚不存在代理，请选择“自定义代理”，检查其用途、模型和权限，然后保存。尝试：“仅读取 hello.txt 并提出一项改进建议；不要编辑任何文件。”此屏幕截图中的中文标签是来源中的代理名称示例。代理和团队功能取决于您的版本和帐户。

[Official Qoder agent guide](https://docs.qoder.com/qoder/custom-agents)
