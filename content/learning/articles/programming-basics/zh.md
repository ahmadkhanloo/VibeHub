# 编程基础知识

构建一个小函数，返回每日预算中剩余的金额。写下它的投入（预算和支出）、产出（剩下的钱）和规则（负输入无效）。以整美分计算以避免四舍五入问题。

```python
def remaining_budget(budget, spending):
    if budget < 0 or spending < 0:
        raise ValueError("Amounts must be non-negative")
    return budget - spending
```

![The daily-budget function in VS Code. The condition validates the inputs; the return line calculates what remains.](../../../../apps/desktop/public/tutorials/screenshots/course-budget-code.webp)

- ** 值和类型。** 数字代表金额。表单中的文本在到达此函数之前必须进行解析和检查。
- ** 条件和错误。** 该条件拒绝无效数据。相比之下，负面结果则代表超支。
- ** 函数和循环。** 将规则保留在函数中。要获取费用列表，请使用 `sum(expenses)` 并调用该函数一次。
- **Design.** 将计算与显示它的屏幕分开。使用清晰的函数名称并处理边界处的无效输入。

尝试 `(1000, 250)`、`(1000, 1000)`、`(1000, 1200)` 和 `(1000, -1)` 的预算和支出。在运行代码之前解释每个结果。在下一个项目中，要求编码代理根据这些示例进行工作并检查其建议的更改。
