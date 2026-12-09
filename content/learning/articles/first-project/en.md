Workshop lesson · Suggested time: 45–60 minutes with practice

Build a small task list and check it in a browser. You need a coding app with a working connection, but no Git or GitHub account.

**Practice loop:** define the goal → ask the assistant → review changes → test → refine

## 1. Create a practice folder

Create a folder away from real projects and open it in your app with **Open Folder**:

```powershell
mkdir first-vibe
```

If you have not tested your model connection, open that app’s guide in VibeHub and check the connection first.

![In OpenCode Desktop, use the prompt box to describe the task and the model selector below it to choose a model.](../../../../apps/desktop/public/tutorials/screenshots/opencode-desktop.webp)

## 2. Make a specific request

```text
Build a single-file HTML page called "My tasks": a list of today's tasks,
an add button, and a strike-through for done items. Dark theme,
no external libraries.
```

Correct any unwanted assumptions. Before accepting changes, review the added or removed files and their diffs. Keep API keys and login details out of project files.

## 3. Test the result

The assistant should create `index.html`. Open it in your browser; from a terminal inside the practice folder you can run:

```powershell
start index.html
```

Check that the page opens, tasks can be added, and completed tasks strike through. If something fails, tell the assistant what happened, what you expected, and the full error message.

![The practice page running in Edge. Both tasks were added in the form, and the first is marked done.](../../../../apps/desktop/public/tutorials/screenshots/course-first-project.webp)

## 4. Try one more change

Ask for a small feature, such as a remaining-tasks counter. Review the files and test the browser again; the assistant’s explanation alone does not establish success.
