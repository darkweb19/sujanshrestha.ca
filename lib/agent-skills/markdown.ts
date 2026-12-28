import { remark } from "remark";
import remarkGfm from "remark-gfm";
import remarkRehype from "remark-rehype";
import rehypeHighlight from "rehype-highlight";
import rehypeStringify from "rehype-stringify";
import { FRONTMATTER, REPOSITORY_URL } from "./source";

/** The parts of a HAST node used here. */
interface HtmlNode {
	type: string;
	tagName?: string;
	value?: string;
	properties?: Record<string, unknown>;
	children?: HtmlNode[];
}

// Keeps ids from a skill apart from the page's own.
const ID_PREFIX = "md-";
const PROTOCOLS = new Set(["http:", "https:", "mailto:"]);

function resolveUrl(url: string, slug: string): URL | undefined {
	const root = `${REPOSITORY_URL}/blob/main/`;
	// As on GitHub, a leading slash means the repository root.
	const fromRoot = url.startsWith("/") && !url.startsWith("//");
	try {
		const resolved = fromRoot ? new URL(`.${url}`, root) : new URL(url, `${root}${slug}/`);
		return PROTOCOLS.has(resolved.protocol) ? resolved : undefined;
	} catch {
		return undefined;
	}
}

function collectIds(node: HtmlNode, ids = new Set<string>()): Set<string> {
	if (typeof node.properties?.id === "string") ids.add(node.properties.id);
	for (const child of node.children ?? []) collectIds(child, ids);
	return ids;
}

function safeDecode(value: string): string {
	try {
		return decodeURIComponent(value);
	} catch {
		return value;
	}
}

function textOf(node: HtmlNode): string {
	return node.value ?? (node.children ?? []).map(textOf).join("");
}

/** Gives headings the ids GitHub would, so a skill's table of contents works. */
function addHeadingIds(node: HtmlNode, seen = new Map<string, number>()) {
	if (/^h[1-6]$/.test(node.tagName ?? "") && !node.properties?.id) {
		const base = textOf(node)
			.trim()
			.toLowerCase()
			.replace(/[^\p{L}\p{N}\s_-]/gu, "")
			.replace(/\s/g, "-");
		const count = seen.get(base) ?? 0;
		seen.set(base, count + 1);
		(node.properties ??= {}).id = ID_PREFIX + (count ? `${base}-${count}` : base);
	}
	for (const child of node.children ?? []) addHeadingIds(child, seen);
}

function rehypeSkill({ slug }: { slug: string }) {
	return (tree: unknown) => {
		addHeadingIds(tree as HtmlNode);
		const ids = collectIds(tree as HtmlNode);

		function setHref(node: HtmlNode, href: string) {
			const properties = (node.properties ??= {});
			delete properties.href;
			if (href.startsWith("#")) {
				const id = safeDecode(href.slice(1));
				const target = [ID_PREFIX + id, id].find((name) => ids.has(name));
				if (target) properties.href = `#${target}`;
				return;
			}
			const url = resolveUrl(href, slug);
			if (!url) return;
			properties.href = url.href;
			if (url.protocol !== "mailto:") properties.rel = ["noopener", "noreferrer"];
		}

		function visit(node: HtmlNode, inLink: boolean) {
			const heading = /^h([1-6])$/.exec(node.tagName ?? "");
			if (heading) node.tagName = `h${Math.min(Number(heading[1]) + 1, 6)}`;

			// Both can scroll sideways, so the keyboard has to reach them.
			if (node.tagName === "pre" || node.tagName === "table") {
				(node.properties ??= {}).tabIndex = 0;
			}

			if (node.tagName === "a" && typeof node.properties?.href === "string") {
				setHref(node, node.properties.href);
			}

			// No remote images: show a link with the alt text instead.
			if (node.tagName === "img") {
				const src = String(node.properties?.src ?? "");
				const text = { type: "text", value: String(node.properties?.alt || "Image") };
				if (inLink) {
					Object.assign(node, text, { tagName: undefined, properties: undefined });
				} else {
					node.tagName = "a";
					node.children = [text];
					node.properties = {};
					setHref(node, src);
				}
				return;
			}

			for (const child of node.children ?? []) visit(child, inLink || node.tagName === "a");
		}

		visit(tree as HtmlNode, false);
	};
}

/** Raw HTML in the source is dropped: `remarkRehype` ignores it by default. */
export async function renderSkillMarkdown(markdown: string, slug: string): Promise<string> {
	const html = await remark()
		.use(remarkGfm)
		.use(remarkRehype)
		.use(rehypeSkill, { slug })
		.use(rehypeHighlight)
		.use(rehypeStringify)
		.process(markdown.replace(FRONTMATTER, ""));
	return String(html);
}
