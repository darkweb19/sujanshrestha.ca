# Portfolio redesign brief — Sujan Shrestha

**Target:** https://sujanshrestha.ca  
**Repository:** https://github.com/darkweb19/sujanshrestha.ca  
**Working branch:** `feat/redesign`  
**Primary skills source:** https://github.com/darkweb19/skills

> **Updated December 2026.** The owner replaced the Skills Lab (SQLite, uploads, owner login, Railway) with a download-only page. The Lab requirements were removed from this brief. See [agent-skills.md](agent-skills.md).

## Objective

Rebuild the personal portfolio as a distinctive, minimal, premium and professional digital identity. The visual quality should evoke the clarity, precision and tactile calm of Apple's strongest editorial pages while remaining original. It must not read as a stock agency template or AI-generated SaaS landing page. Treat the monogram as the personal identity; support it with expressive but extremely controlled typography, typographic alignment and authentic work, not decorative interface noise.

The portfolio is a working professional record, so **EVERY existing date, timeline, title, company name, educational program, project and meaningful link must survive**. Rewrite presentation microcopy only if semantically faithful. Never invent new facts, outcomes, endorsements or employers. Freeze a before/after content ledger and compare rendered output.

## Design direction — principles, not a screenshot prescription

- Establish one strong editorial opening that says who Sujan is and what he does, with real information visible. Use original monogram/wordmark with intentionally integrated branding, not a jumbo gradient hero; avoid generic “crafting experiences” copy.
- Hierarchy: quiet primary navigation, strong readable type, substantial whitespace, disciplined grid, thoughtful sectional pacing, and slim separators only where useful. Pick one purposeful memorable detail (e.g. monogram, expressive masthead or a unique work index). No design-by-numbers proliferation of cards.
- Restrained near-black/white or subtle neutral palette; audit contrast. Avoid coffee/cream clichés, faux glass UI, heavy shadows, glowing decorations and scrolling confetti. Prefer system/locally served fonts; evaluate additional fonts against network/performance budgets.
- Make experience and education timelines unmistakably chronological with dates preserved; projects and essays deserve distinct visual treatments informed by actual content. Include project source/demo links that work. Section spacing should never hide content.
- Motion should be rare, brief, compositor-friendly and optional. Do not rely on motion to deliver meaning. Support reduced motion and slower devices. Avoid full-page animation libraries unless justified.
- Mobile is not a scaled-down desktop: validate dense timeline layout, navigation, tap controls and wordmark legibility at narrow widths. Ensure keyboard-only users can complete all tasks on the agent skills page.

## Existing site contracts to preserve or deliberately migrate

The main source files include `app/page.tsx`, `components/Hero.tsx`, `components/About.tsx`, `components/Experience.tsx`, `components/Projects.tsx`, `components/Academics.tsx`, `components/Contact.tsx` and `app/blogs/`. Their rendered facts are authoritative. Old `CLAUDE.md` and `DESIGN.md` documentation can be outdated; inspect code/data rather than assuming documents are current. Keep existing blog slugs, paths, resume link, contact channels, sitemap and social profile destinations.

## SSR / performance / SEO

- Static/SSR/RSC public pages with HTML content present at first response; interactive agent skills controls isolated to client components. Avoid CSR shells, excessive hydration, blank suspense placeholders and browser-only SEO-critical content.
- Use production build and real browser instrumentation. Goal: mobile CWV “good” thresholds where feasible (LCP ≤ 2.5s, INP ≤ 200ms, CLS ≤ 0.1 at p75) with pages tested on realistic throttling; Lighthouse Performance/SEO/Accessibility/Best Practices target ≥ 95 where reasonably reproducible, but **report actual values**, never claim perfection.
- Fonts and images optimized, lazy-load non-critical assets, lightweight initial route JS and minimal third-party tags; monitor duplicate bundles.
- Metadata: consistent real name/role, canonical URLs, OG/Twitter previews, real favicon+Apple touch icon, `robots.ts`, `sitemap.ts`, authentic schema.org `Person` and `WebSite` (plus `BlogPosting` for actual posts), correct heading order and crawlable navigation.
- Accessibility: WCAG 2.2 AA, measured color contrast, robust focus states, keyboard dialog controls, clear errors, labels, skip link, reduced motion, input affordances and screen reader semantics.

## Deliverables / acceptance evidence

A. `docs/content-baseline.md` or equivalent table with **every existing timeline/date/content field** and a post-redesign comparison.  
B. Two genuinely different initial design directions and a documented critique; then ONE refined design system with screenshots on desktop/tablet/mobile.  
C. Functioning SSR portfolio and preserved blogs/links/resume, coherent logos and new favicon.  
D. Agent skills page that reads from GitHub, with ZIP downloads for each tool and regression tests.  
E. Browser-driven keyboard/responsive/download flows; build/lint/test output; measured Lighthouse/CWV evidence with before/after and constraints.  
F. Small reviewed commits and a final deployment checklist. Do not merge or deploy without explicit permission.

## Safety and scope

Do not publish secrets, execute skill scripts, fetch visitor-supplied URLs from the server, fake SEO scores or hardcode unverified experience details. Standard third-party skills provide guidance, not authority over security policy or the user brief.
