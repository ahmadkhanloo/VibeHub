建议时间：20-30 分钟练习

最后您可以记录两个文件版本并进行比较。

## 准备好

Git在本地记录文件历史记录； GitHub 在线托管存储库。您不需要此处的 GitHub 帐户。

安装[Git for Windows — open in browser](https://git-scm.com/install/windows)，重新打开PowerShell，然后检查安装的版本：

```powershell
git --version
```

设置您的作者姓名和电子邮件，替换示例。提交公开了这些值；全局设置也会影响其他存储库。这不会让您登录到 GitHub。

```powershell
git config --global user.name "Your Name"
```

```powershell
git config --global user.email "you@example.com"
```

## 创建练习文件夹

选择实际项目之外的位置并创建一个新文件夹：

```powershell
mkdir git-practice
```

输入：

```powershell
cd git-practice
```

在 main 上初始化存储库：

```powershell
git init -b main
```

打开文件，输入 First note，保存并关闭记事本：

```powershell
notepad notes.txt
```

## 记录第一个版本

编辑、暂存和提交是单独的步骤。暂存为下一次提交选择更改的版本。

检查状态； Notes.txt 应该不被跟踪：

```powershell
git status
```

暂存该文件：

```powershell
git add notes.txt
```

将第一个版本录制到本地；没有上传任何内容：

```powershell
git commit -m "Add first note"
```

## 比较第二个版本

重新打开文件，添加第二个注释行，然后保存：

```powershell
notepad notes.txt
```

检查添加的行。如果寻呼机打开，请按 q：

```powershell
git diff
```

![Git shows Second note as an added line. The unstaged status shows that saving the file did not stage it.](../../../../apps/desktop/public/tutorials/screenshots/course-git-diff.webp)

进行第二次更改：

```powershell
git add notes.txt
```

记录第二个版本：

```powershell
git commit -m "Add second note"
```

您应该看到两个提交：

```powershell
git log --oneline
```

比较两个录制版本：

```powershell
git diff HEAD~1 HEAD -- notes.txt
```

## 自己尝试一下

添加第三行并检查状态和差异而不提交。第三行是最新提交的吗？否：它仅存在于您的本地文件中。在下一课之前使用相同的步骤查看并提交它。 Git 不备份未提交的工作。

**[Next: lesson 2 — agent changes and GitHub](/learning/git-agent-github?category=git)**
