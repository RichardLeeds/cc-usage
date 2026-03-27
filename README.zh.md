# CC Usage — Claude Code 用量看板

**[English](./README.md) | [中文](./README.zh.md)**

> 盯着银行账户太可怕了，但至少这个看板长得好看。

一个本地 Electron 桌面应用，读取你的 Claude Code 会话数据，把它变成一份精美的、令人窒息的账单明细——让你清楚地看到自己花了多少钱，让 AI 帮你写那些你本来也能写出来的代码（只是会慢一点，痛苦一点）。

**无云端。无账号。无评判。只有冷冰冰的数字。**

![License](https://img.shields.io/badge/license-MIT-blue)
![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey)
![Built with](https://img.shields.io/badge/built%20with-Electron%20%2B%20React%20%2B%20Recharts-61dafb)

---

## 这是什么？

你用 Claude Code。Claude Code 消耗 token。Token 要花钱。你完全不知道花了多少钱。这个 app 解决最后这个问题。

它读取 Claude Code 悄悄写入 `~/.claude/projects/` 的 `.jsonl` 会话文件，给你 8 个页面的图表、表格和折线图，帮你理解自己的 token 消费习惯——以及也许重新审视一下人生选择。

---

## 功能页面

| 页面 | 干什么的 |
|------|---------|
| **Overview 总览** | "完了"页面。总花费、月度预测、Top 项目。 |
| **Daily 日历** | GitHub 风格热力图。看看哪天最高产（或者最摸鱼）。 |
| **Hourly 小时** | 发现你凌晨 2 点效率最高。或者最低。很难说。 |
| **Projects 项目** | 按花费排名。最贵的项目大概是那个你已经放弃的。 |
| **Models 模型** | Opus vs Sonnet vs Haiku 费用对比。剧透：Opus 很贵。 |
| **Sessions 会话** | 每一条会话记录，可搜索、可排序、可导出 CSV 给你的财务。 |
| **Trends 趋势** | 7/30/90 天趋势 + 7 日移动平均线。看起来非常专业。 |
| **Cache 缓存** | 缓存帮你省了多少钱。唯一让你感觉良好的页面。 |

---

## 环境要求

- **Node.js** 18+
- **npm** 8+
- **Claude Code** 已安装并至少用过一次（否则没有数据可看，这个 app 会用沉默鄙视你）
- 对财务状况有一点点模糊的责任感

---

## 安装

```bash
git clone https://github.com/RichardLeeds/cc-usage.git
cd cc-usage
npm install
npm start
```

就这些。没有 `.env` 文件。没有 API 密钥。没有让你填母亲婚前姓名的注册表单。它就像一个正常的 app，从磁盘读文件。

---

## 工作原理

Claude Code 把会话日志写到：
```
~/.claude/projects/**/*.jsonl
```

每一行是一条 JSON 记录。`assistant` 类型的记录包含 token 用量。这个 app 读取所有记录，用 Anthropic 公开的定价计算费用，然后渲染图表。

**全部本地运行。** 你的数据不会离开你的机器。我们不需要知道你花了多少钱让 Claude 帮你修 CSS。

---

## 定价表

费用按以下价格计算（每百万 token）：

| 模型 | 输入 | 输出 | 缓存写入 | 缓存读取 |
|------|------|------|----------|----------|
| claude-opus-4-6 | $15 | $75 | $18.75 | $1.50 |
| claude-sonnet-4-6 | $3 | $15 | $3.75 | $0.30 |
| claude-haiku-4-5 | $0.80 | $4 | $1.00 | $0.08 |

如果 Anthropic 改了定价导致这张表不对，这是一个很好的借口来提 PR。

---

## 打包发布

```bash
# macOS — 生成 .dmg 安装包
npm run make

# 或者只打包，不生成安装包
npm run package
```

输出在 `out/` 目录。macOS 生成 `.dmg`，Windows 生成 Squirrel 安装包，Linux 生成 `.deb` 和 `.rpm`。三个平台都支持（虽然 Linux 用户本来就会自己从源码编译，不需要说明）。

---

## 技术栈

- **Electron** — 让网页应用假装自己是桌面应用
- **React 19** — 负责 UI
- **Recharts** — 让你看起来像是懂数据分析的人
- **Tailwind CSS** — 深色主题，遮住你的羞耻
- **date-fns** — 因为 JavaScript 原生日期处理是反人类的
- **Vite** — 因为 webpack 是战争罪行

---

## 常见问题

**Q：为什么用 Electron 而不是网页应用？**
A：因为在浏览器里读 `~/.claude/` 的文件，要么需要一个本地服务器，要么需要一些非常可疑的浏览器权限。Electron 直接就能做到。

**Q：我的数据安全吗？**
A：你的数据不会离开你的机器。App 读取本地文件，在本地渲染。这个 app 发出的网络请求数量是零。

**Q：数字看起来不对。**
A：检查一下 Anthropic 是否更新了定价。或者你就是花了那么多。抱歉。

**Q：能支持其他模型吗？**
A：可以，编辑 `src/lib/pricing.ts`，就是一个字典，你能搞定的。

**Q：为什么缓存命中率这么低？**
A：因为你总是开新对话而不是继续旧的。规则不是我们定的。

---

## 贡献

欢迎 PR，尤其是：
- Anthropic 改价后更新定价表
- 支持新模型
- Bug 修复
- 让图表更有戏剧性

请不要加遥测。这个 app 的核心价值就是私密。

---

## 许可证

MIT。随便用。如果你靠这个赚了钱，考虑给自己买点好的。
