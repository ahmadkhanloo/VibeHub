# 版本控制和发布

提交记录了一次更改。 Git 标签指向您发布的提交。发行说明告诉用户发生了什么变化以及要下载哪个版本。

如果项目遵循语义版本控制并具有稳定的公共接口，则增加兼容修复的补丁，兼容功能的次要版本，重大更改的主要版本。 1.0 以下的项目可能仍在改变其界面。 `-beta.1` 等后缀标志着预发布。

**P 在练习存储库中练习。** 查看差异并运行测试。一起更新版本参考。提交，使用 `git tag -a v0.1.0 -m "Budget exercise"` 标记该提交，并使用 `git show v0.1.0` 检查它。从标记的提交构建。编写发行说明，其中包含用户可以看到的更改、您运行的测试以及任何已知的限制。安装生成的版本并检查版本和功能，然后将其视为就绪。

![Git shows annotated tag v0.1.0 and the exact commit selected for the practice release.](../../../../apps/desktop/public/tutorials/screenshots/course-release-tag.webp)
