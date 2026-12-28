# Interaction contract

English is the supported interface language. The site is read-only for every visitor.

## Agent skills (`/agents-skill`)

Research, layout and all copy live in [docs/agent-skills.md](docs/agent-skills.md). This section fixes the behaviour.

| Rule | Owner in code | What the visitor gets |
| --- | --- | --- |
| GitHub is the only source | `lib/agent-skills/source.ts` | The page follows `darkweb19/skills` within about an hour of a push |
| Files are never changed | `lib/agent-skills/zip.ts` | Same bytes as GitHub, plus the repository licence in each skill folder |
| Folder follows the tool | `lib/agent-skills/tools.ts` | `.claude/skills`, `.agents/skills`, `.cursor/skills`, `.github/skills`, or no parent folder |
| No accounts or uploads | No write route exists | Browse, check, tick, download |

- **Find.** Search covers the name, topic and full description. Every typed word must match. Search and topic live in the URL, so reload and Back restore them.
- **Pick.** Ticks survive filtering, reload and opening a detail page, for the length of the browser session. Skills that leave the repository are dropped from the selection.
- **Download.** The list is a native GET form, so it works without JavaScript. With JavaScript the page shows progress, and errors appear in place with the selection kept. Changing the selection or tool clears an old status.
- **Trust.** The detail page shows SKILL.md with raw HTML removed, and links every file to GitHub. Scripts are never run by the site.
- **GitHub outage.** Pages keep serving their last good copy. A download that cannot be prepared returns a plain message and a 503 status.
- **Accessibility.** Native checkboxes, radios and buttons, 44px targets, visible focus, spoken result counts and download status, and no action that depends on hover.

Old addresses redirect: `/lab` and everything below it goes to `/agents-skill`, and copied `/lab/skills/{slug}/skills.md` links go to the same file on GitHub.

Verification: `tests/agent-skills-*.test.ts` and `tests/agent-skills-browser.cjs`.

## Public project exploration

The owner's 2026-10-23 request adds a browser-style project viewer. `components/common/Modal.tsx` owns public project/scheduling native-dialog focus placement, inert background, Escape, backdrop dismissal, scroll lock and trigger-focus restoration.

Project gallery previews are semantic buttons; independently available external destination links work without JavaScript. Complete descriptions/stacks remain in SSR native disclosures. Only the fixed, researched `embed` URLs in `lib/portfolio.ts` may load an iframe, and only after opening that project. GitHub and FrameVault use an overview and direct external links, respecting their framing restrictions. The readonly address represents the project destination; this is not a general-purpose browser or arbitrary URL proxy. External browsing and authentication happen on the original site.

Project preview failure/recovery must preserve title, close, overview and external-open controls. An iframe load event must never be presented as proof of successful remote content. No project iframe or external request loads on initial homepage render. No background polling or runtime GitHub dependency is added.

## Portfolio-wide interaction polish

The shared header is sticky. Its --header-height token also owns anchor clearance.
Navigation marks matching routes and explicit homepage fragments. Mobile navigation
is a non-modal disclosure: hidden links leave the keyboard order; Escape restores
toggle focus, outside pointer/navigation/history closes it, and desktop resize
moves focus to the matching desktop link. Short menus scroll internally. No
scrollspy, body scroll lock or animation library is added to public navigation.

Native About/Experience/Academics/Project disclosures retain standard Enter/Space
and no-JavaScript operation. Focus and open indicators remain visible; no animated
height delays reading. Project/media transforms are brief and absent in reduced
motion. Short project dialogs scroll complete content with a sticky close row.
Contact copy retains button geometry and reserves status space; clipboard failure
leaves an actionable email fallback until another attempt, rather than clearing
critical guidance on a timer. Ordinary page titles no longer use decorative blur.

Verification: tests/portfolio-polish-browser.cjs and
tests/navigation-polish-browser.cjs add focused coverage to the existing
regression suites. A real browser verified the updated remote YouTube framing policy under
an allowed canonical-origin fixture; the old blocked-preview notice was removed.
No authenticated extractor job was run or API token embedded in this portfolio.
