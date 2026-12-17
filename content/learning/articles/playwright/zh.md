# Playwright：项目的浏览器测试

测试界面在浏览器中的实际功能，而不仅仅是代码的计算内容。

## 它给你什么

Playwright 驱动浏览器：点击、键入、导航以及对文本或计算样式的断言。您需要它来实现单元测试无法看到的行为 - 例如，波斯语文本右对齐或按钮在正确的状态下被禁用。

## 安装

```bash
npm i -D @playwright/test
npx playwright install
```

如果已安装 Microsoft Edge 或 Chrome，请跳过浏览器下载并将配置指向它：

```js
export default defineConfig({
  use: { channel: 'msedge' },
});
```

## 你的第一次测试

```js
import { test, expect } from '@playwright/test';

test('the home page loads', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByRole('heading', { name: 'Start' })).toBeVisible();
});
```

```bash
npx playwright test
```

## 测试波斯语和 RTL

正确的文本并不能证明布局正确，因此还要断言方向：

```js
await expect(page.locator('.prompt')).toHaveAttribute('dir', 'rtl');
await expect(page.locator('pre')).toHaveCSS('direction', 'ltr');
```

不要依赖 `dir="auto"` 来生成内容：如果任何后代使用 `unicode-bidi: plaintext`，浏览器将停止解析它，并且波斯语会向左漂移。写一个明确的值。

不要从“第一个强字符”取方向：以英文单词、标签或项目符号开头、但任何位置含有波斯语的段落，整体必须从右到左。`plaintext` 甚至优先于明确的 `dir`，因此请为已解析的表面设置 `unicode-bidi: isolate`，并在测试中测量第一行从哪里开始（文本在框内的左右间隙），而不仅仅断言 `dir`。

## 限制

- 浏览器测试很慢；不要将它们与每一个小变化联系起来。
- 测试失败时捕获跟踪：`trace: 'retain-on-failure'`，然后是 `npx playwright show-trace`。
- 仅当测试实际运行时才报告测试通过。

## 下一步

一旦测试通过，[review code with an agent](/learning/code-review) 就会展示如何对匹配的标准进行相同的更改。
