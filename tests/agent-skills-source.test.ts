import assert from "node:assert/strict";
import { test } from "node:test";
import { strToU8, zipSync, type Zippable } from "fflate";
import {
	loadSnapshot,
	readArchive,
	REVALIDATE_SECONDS,
	SourceUnavailableError,
} from "../lib/agent-skills/source";

const COMMIT = "0123456789abcdef0123456789abcdef01234567";

// fflate cannot write an archive comment, so add it as GitHub does.
function withComment(zip: Uint8Array, comment: string) {
	const out = Buffer.concat([zip, Buffer.from(comment)]);
	out.writeUInt16LE(comment.length, zip.length - 2);
	return out;
}

function archive(files: Record<string, string>, comment = COMMIT) {
	const entries: Zippable = {};
	for (const [path, text] of Object.entries(files)) entries[`skills-main/${path}`] = strToU8(text);
	return withComment(zipSync(entries), comment);
}

test("readArchive keeps only real skills and safe paths", () => {
	const snapshot = readArchive(
		archive({
			LICENSE: "Apache",
			"README.md": "readme",
			"one/SKILL.md": "one",
			"one/scripts/run.py": "print()",
			"one/assets/sample/SKILL.md": "an asset",
			"one/../escape.txt": "no",
			"one/./dot.txt": "no",
			"one//empty.txt": "no",
			"one/back\\slash.txt": "no",
			"one/folder/": "",
			"Bad_Name/SKILL.md": "no",
			"no-skill/notes.md": "no",
			"nested/deeper/SKILL.md": "no",
		}),
	);
	assert.equal(snapshot.commit, COMMIT);
	assert.equal(new TextDecoder().decode(snapshot.license), "Apache");
	assert.deepEqual([...snapshot.skills.keys()], ["one"]);
	assert.deepEqual(
		[...snapshot.skills.get("one")!.keys()].sort(),
		["SKILL.md", "assets/sample/SKILL.md", "scripts/run.py"],
	);
});

test("readArchive rejects a missing commit and an archive without skills", () => {
	assert.throws(() => readArchive(archive({ "one/SKILL.md": "one" }, "")), /commit/);
	assert.throws(() => readArchive(archive({ "README.md": "x" })), /no skills/);
});

test("loadSnapshot shares downloads, keeps the last good copy and retries", async (t) => {
	// zipSync stamps entries with the current date, which has to be 1980 or later.
	t.mock.timers.enable({ apis: ["Date"], now: Date.UTC(2026, 0, 1) });
	t.mock.method(console, "error", () => {});
	let response: () => Response = () => new Response("down", { status: 502 });
	const fetch = t.mock.method(globalThis, "fetch", async () => response());
	const good = (commit: string) => () =>
		new Response(archive({ "one/SKILL.md": "one" }, commit));
	const expire = () => t.mock.timers.tick(REVALIDATE_SECONDS * 1000);

	// No copy yet: every caller of the shared download is rejected.
	const failed = await Promise.allSettled([loadSnapshot(), loadSnapshot()]);
	for (const result of failed) {
		assert.equal(result.status, "rejected");
		assert.ok(result.status === "rejected" && result.reason instanceof SourceUnavailableError);
	}
	assert.equal(fetch.mock.callCount(), 1);

	response = good(COMMIT);
	const [a, b] = await Promise.all([loadSnapshot(), loadSnapshot()]);
	assert.equal(a, b);
	assert.equal(await loadSnapshot(), a);
	assert.equal(fetch.mock.callCount(), 2);

	expire();
	response = () => {
		throw new TypeError("offline");
	};
	assert.equal(await loadSnapshot(), a);
	assert.equal(fetch.mock.callCount(), 3);
	// An outage does not send every visitor to GitHub.
	assert.equal(await loadSnapshot(), a);
	assert.equal(fetch.mock.callCount(), 3);

	expire();
	response = good("f".repeat(40));
	assert.equal((await loadSnapshot()).commit, "f".repeat(40));
	assert.equal(fetch.mock.callCount(), 4);
});
