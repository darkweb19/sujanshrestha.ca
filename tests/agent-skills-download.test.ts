import assert from "node:assert/strict";
import { test } from "node:test";
import { strToU8, unzipSync, zipSync } from "fflate";
import { GET } from "../app/api/agents-skill/download/route";
import { DOWNLOAD_PATH, TOOLS } from "../lib/agent-skills/tools";

// Random bytes do not compress, so the response needs several chunks.
const binary = new Uint8Array(700 * 1024);
for (let i = 0; i < binary.length; i += 65536) crypto.getRandomValues(binary.subarray(i, i + 65536));

// fflate cannot write an archive comment, so add it as GitHub does.
function withComment(zip: Uint8Array, comment: string) {
	const out = Buffer.concat([zip, Buffer.from(comment)]);
	out.writeUInt16LE(comment.length, zip.length - 2);
	return out;
}

const archive = withComment(
	zipSync({
		"skills-main/LICENSE": strToU8("Apache"),
		"skills-main/one/SKILL.md": strToU8("one"),
		"skills-main/one/assets/data.bin": binary,
		"skills-main/two/SKILL.md": strToU8("two"),
	}),
	"a".repeat(40),
);

const get = (query: string) => GET(new Request(`http://localhost${DOWNLOAD_PATH}?${query}`));
const unzip = async (response: Response) => unzipSync(new Uint8Array(await response.arrayBuffer()));

async function assertError(response: Response, status: number, message: string) {
	assert.equal(response.status, status);
	assert.equal(response.headers.get("content-type"), "text/plain; charset=utf-8");
	assert.equal(response.headers.get("cache-control"), "no-store");
	assert.equal(await response.text(), message);
}

// The order matters: the 503 only happens before the first good download.
test("download route", async (t) => {
	t.mock.method(console, "error", () => {});
	let online = false;
	const fetch = t.mock.method(globalThis, "fetch", async () =>
		online ? new Response(archive) : new Response("down", { status: 500 }),
	);

	await assertError(await get("tool=codex"), 400, "Pick at least one skill.");
	await assertError(await get("skill=one"), 400, "Pick one of the listed tools.");
	await assertError(await get("skill=one&tool=vim"), 400, "Pick one of the listed tools.");
	await assertError(
		await get("skill=%22%3Cx%3E&tool=codex"),
		404,
		"That skill is not in the repository.",
	);
	assert.equal(fetch.mock.callCount(), 0);

	await assertError(
		await get("skill=one&tool=codex"),
		503,
		"GitHub is not responding, so skills cannot be downloaded right now. Try again in a few minutes.",
	);

	online = true;
	await assertError(
		await get("skill=one&skill=gone&tool=codex"),
		404,
		'"gone" is no longer in the repository. Remove it and try again.',
	);

	for (const tool of TOOLS) {
		const response = await get(`skill=one&tool=${tool.id}`);
		assert.equal(response.status, 200);
		assert.equal(response.headers.get("content-type"), "application/zip");
		assert.equal(response.headers.get("content-disposition"), 'attachment; filename="one.zip"');
		assert.equal(
			response.headers.get("cache-control"),
			"public, max-age=0, s-maxage=1800",
		);
		assert.equal(response.headers.get("x-content-type-options"), "nosniff");
		const files = await unzip(response);
		const root = tool.folder ? `${tool.folder}/one` : "one";
		assert.deepEqual(Object.keys(files).sort(), [
			`${root}/LICENSE`,
			`${root}/SKILL.md`,
			`${root}/assets/data.bin`,
		]);
		assert.ok(Buffer.from(files[`${root}/assets/data.bin`]).equals(binary));
	}

	const both = await get("skill=two&skill=one&skill=two&tool=other");
	assert.equal(both.headers.get("content-disposition"), 'attachment; filename="agent-skills.zip"');
	assert.deepEqual(Object.keys(await unzip(both)).sort(), [
		"one/LICENSE",
		"one/SKILL.md",
		"one/assets/data.bin",
		"two/LICENSE",
		"two/SKILL.md",
	]);
});
