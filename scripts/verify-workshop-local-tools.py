"""Rehearse the account-free command-line exercises in a disposable folder."""

import json
import sqlite3
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory


def run(folder, *command):
    return subprocess.check_output(command, cwd=folder, text=True, encoding="utf-8").strip()


def main():
    with TemporaryDirectory(prefix="vibehub-workshop-") as directory:
        folder = Path(directory)
        (folder / "index.html").write_text("<h1>Workshop</h1>", encoding="utf-8")
        (folder / "index.html.txt").write_text("A text file", encoding="utf-8")
        names = run(folder, "pwsh", "-NoProfile", "-Command", "Get-ChildItem -Name").splitlines()
        assert sorted(names) == ["index.html", "index.html.txt"], names

        payload = {"expenses": [10, 20]}
        (folder / "sample.json").write_text(json.dumps(payload), encoding="utf-8")
        result = run(folder, "node", "-p", "require('./sample.json').expenses.reduce((sum,n)=>sum+n,0)")
        assert result == "30", result
        print("PowerShell: distinct filenames. Node.js: sample sum = 30.")

        budget = {"budget": 1000, "spent": 250}
        (folder / "budget.json").write_text(json.dumps(budget), encoding="utf-8")
        (folder / "budget.py").write_text(
            "import json, sys\nfrom pathlib import Path\n"
            "data = json.loads(Path(sys.argv[1]).read_text(encoding='utf-8'))\n"
            "print(data['budget'] - data['spent'])\n",
            encoding="utf-8",
        )
        version = run(folder, "python", "--version")
        assert version.startswith("Python 3."), version
        remaining = run(folder, "python", "budget.py", "budget.json")
        assert remaining == "750", remaining
        print(f"Python ({version}): fictional budget file leaves 750.")

        with sqlite3.connect(":memory:") as connection:
            connection.execute("CREATE TABLE expense(amount INTEGER)")
            connection.executemany("INSERT INTO expense VALUES (?)", [(10,), (20,)])
            rows, total = connection.execute("SELECT COUNT(*), SUM(amount) FROM expense").fetchone()
            assert (rows, total) == (2, 30)
        print("Python + SQLite: two fictional rows, sum = 30.")

        run(folder, "git", "init", "--quiet")
        run(folder, "git", "add", "--", "index.html")
        staged = run(folder, "git", "diff", "--cached", "--name-only")
        assert staged == "index.html", staged
        print("Git: only index.html staged in the temporary repository.")


if __name__ == "__main__":
    main()
