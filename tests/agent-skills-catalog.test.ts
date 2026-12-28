import assert from "node:assert/strict";
import { test } from "node:test";
import { strToU8 } from "fflate";
import { getSkill, toCatalog, toDetail, topicFor } from "../lib/agent-skills/catalog";
import type { Snapshot } from "../lib/agent-skills/source";

function snapshot(skills: Record<string, Record<string, string>>): Snapshot {
	return {
		commit: "a".repeat(40),
		skills: new Map(
			Object.entries(skills).map(([slug, files]) => [
				slug,
				new Map(Object.entries(files).map(([path, text]) => [path, strToU8(text)])),
			]),
		),
	};
}

const source = snapshot({
	zeta: {
		"b.txt": "bb",
		"SKILL.md": '---\nname: zeta\ndescription: "Last one"\nmetadata:\n  category: marketing\n---\n# Zeta\n',
		"A.txt": "a",
	},
	broken: { "SKILL.md": "---\ndescription: [unclosed\n---\n" },
	script: { "SKILL.md": '---js\n{ description: (() => { throw new Error("ran") })() }\n---\n' },
});

test("toCatalog sorts by slug and survives bad frontmatter", () => {
	const catalog = toCatalog(source);
	assert.equal(catalog.commit, "a".repeat(40));
	assert.deepEqual(
		catalog.skills.map((skill) => [skill.slug, skill.description, skill.fileCount]),
		[
			["broken", "", 1],
			["script", "", 1],
			["zeta", "Last one", 3],
		],
	);
	assert.equal(catalog.skills[2].topic, "Marketing");
});

test("toDetail lists SKILL.md first, then files by path", () => {
	const detail = toDetail(source, "zeta")!;
	assert.deepEqual(detail.files.map((file) => file.path), ["SKILL.md", "A.txt", "b.txt"]);
	assert.equal(detail.files[2].bytes, 2);
	assert.match(detail.markdown, /# Zeta/);
	assert.equal(toDetail(source, "missing"), null);
});

test("getSkill rejects invalid slugs before the cache or network", async (t) => {
	const fetch = t.mock.method(globalThis, "fetch", async () => new Response());
	for (const slug of ["", "../etc", "A", "a_b", "a--b"]) assert.equal(await getSkill(slug), null);
	assert.equal(fetch.mock.callCount(), 0);
});

test("topicFor prefers a declared category, then the slug", () => {
	assert.equal(topicFor("anything", "c-level"), "Leadership");
	assert.equal(topicFor("saas-metrics-coach", "finance"), "Business & finance");
	assert.equal(topicFor("docker-development", "engineering"), "Cloud & operations");
	assert.equal(topicFor("a11y-audit"), "Design");
	assert.equal(topicFor("incident-response"), "Security");
	assert.equal(topicFor("ci-cd-pipeline-builder"), "Cloud & operations");
	assert.equal(topicFor("email-template-builder"), "Engineering");
	assert.equal(topicFor("aeo"), "Marketing");
	assert.equal(topicFor("something-else"), "General");
});
