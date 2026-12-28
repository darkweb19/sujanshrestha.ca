# Handoff

`AGENTS.md` and `docs/portfolio-redesign-brief.md` are the canonical instructions.

## Delivered

- Neutral personal-studio folio: original monogram, readable compact wordmark, typography-led portrait opening, full project index, complete experience/education, writing, contact, shared navigation, article templates and error pages.
- Public SSR pages with immediately visible content; system fonts and no Framer Motion dependency. All original facts are in `lib/portfolio.ts`; original posts, resume and portrait are preserved.
- Agent skills page at `/agents-skill`, read live from `darkweb19/skills` on GitHub. It replaced the SQLite Skills Lab in December 2026. See `docs/agent-skills.md`.

## Verification

See `docs/redesign-verification.md` for the redesign's measured results. Its Lab, owner and SQLite results describe code that has since been removed.

## Deployment

Use Node 24 and pnpm 11.25.0. No database, volume, secret or environment variable is needed. The build must be able to reach `codeload.github.com`. Do not deploy, merge into main or change production infrastructure without owner authorization.

The supplied brand vectors are starter vectorizations; original source graphics for pixel-perfect tracing were not supplied in this task. Keep the current proportions/strokes unless authoritative originals are provided. Physical-device/Safari/screen-reader and field p75 Core Web Vitals review remain release follow-up work.
