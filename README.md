# Sujan Shrestha

Personal portfolio, writing, and a download page for agent skills. Next.js 16 App Router, React 19, TypeScript and pnpm 11.

## Develop

Use Node 24 and pnpm 11.25.0.

```sh
pnpm install --frozen-lockfile
pnpm dev
```

No environment variables, database or secrets are needed.

## Validate

```sh
pnpm lint
pnpm typecheck
pnpm test
pnpm build
pnpm start
pnpm test:e2e
```

`pnpm build` and the agent skills page need to reach `codeload.github.com`. The browser suite needs Chromium and Playwright on the machine. Override `PLAYWRIGHT_MODULE`, `CHROMIUM_PATH` or `TOOLKIT_BASE_URL` if yours are elsewhere.

## Agent skills

`/agents-skill` lists every skill in [darkweb19/skills](https://github.com/darkweb19/skills) and downloads the ones you pick as a ZIP. That repository is the only source. Nothing from it is stored here.

**To add, change or remove a skill, push to `darkweb19/skills`.** The site picks it up within about an hour, with no deploy.

| Part | Where |
| --- | --- |
| Reads the GitHub archive and keeps a short-lived copy in memory | `lib/agent-skills/source.ts` |
| List and detail data, topics | `lib/agent-skills/catalog.ts` |
| Folder for each tool | `lib/agent-skills/tools.ts` |
| ZIP output, bytes unchanged | `lib/agent-skills/zip.ts` |
| Download route | `app/api/agents-skill/download` |
| Pages and controls | `app/agents-skill`, `components/agent-skills` |

You can also download from a terminal:

```sh
curl -OJ "https://sujanshrestha.ca/api/agents-skill/download?skill=a11y-audit&skill=seo-audit&tool=claude-code"
```

`tool` is `claude-code`, `codex`, `cursor`, `github-copilot` or `other`.

## Structure

- Portfolio and articles render on the server. Only navigation, scheduling, copy actions, project previews and the agent skills controls hydrate.
- `lib/portfolio.ts` holds the career, project and education facts.
- Articles are Markdown files in `app/blogs`.

## Design and evidence

[Content baseline](docs/content-baseline.md) · [Design system](DESIGN.md) · [Interaction contract](UX-CONTRACT.md) · [Agent skills brief](docs/agent-skills.md) · [Redesign verification](docs/redesign-verification.md)
