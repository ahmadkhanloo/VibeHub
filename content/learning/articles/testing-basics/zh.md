# 测试与调试

使用编程基础知识中的预算函数。将其放入 `budget.py` 并将此测试另存为 `test_budget.py`。

```python
import unittest
from budget import remaining_budget

class BudgetTests(unittest.TestCase):
    def test_examples(self):
        self.assertEqual(remaining_budget(1000, 250), 750)
        self.assertEqual(remaining_budget(1000, 1000), 0)
        self.assertEqual(remaining_budget(1000, 1200), -200)

    def test_invalid_spending(self):
        with self.assertRaises(ValueError):
            remaining_budget(1000, -1)
```

运行 `python -m unittest`。暂时将减法改为加法并确认测试失败，然后恢复功能并再次运行。对于真正的错误，捕获触发它的输入，为预期结果编写断言，重现故障，修复原因并重新运行。对于 UI 功能，还可以通过用户实际使用的屏幕尝试执行任务。

![PowerShell shows a failing assertion after subtraction was deliberately changed to addition. Compare the actual and expected values.](../../../../apps/desktop/public/tutorials/screenshots/course-test-fail.webp)

![After restoring subtraction, the same two tests run successfully and unittest reports OK.](../../../../apps/desktop/public/tutorials/screenshots/course-test-pass.webp)
