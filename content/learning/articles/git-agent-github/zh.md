建议时间：25-35 分钟练习

最后，您可以查看助理更改、在分支上提交并将它们发送到 GitHub。

## 与代理商进行本地工作

继续在练习文件夹中。检查起始状态并在新工作之前分别审查和提交早期编辑：

```powershell
git status
```

创建独立的实践分支：

```powershell
git switch -c practice/agent-note
```

验证当前分支是practice/agent-note：

```powershell
git branch --show-current
```

您自己或与助手一起向notes.txt 添加解释行。阅读差异并在编辑器中检查文件；在实际项目中运行相关测试：

```powershell
git diff
```

![PowerShell shows the practice branch name and the one-line change before staging.](../../../../apps/desktop/public/tutorials/screenshots/course-git-branch.webp)

仅暂存已审阅的文件：

```powershell
git add notes.txt
```

准确检查提交将包含的内容：

```powershell
git diff --staged
```

提交特定消息：

```powershell
git commit -m "Clarify practice notes"
```

助理请求示例：

> 进行所请求的更改，解释原因，报告检查并准备差异以供审核。仅当我要求时才承诺或推动。

`.gitignore` 文件列出了要忽略的未跟踪文件，例如 `.env`；它不会删除以前跟踪的文件或历史记录。不要提交密码或密钥。

## 在 GitHub 上发送和协作

在 GitHub 上创建一个名为 git-practice 的空测试存储库，无需 README 或其他初始文件。关注[official authentication guidance — open in browser](https://docs.github.com/en/authentication/keeping-your-account-and-data-secure/about-authentication-to-github)； Git 作者设置不会让您登录。

将 URL 替换为您的存储库 URL；这会添加一个名为 origin 的目的地：

```powershell
git remote add origin https://github.com/YOUR-USERNAME/git-practice.git
```

发送前检查目的地：

```powershell
git remote -v
```

发布基础分支：

```powershell
git push -u origin main
```

发布实践分支； -u 设置其上游跟踪关系：

```powershell
git push -u origin practice/agent-note
```

获取下载远程历史记录；拉取下载并将其集成到当前分支中； Push 发送本地提交。在拉取之前检查本地更改；整合可能会产生冲突。

在 GitHub 上，打开从practice/agent-note 到 main 的 Pull 请求，检查差异，然后在检查后合并。 [Code review](/learning/code-review) 是可选的进一步阅读。

GitHub AI插件是账户授权连接；它不会取代 Git 或审查更改。

![After pushing a branch, use Compare & pull request on GitHub to begin a pull request.](../../../../apps/desktop/public/tutorials/screenshots/course-github-compare.webp)

![Official GitHub example. Open Files changed to review the changes the branch introduces.](../../../../apps/desktop/public/tutorials/screenshots/course-github.webp)

## 当出现问题时

- 意外暂存文件：`git restore --staged notes.txt` 保留编辑。
- 不需要的本地编辑：首先检查差异。 `git restore notes.txt` 放弃对该文件的未提交编辑；仅当您想丢弃它们时才使用它。
- 错误的发布提交：`git revert HEAD` 创建补偿提交；首先确认 HEAD 是预期的提交。保存并在打开时关闭提交消息编辑器。
- 冲突：停止并检查状态和冲突文件。在接受任何事情之前先了解这两种变化；请参阅下一课的故障排除资源。

**[Extra practice: Git exercises and resources](/learning/git-practice-resources?category=git)**

[Previous lesson](/learning/git-first-commit?category=git)
