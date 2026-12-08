# 使用编码代理清洁代码

干净的代码使行为及其假设很容易找到。根据功能命名函数，在输入附近保留验证，并将业务规则与 UI 和网络调用分开。当重复是真实的并且共享功能有明确的工作时提取重复的规则。

## 向代理提供可验证的请求

> 在预算工作中，保持现有的行为。给金额解析器一个明确的名称并将其放在输入边界处。保持计算独立于表单渲染。重用现有的验证和测试。显示差异并运行有效、空白、负值和边界输入的测试。

检查每个更改的文件。询问为什么需要新的依赖或抽象。检查可读的名称、一致的错误消息以及现有的调用程序是否仍然有效。前后运行相同的测试。如果确实需要行为改变，请单独描述并添加一个示例来演示。

![In the Claude Code extension for VS Code, read the exact before-and-after diff on the left before approving the edit on the right.](../../../../apps/desktop/public/tutorials/screenshots/claude-vscode-diff.webp)
