# OpenCode workshop

If you have not created a project, save the [starter file](/tutorials/opencode-starter.html) as index.html in first-vibe. After [your first project](/learning/first-project), repeat on your own file.

![Windows File Explorer shows the complete name of the starter file, index.html.](../../../../apps/desktop/public/tutorials/screenshots/workshop-explorer-starter.webp)

## 1. Open the project

Use **Open Folder** in [OpenCode Desktop](/app/opencode) to open `first-vibe`. Copy `index.html` to `working.html` in File Explorer as a backup. See the [setup guide](/app/opencode?tab=guide) if needed.

If the composer shows **Choose project**, open it and select **Add project**. Pick the folder containing the starter file. Compare the selected folder name with Explorer before sending a prompt.

![Add project in the OpenCode project switcher](../../../../apps/desktop/public/tutorials/screenshots/opencode-workshop-add-project.webp)

Click **Select Folder** in the Windows dialog. Check the practice folder name below the OpenCode composer.

![Select Folder button in Windows](../../../../apps/desktop/public/tutorials/screenshots/opencode-workshop-select-folder.webp)

![Practice folder name below the composer after confirmation](../../../../apps/desktop/public/tutorials/screenshots/opencode-workshop-confirmed-project.webp)

## 2. Choose a model

Use the buttons below the image to find each control. Then try it in OpenCode.

<!-- practice:model -->

![The Windows OpenCode composer with its model and mode controls](../../../../apps/desktop/public/tutorials/screenshots/opencode-workshop-composer.webp)

```text
Without changing anything, identify the project folder and explain what index.html does.
```

Compare the answer with your files. If there is no reply, check the provider and quota. Keep keys out of chat and project files. [Model setup](/learning/external-model-api)

## 3. Try the counter

Check one item. The count should drop from two to one. Uncheck it and add another item. You should see three.

<!-- practice:tasks -->

Ask for a plan before changing files.

```text
I want a remaining-task count above the list. Do not edit yet.
When should the count change and which file would you edit?
```

### Before the first permission

Start from the practice folder and compare the requested action and file with your plan. Confirm the folder and backup before asking for an edit. The buttons below only check your decision.

<!-- practice:permissions -->

![The Windows OpenCode mode menu. Choose Plan to review the plan first.](../../../../apps/desktop/public/tutorials/screenshots/opencode-workshop-plan.webp)

## 4. Build and verify

Review the plan, then switch to **Build**.

```text
Edit only index.html. Update the count on add, check and uncheck.
Reject blank and whitespace-only tasks. Preserve the layout and explain the edits.
```

Review permission requests. No installation, deletion or outside access is needed. Open index.html or refresh it and add two tasks.

![Check the first of two tasks as shown. Your new counter should read one.](../../../../apps/desktop/public/tutorials/screenshots/course-first-project.webp)

Review each edited file before approving. A minus marks an old line and a plus marks the proposed line. Ask about unrelated edits. If you stop an ongoing action, check the files again because some edits may already have landed.

<!-- practice:plan-build -->

<!-- practice:review -->

## 5. Diagnose an error

Change the amounts, predict the total, then apply the fix.

<!-- practice:expenses -->

Open the broken file in a separate folder. Try 10 and 20 and report the result.

```text
Entering 10 and 20 gives 01020 instead of 30. Explain why, fix only the calculation and suggest another test.
```

If a change fails, rename the broken file and copy your working backup to the original name. [More debugging practice](/learning/debugging-with-agent)

## 6. Independent challenge

Ask for a button to hide completed tasks. Verify that hiding and showing tasks leaves the remaining count unchanged.

### If you get stuck

<!-- practice:troubleshoot -->

### Resume tomorrow

Open the same folder and match it to File Explorer. In the previous conversation, find the last changed file and the last successful check. When starting a fresh conversation, include these four details and ask the assistant to compare them with the files before editing.

> Goal: count remaining tasks. File: index.html. Last check: add two tasks and check one off. Next step: uncheck the item and verify the counter.

When files share a name, give the relative path, such as `src/index.html`. If the assistant refers to a different file, confirm the scope before building.
