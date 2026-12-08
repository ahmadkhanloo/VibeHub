工作坊课程·建议时间：30-45 分钟练习

最后，您可以将错误交给助手，质疑其假设，并自行验证修复情况。

## 准备好

调试意味着找到错误行为的原因，而不是匆忙过去。助手能够快速读取错误文本并提出路径；您通过看到正确的行为来确认最终原因。第一个项目课程中的 `first-vibe` 项目就足够了。

## 给出完整的错误

助理需要三件事：你做了什么、你期望什么、发生了什么。完整的错误文本是最重要的部分；总结错误会删除线索。

呼叫助理并填写此模式：

```text
When I press "Add", the new task is not appended to the list.
The browser console shows: [full error text]
Look at the script inside index.html and tell me the cause.
```

如果页面没有显示错误，请从浏览器控制台获取错误：按 F12 并打开“控制台”选项卡；错误是红色的。复制全文，包括行号。

![Another example of evidence to give an assistant: a terminal assertion identifies the observed result and the expected value.](../../../../apps/desktop/public/tutorials/screenshots/course-test-fail.webp)

## 不接受原因——测试一下

助理可能会做出一些猜测。猜测不是原因。要求它做出最小的改变来证明猜测，然后自己在浏览器中验证：

- 再次按下同一按钮；行为改变了吗？
- 是一件事发生了变化，还是几件无关的事情发生了变化？
- 控制台错误消失了还是出现了新错误？

如果它同时触及多个文件，请要求它恢复并保留单个更改。调试不是通过十个同时更改完成的；一个就完成了。

## 记录修复情况

当行为正确时，请助理用一句话说明问题是什么以及发生了什么变化。保留这句话作为你的下一条提交消息——Git 课程需要它。

如果修复方案没有成功并且您循环了两次，还有第三条路：让助手比较两种可能的修复方案的收益和成本，然后自己选择一个。选择权是你的，而不是助手的。

## 自己尝试一下

接受您的辅导员或您自己的故意错误：故意重命名 `index.html` 中的函数，并且不告诉助理。打开页面，阅读完整的控制台错误，将其移交并修复。检查点：错误已修复，无需再次猜测，并且您可以看到文件中的更改。

**[Next step: code review with an agent](/learning/code-review?category=workflows)**
