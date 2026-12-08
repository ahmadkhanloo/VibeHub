# 界面设计基础

绘制一份预算表格，其中包含两个带标签的输入、一个计算按钮和一个用于显示结果的空间。将标签放在其字段旁边并标记货币或单位。使主要动作易于找到。

![The starting state in Edge has two labeled fields and one main action.](../../../../apps/desktop/public/tutorials/screenshots/course-design-initial.webp)

1. ** 设计状态。** 绘制初始屏幕、有效结果和失败提交。当支出为负数时，请在该字段旁边解释问题并保留用户输入的值。

   ![A valid submission in Edge. The labels include the unit and the result appears below Calculate.](../../../../apps/desktop/public/tutorials/screenshots/course-design-result.webp)

   ![Submitting negative spending shows a message next to the field and keeps both values visible.](../../../../apps/desktop/public/tutorials/screenshots/course-design-error.webp)

2. ** 检查读取顺序。** 从上到下读取屏幕。即使没有颜色或图标，标题和标签也应该有意义。
3. ** 检查交互。** 使用 Tab 按可预测的顺序访问每个控件并确保焦点可见。尝试使用窄窗口和长翻译标签。如果界面是波斯语，请检查标签是否遵循页面方向，并且代码示例是否保持从左到右。

将草图和三个场景交给编码代理。将其结果与草图进行比较，然后写下一项可以在浏览器中验证的改进。
