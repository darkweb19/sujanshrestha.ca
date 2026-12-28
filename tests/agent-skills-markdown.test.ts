import assert from "node:assert/strict";
import { test } from "node:test";
import { renderSkillMarkdown } from "../lib/agent-skills/markdown";

const BASE = "https://github.com/darkweb19/skills/blob/main";
const render = (markdown: string) => renderSkillMarkdown(markdown, "one");

test("strips frontmatter and shifts headings", async () => {
	const html = await render("---\nname: one\n---\n# Title\n\n## Part\n\n###### Deep\n");
	assert.equal(html, '<h2 id="md-title">Title</h2>\n<h3 id="md-part">Part</h3>\n<h6 id="md-deep">Deep</h6>');
});

test("drops raw HTML and unsafe URLs", async () => {
	const html = await render(
		"<script>alert(1)</script>\n\nA <img src=x onerror=alert(1)> B [x](javascript:alert(1)) [y](data:text/html,hi)",
	);
	assert.doesNotMatch(html, /script|onerror|javascript|data:/);
	assert.match(html, /<a>x<\/a> <a>y<\/a>/);
});

test("resolves relative links and turns images into links", async () => {
	const html = await render(
		"[ref](references/a.md) [up](../two/SKILL.md) [root](/LICENSE) [mail](mailto:a@example.com)\n\n![diagram](assets/d.png)\n\n[![badge](https://img.example.com/b.svg)](https://example.com)",
	);
	const rel = 'rel="noopener noreferrer"';
	assert.ok(html.includes(`<a href="${BASE}/one/references/a.md" ${rel}>ref</a>`));
	assert.ok(html.includes(`<a href="${BASE}/two/SKILL.md" ${rel}>up</a>`));
	assert.ok(html.includes(`<a href="${BASE}/LICENSE" ${rel}>root</a>`));
	assert.ok(html.includes('<a href="mailto:a@example.com">mail</a>'));
	assert.ok(html.includes(`<a href="${BASE}/one/assets/d.png" ${rel}>diagram</a>`));
	assert.ok(html.includes(`<a href="https://example.com/" ${rel}>badge</a>`));
	assert.doesNotMatch(html, /<img/);
});

test("points table of contents links at their headings", async () => {
	const html = await render(
		"[one](#the-api-qa) [two](#the-api-qa-1) [gone](#nowhere) note[^1]\n\n## The `API` Q&A\n\n## The API Q&A\n\n[^1]: A footnote.\n",
	);
	assert.ok(html.includes('<a href="#md-the-api-qa">one</a> <a href="#md-the-api-qa-1">two</a>'));
	assert.ok(html.includes('<h3 id="md-the-api-qa">'));
	assert.ok(html.includes('<h3 id="md-the-api-qa-1">'));
	assert.ok(html.includes("<a>gone</a>"));
	assert.match(html, /href="#user-content-fn-1"/);
});

test("highlights code, accepts unknown languages and makes scrolling parts focusable", async () => {
	const html = await render("```js\nconst a = 1;\n```\n\n```dot\ndigraph {}\n```\n\n| a |\n| - |\n| b |\n");
	assert.equal(html.match(/<pre tabindex="0">/g)?.length, 2);
	assert.match(html, /<table tabindex="0">/);
	assert.match(html, /hljs-keyword/);
	assert.match(html, /digraph \{\}/);
});
