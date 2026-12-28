import { unstable_cache } from "next/cache";
import { parse } from "yaml";
import {
	FRONTMATTER,
	loadSnapshot,
	REVALIDATE_SECONDS,
	SLUG_PATTERN,
	type Snapshot,
} from "./source";
import type { Catalog, SkillDetail, SkillSummary } from "./types";

// A category the repository declares wins. Engineering categories are left to the
// slug rules, which can tell cloud, AI and security apart.
const CATEGORY_TOPICS: Record<string, string> = {
	marketing: "Marketing",
	"c-level": "Leadership",
	finance: "Business & finance",
	"business-growth": "Business & finance",
	design: "Design",
};

// First match wins, so narrow topics come before broad ones.
const SLUG_TOPICS: [string, RegExp][] = [
	["Security", /security|secops|secrets|threat|red-team|incident-response|dependency-auditor/],
	["Design", /a11y|^ux-|^ui-|design-system|epic-design|^landing|^md-|markdown-html/],
	["Marketing", /marketing|linkedin|^aeo$|app-store|social-media|video-content|youtube/],
	["Cloud & operations", /aws|azure|gcp|docker|kubernetes|terraform|devops|ci-cd|observability|^slo-|chaos|runbook|incident|ms365/],
	["AI & data", /agent|llm|prompt|^rag-|^ai-|-ml-|-data-|^data-|computer-vision|claude|self-|autoresearch|deep-research|mcp|skill(?!s)|hallucination/],
	["Product", /product|experiment|senior-pm|competitive|grill-me/],
	["Leadership", /interview|andreessen|deep-work/],
	["Business & finance", /business|financ|revenue|sales|contract|market-research|pricing|investment/],
	["Engineering", /engineer|senior-|api|code|coder|database|sql|qa|tdd|git|monorepo|tech-|changelog|fix|browser|screenshot|email-template|migration|performance|pr-review|stripe|tc-tracker|ship-gate|spec-|feature-flags|adversarial-reviewer/],
];

export function topicFor(slug: string, category?: string): string {
	const declared = CATEGORY_TOPICS[category?.trim().toLowerCase() ?? ""];
	if (declared) return declared;
	return SLUG_TOPICS.find(([, pattern]) => pattern.test(slug))?.[0] ?? "General";
}

function readFrontmatter(markdown: string): { description: string; category?: string } {
	try {
		// Plain YAML only. gray-matter would run a `---js` block.
		const data = parse(FRONTMATTER.exec(markdown)?.[1] ?? "");
		const category: unknown = data?.category ?? data?.metadata?.category;
		return {
			description: typeof data?.description === "string" ? data.description.trim() : "",
			category: typeof category === "string" ? category : undefined,
		};
	} catch {
		return { description: "" };
	}
}

function compare(a: string, b: string): number {
	return a < b ? -1 : a > b ? 1 : 0;
}

function readSkill(slug: string, files: Map<string, Uint8Array>) {
	const markdown = new TextDecoder().decode(files.get("SKILL.md"));
	const { description, category } = readFrontmatter(markdown);
	const summary: SkillSummary = {
		slug,
		description,
		topic: topicFor(slug, category),
		fileCount: files.size,
	};
	return { summary, markdown };
}

export function toCatalog(snapshot: Snapshot): Catalog {
	return {
		commit: snapshot.commit,
		skills: [...snapshot.skills]
			.map(([slug, files]) => readSkill(slug, files).summary)
			.sort((a, b) => compare(a.slug, b.slug)),
	};
}

export function toDetail(snapshot: Snapshot, slug: string): SkillDetail | null {
	const files = snapshot.skills.get(slug);
	if (!files) return null;
	const { summary, markdown } = readSkill(slug, files);
	return {
		...summary,
		markdown,
		files: [...files]
			.map(([path, bytes]) => ({ path, bytes: bytes.length }))
			.sort(
				(a, b) =>
					Number(b.path === "SKILL.md") - Number(a.path === "SKILL.md") || compare(a.path, b.path),
			),
	};
}

// Only these small results go into Next's data cache. The archive is too big for it.
// Cached data outlives a deploy, so rename the keys if the shape of the data changes.
const options = { revalidate: REVALIDATE_SECONDS, tags: ["agent-skills"] };

export const getCatalog: () => Promise<Catalog> = unstable_cache(
	async () => toCatalog(await loadSnapshot()),
	["agent-skills-catalog"],
	options,
);

const getCachedSkill = unstable_cache(
	async (slug: string) => toDetail(await loadSnapshot(), slug),
	["agent-skills-skill"],
	options,
);

export const getSkill: (slug: string) => Promise<SkillDetail | null> = async (slug) =>
	SLUG_PATTERN.test(slug) ? getCachedSkill(slug) : null;
