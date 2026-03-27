# CC Usage — Claude Code Token Dashboard

**[English](./README.md) | [中文](./README.zh.md)**

> Because staring at your bank account is scary, but at least this dashboard is pretty.

A local Electron desktop app that reads your Claude Code session data and turns it into a beautiful, obsessive breakdown of exactly how much you've been spending on AI to write code that you could have written yourself (but slower, and with more suffering).

**No cloud. No accounts. No judgment. Just cold, hard numbers.**

![License](https://img.shields.io/badge/license-MIT-blue)
![Platform](https://img.shields.io/badge/platform-macOS%20%7C%20Windows%20%7C%20Linux-lightgrey)
![Built with](https://img.shields.io/badge/built%20with-Electron%20%2B%20React%20%2B%20Recharts-61dafb)

---

## What is this?

You use Claude Code. Claude Code uses tokens. Tokens cost money. You have no idea how much money. This app fixes that last part.

It reads the `.jsonl` session files that Claude Code quietly writes to `~/.claude/projects/` and gives you 8 pages of charts, tables, and graphs to help you understand your token consumption habits — and perhaps reconsider some of your life choices.

---

## Features

| Page | What it does |
|------|-------------|
| **Overview** | The "oh no" screen. Total spend, monthly projection, top projects. |
| **Daily** | GitHub-style heatmap. See which days you were most productive (or most procrastinating). |
| **Hourly** | Find out you do your best work at 2am. Or your worst. Hard to tell. |
| **Projects** | Ranked by cost. Your most expensive project is probably the one you abandoned. |
| **Models** | Opus vs Sonnet vs Haiku cost breakdown. Spoiler: Opus is expensive. |
| **Sessions** | Every single session, searchable, sortable, exportable to CSV for your accountant. |
| **Trends** | 7/30/90-day trends with 7-day moving average. Very professional looking. |
| **Cache** | How much money caching saved you. The one page that makes you feel good. |

---

## Requirements

- **Node.js** 18+
- **npm** 8+
- **Claude Code** installed and used at least once (otherwise there's nothing to show and this app will judge you)
- A vague sense of financial responsibility

---

## Installation

```bash
git clone https://github.com/RichardLeeds/cc-usage.git
cd cc-usage
npm install
npm start
```

That's it. No `.env` files. No API keys. No sign-up forms asking for your mother's maiden name. It just reads files off your disk like a normal app.

---

## How it works

Claude Code writes session logs to:
```
~/.claude/projects/**/*.jsonl
```

Each line is a JSON record. The `assistant` records contain token usage. This app reads all of them, calculates costs using Anthropic's published pricing, and renders charts.

**Everything runs locally.** Your data never leaves your machine. We're not in the business of knowing how much you spent asking Claude to fix your CSS.

---

## Pricing table

Costs are calculated using these rates (per million tokens):

| Model | Input | Output | Cache Write | Cache Read |
|-------|-------|--------|-------------|------------|
| claude-opus-4-6 | $15 | $75 | $18.75 | $1.50 |
| claude-sonnet-4-6 | $3 | $15 | $3.75 | $0.30 |
| claude-haiku-4-5 | $0.80 | $4 | $1.00 | $0.08 |

If Anthropic changes their pricing and this table is wrong, that's a great excuse to open a PR.

---

## Building a distributable

```bash
# macOS — builds a .dmg installer
npm run make

# Or just package without installer
npm run package
```

Output goes to `out/`. On macOS you get a `.dmg`. On Windows a Squirrel installer. On Linux `.deb` and `.rpm`. Works on all three (though Linux users already know how to compile things from source and don't need instructions).

---

## Tech stack

- **Electron** — makes web apps pretend to be desktop apps
- **React 19** — for the UI
- **Recharts** — for the charts that make you look like you know what you're doing
- **Tailwind CSS** — for the dark theme that hides your shame
- **date-fns** — because JavaScript dates are a crime against humanity
- **Vite** — because webpack is a war crime

---

## FAQ

**Q: Why Electron and not a web app?**
A: Because reading files from `~/.claude/` in a browser would require either a local server or some very questionable browser permissions. Electron just... does it.

**Q: Is my data safe?**
A: Your data never leaves your machine. The app reads local files and renders them locally. The only network request this app makes is zero.

**Q: The numbers look wrong.**
A: Check if Anthropic updated their pricing. Or maybe you just spent that much. Sorry.

**Q: Can I add support for other models?**
A: Yes, edit `src/lib/pricing.ts`. It's just a dictionary. You can do it.

**Q: Why is the cache hit rate so low?**
A: Because you keep starting new conversations instead of continuing old ones. We don't make the rules.

---

## Contributing

PRs welcome. Especially for:
- Updated pricing when Anthropic changes rates
- Support for new models
- Bug fixes
- Making the charts even more dramatic

Please don't add telemetry. The whole point is that this thing is private.

---

## License

MIT. Do whatever you want with it. If you make money off this, consider buying yourself something nice.
