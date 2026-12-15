# Python project layout

You wrote the budget function in Programming fundamentals and tested it in Testing and debugging. Suppose you now want it to read expenses from a file or run as a terminal command. Decide where the code and tests belong before adding those features.

![Flat and src layouts. Both keep tests and pyproject.toml at the root. Only the src layout puts the budget_tracker package under src.](../../../../apps/desktop/public/tutorials/diagrams/python-project-layout.webp)

## Pick a layout

- **Small script.** For the exercise as it stands, `budget.py` and `test_budget.py` can stay together.
- **Flat layout.** When the code grows into several modules, put it in a `budget_tracker/` package at the root. Keep tests in `tests/`. Python can import the package from the root.
- **`src/` layout.** If the package will be installed or distributed, `src/budget_tracker/` helps your tests exercise the installed package. The root `pyproject.toml` holds build settings and project metadata.

## Try it with your coding assistant

Copy the budget exercise and ask the assistant to show the proposed file moves for a flat layout first. Move the function to `budget_tracker/budget.py` and the tests to `tests/test_budget.py`. Add an empty `__init__.py` to the package and use `from budget_tracker.budget import remaining_budget` in the test. Run `python -m unittest discover -s tests` from the root and check that the same tests pass. If you add a terminal command later, put input handling in `cli.py` and keep the calculation in `budget.py`.
