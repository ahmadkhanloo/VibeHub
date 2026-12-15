# Python 项目结构

在编程基础课中，你写了预算函数，并在测试与调试课中验证了它。假设接下来要从文件读取支出，或添加终端命令。先确定代码和测试应该放在哪些目录。

![扁平布局与 src 布局对比。两者都把 tests 和 pyproject.toml 放在根目录，只有后一种把 budget_tracker 包放入 src。](../../../../apps/desktop/public/tutorials/diagrams/python-project-layout.webp)

## 选择布局

- **小脚本。** 当前练习可将 `budget.py` 和 `test_budget.py` 放在一起。
- **扁平布局。** 当代码增长为多个模块时，将 `budget_tracker/` 包放在根目录，测试单独放入 `tests/`。Python 可以从根目录导入该包。
- **`src/` 布局。** 如果要安装或分发该包，把它放在 `src/budget_tracker/` 有助于测试运行已安装的包。根目录的 `pyproject.toml` 保存构建配置和项目元数据。

## 用编程助手练习

复制预算练习，先让助手列出采用扁平布局所需的文件移动。把预算函数移到 `budget_tracker/budget.py`，测试移到 `tests/test_budget.py`。在包中添加空的 `__init__.py`，并在测试中使用 `from budget_tracker.budget import remaining_budget`。从根目录运行 `python -m unittest discover -s tests`，确认原有测试仍通过。如果以后添加终端命令，将输入处理放在 `cli.py`，预算计算留在 `budget.py`。
