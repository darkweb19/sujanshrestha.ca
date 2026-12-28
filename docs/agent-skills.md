# Agent skills: UX brief and copy deck

Page: `/agents-skill`. Source of every skill: [darkweb19/skills](https://github.com/darkweb19/skills), `main` branch.

This replaces the old Skills Lab. There is no upload, no login, no database and no copy of any skill in this repository.

## 1. What the page is for

> A developer finds a skill, checks it, and downloads it into the right folder.

Three rules follow from that:

1. **GitHub is the only source.** The site reads the repository archive and shows what is there. To add or change a skill, push to `darkweb19/skills`.
2. **Download is the main action.** Everything else on the page helps someone choose or trust a download.
3. **Files are never changed.** The ZIP holds the same bytes as GitHub. Only the parent folder changes to suit the chosen tool.

## 2. Research

### What we know and what we assume

No users were interviewed for this page. The items below are assumptions drawn from the old Lab, its design notes and the shape of the source repository. Treat them as things to test, not as findings.

| Fact from the repository | What it means for the design |
| --- | --- |
| 199 skills | Search and topic filters are needed. A flat page is too long. |
| Descriptions run from 123 to 983 characters | Shorten them in the list. Search the full text. |
| 115 skills declare no category | The site must sort them into topics by name. |
| 1 to 31 files per skill, many with Python scripts | Show the files before download. Say that scripts should be read first. |

### Working persona (unvalidated)

**A developer who uses a coding agent daily.** They have heard of skills and may have written one. They know Git and the terminal. They arrive with a job in mind, such as "review my API" or "fix accessibility", and do not know the skill's name.

- Wants: the right skill in the right folder in under two minutes.
- Worries: "What is in this ZIP?" and "Where do I put it?"
- Would leave if: they had to sign in, or read a manual first.

Confidence: low. It needs 5 to 8 interviews before it guides anything larger than this page.

### Journey

| Stage | What they do | Likely friction | What the page does |
| --- | --- | --- | --- |
| Find | Type a job or pick a topic | They do not know skill names | Search covers names, topics and full descriptions |
| Check | Open one skill | They do not trust unknown files | Detail page shows SKILL.md and every file, linked to GitHub |
| Pick | Tick one or more | Selection lost when they open a skill | Selection is kept for the browser session |
| Download | Choose a tool, press one button | They do not know the folder | The panel shows the exact folders that will be in the ZIP |
| Use | Unzip and ask the agent | They do not know what to type | Three short steps and a prompt to copy |

### Usability test to run

Five to eight developers, remote, 20 minutes, thinking aloud.

| # | Task | Success | Target |
| --- | --- | --- | --- |
| 1 | "You want your agent to check a site for accessibility. Find something that helps." | Opens or ticks a relevant skill | 80% in under 60 seconds |
| 2 | "Check what files you would be adding to your project." | Reaches the file list | 80% with no help |
| 3 | "Get that skill and one about SEO for the tool you use." | One ZIP with two skills and the right folder | 80% in under 2 minutes |
| 4 | "Show me what you would do next." | Unzips in the project root | 80% with no help |

Ask afterwards: "What did you expect to be in the ZIP?" and "What, if anything, made you hesitate?"

## 3. Design

It uses the portfolio's existing tokens, type and buttons. No new font, colour or dependency.

**The one memorable part is the download panel.** It is a live folder tree of the ZIP. Ticking a skill adds a folder to it, and changing the tool renames the parent folder. The same tree is the selection list, so each folder has its own remove button. This replaces the old Lab's three separate parts: selection list, archive tree and prompt form.

```text
Desktop                                        Mobile
+-------------------------------+-----------+  +----------------+
| Agent skills,                 |           |  | Agent skills,  |
| ready to download.            |           |  | ready to ...   |
+-------------------------------+-----------+  | [Search     ]  |
| [Search skills             ]  | Your ZIP  |  | (All)(Design)  |
| (All 199)(Design 9)(Security) | o Claude  |  | [ ] a11y-audit |
| [ ] a11y-audit                | o Codex   |  | [ ] aeo        |
|     Accessibility audit...    | .claude/  |  | Show all       |
| [x] seo-audit                 |  skills/  |  | Your ZIP ...   |
|     When the user wants...    |   seo-... |  +----------------+
| Show all 199 skills           | [Download]|  | 1 skill  [Go]  |
+-------------------------------+-----------+  +----------------+
```

- The list shows 30 skills at first. "Show all" opens the rest. A search or topic shows every match.
- The panel sticks below the header on wide screens. On phones a bar at the bottom links to it once something is ticked.
- The heading fits one line on wide screens, so search, topics and the tool choice show without scrolling.
- Each row has two controls only: a checkbox and a link to the detail page.
- WCAG 2.2 AA: real checkboxes and radios, 44px targets, visible focus, and spoken updates for result count and download status.

## 4. Copy deck

Voice: plain, short and direct. Use "skill", "ZIP", "download" and "tool" every time. Do not use "package", "archive", "harness" or "export".

### Navigation and links

| Element | Copy |
| --- | --- |
| Main menu and footer | Agent skills |
| Home page link | Browse agent skills |
| Page title | Agent skills |
| Meta description | Free skills for Claude Code, Codex, Cursor and GitHub Copilot. Pick the ones you need and download them in one ZIP. |

"Skills" alone was rejected for the menu. On a portfolio it reads as Sujan's own skills.

### List page

| Element | Copy |
| --- | --- |
| Heading | Agent skills, ready to download. |
| Intro | A skill is a folder of instructions that teaches a coding agent one job. Pick the ones you need and get them in one ZIP. |
| Source line | All {n} skills come straight from **darkweb19/skills** on GitHub. |
| Search label | Search skills |
| Search placeholder | Try "accessibility" or "code review" |
| Topic group label | Topic |
| First topic | All |
| Result count | {n} skills / 1 skill |
| Show more | Show all {n} skills |
| Nothing found | No skills match "{query}". Try a shorter word or clear the search. |
| Nothing found, action | Clear search |

### Download panel

| Element | Copy |
| --- | --- |
| Heading | Your ZIP |
| Tool question | Which tool do you use? |
| Tool options | Claude Code, Codex, Cursor, GitHub Copilot, Something else |
| Nothing picked | Tick a skill to add it here. |
| Remove one | Remove (spoken: Remove {skill}) |
| Remove all | Clear all |
| Button | Download ZIP |
| Button, working | Preparing ZIP… |
| Phone bar | {n} skills picked / 1 skill picked, with the link "Go to download" |

### After the download

| Element | Copy |
| --- | --- |
| Status | Downloaded {file}. |
| Step 1 | Unzip it in your project's main folder. |
| Step 1, Something else | Unzip it where your tool looks for skills. |
| Step 2 | Read any scripts before your agent runs them. |
| Step 3 | Tell your agent to use the skill. |
| Prompt to copy | Use the {a} and {b} skills for this task: |
| Copy button | Copy prompt, then "Copied" |

### Detail page

| Element | Copy |
| --- | --- |
| Back link | All skills |
| GitHub link | View on GitHub |
| Files heading | Files in this skill |
| Instructions heading | What the agent reads |
| Closed file list, more than 8 files | {n} files |

### Errors

Each one says what happened and what to do.

| When | Copy |
| --- | --- |
| Download failed | The ZIP could not be prepared. Check your connection and try again. |
| GitHub not reachable | GitHub is not responding, so skills cannot be downloaded right now. Try again in a few minutes. |
| Skill no longer in the repository | "{skill}" is no longer in the repository. Remove it and try again. |
| Nothing picked (direct link only) | Pick at least one skill. |
| Unknown tool (direct link only) | Pick one of the listed tools. |
| Copy blocked | Copying is blocked in this browser. Select the text instead. |

### Translation notes

Skill names, folder paths and file names stay in English. "Tick" may need "select" in some languages. Buttons need room for about 40% more text.

## 5. Checks

Run on 28 December 2026 against a clean production build, in Chromium on Node 22, with 199 skills from commit `02e3bc0` of `darkweb19/skills`.

| Check | Result |
| --- | --- |
| Lint, types and 15 unit tests | Pass |
| `tests/agent-skills-browser.cjs`: search, topics, selection, ZIP for all five tools, errors, no JavaScript, redirects, 375px and 320px | Pass |
| `redesign`, `refinements`, `navigation-polish`, `portfolio-polish` and `projects` browser suites | Pass |
| axe, WCAG A and AA plus best practice, on the list and two detail pages at 375, 768 and 1440px | 0 issues |
| ZIP of all 199 skills compared with a GitHub checkout | Same files, same bytes (5.7 MB) |
| `scroll` browser suite | Fails at its project window check. The same check fails on `main` before this work. |

Not checked: screen readers, Safari, Firefox, a real phone, 200% zoom, a real GitHub outage, the timed refresh after a push, Node 24, and a real deployment. The usability test in section 2 has not been run.

Run the browser test against a running site:

```bash
TOOLKIT_BASE_URL=http://localhost:3000 node tests/agent-skills-browser.cjs
```

It also reads `CHROMIUM_PATH` and `PLAYWRIGHT_MODULE`.
