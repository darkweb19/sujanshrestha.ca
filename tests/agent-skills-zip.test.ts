import assert from "node:assert/strict";
import { test } from "node:test";
import { strToU8, unzipSync } from "fflate";
import type { Snapshot } from "../lib/agent-skills/source";
import { buildZip } from "../lib/agent-skills/zip";

const binary = Uint8Array.from({ length: 256 }, (_, index) => index);
const snapshot: Snapshot = {
	commit: "a".repeat(40),
	license: strToU8("root licence"),
	skills: new Map([
		["one", new Map([["SKILL.md", strToU8("one")], ["assets/data.bin", binary]])],
		["two", new Map([["SKILL.md", strToU8("two")], ["LICENSE", strToU8("own licence")]])],
	]),
};

test("buildZip keeps bytes and adds the licence where there is none", () => {
	const files = unzipSync(buildZip(snapshot, ["one", "two"], ".claude/skills"));
	assert.deepEqual(Object.keys(files).sort(), [
		".claude/skills/one/LICENSE",
		".claude/skills/one/SKILL.md",
		".claude/skills/one/assets/data.bin",
		".claude/skills/two/LICENSE",
		".claude/skills/two/SKILL.md",
	]);
	assert.deepEqual(files[".claude/skills/one/assets/data.bin"], binary);
	assert.equal(new TextDecoder().decode(files[".claude/skills/one/LICENSE"]), "root licence");
	assert.equal(new TextDecoder().decode(files[".claude/skills/two/LICENSE"]), "own licence");
});

test("buildZip uses no parent folder for an empty one, and is repeatable", () => {
	const zip = buildZip(snapshot, ["one"], "");
	assert.ok(unzipSync(zip)["one/SKILL.md"]);
	assert.deepEqual(buildZip(snapshot, ["one"], ""), zip);
});
