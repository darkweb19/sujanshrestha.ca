import { unzipSync } from "fflate";

/** How long pages, their data and ZIPs are cached. A push shows up within about an hour. */
export const REVALIDATE_SECONDS = 1800;
export const REPOSITORY_URL = "https://github.com/darkweb19/skills";

const ARCHIVE_URL = "https://codeload.github.com/darkweb19/skills/zip/refs/heads/main";
const MAX_ARCHIVE_BYTES = 50 * 1024 * 1024;
// Short, because the caches above add up on top of it.
const MEMORY_MS = 5 * 60 * 1000;

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
/** Group 1 is the YAML between the `---` lines at the top of a SKILL.md. */
export const FRONTMATTER = /^---\r?\n([\s\S]*?)\r?\n---[ \t]*(?:\r?\n|$)/;

export interface Snapshot {
	commit: string;
	license?: Uint8Array;
	/** slug -> path inside the skill folder -> bytes. */
	skills: Map<string, Map<string, Uint8Array>>;
}

export class SourceUnavailableError extends Error {
	name = "SourceUnavailableError";
}

export function readArchive(zip: Uint8Array): Snapshot {
	// GitHub writes the commit SHA as the ZIP comment, the last thing in the file.
	const commit = new TextDecoder().decode(zip.subarray(-40));
	if (!/^[0-9a-f]{40}$/.test(commit)) throw new Error("The archive has no commit SHA.");

	let license: Uint8Array | undefined;
	const folders = new Map<string, Map<string, Uint8Array>>();
	for (const [name, bytes] of Object.entries(unzipSync(zip))) {
		if (name.endsWith("/") || name.includes("\\")) continue;
		const segments = name.split("/");
		if (segments.some((segment) => segment === "" || segment === "." || segment === "..")) continue;

		// The first segment is the archive's root folder, such as `skills-main`.
		const [, folder, ...rest] = segments;
		if (rest.length === 0) {
			if (folder === "LICENSE") license = bytes;
			continue;
		}
		let files = folders.get(folder);
		if (!files) folders.set(folder, (files = new Map()));
		files.set(rest.join("/"), bytes);
	}

	const skills = new Map(
		[...folders].filter(([slug, files]) => SLUG_PATTERN.test(slug) && files.has("SKILL.md")),
	);
	if (skills.size === 0) throw new Error("The archive has no skills.");
	return { commit, license, skills };
}

async function download(): Promise<Snapshot> {
	const response = await fetch(ARCHIVE_URL, {
		cache: "no-store",
		signal: AbortSignal.timeout(20_000),
	});
	if (!response.ok || !response.body) throw new Error(`GitHub answered ${response.status}.`);

	const chunks: Uint8Array[] = [];
	let size = 0;
	const reader = response.body.getReader();
	for (let part = await reader.read(); !part.done; part = await reader.read()) {
		size += part.value.length;
		if (size > MAX_ARCHIVE_BYTES) {
			await reader.cancel();
			throw new Error("The archive is too large.");
		}
		chunks.push(part.value);
	}
	return readArchive(Buffer.concat(chunks));
}

let current: { snapshot: Snapshot; loadedAt: number } | undefined;
let pending: Promise<Snapshot> | undefined;

export function loadSnapshot(): Promise<Snapshot> {
	if (current && Date.now() - current.loadedAt < MEMORY_MS) {
		return Promise.resolve(current.snapshot);
	}
	pending ??= download()
		.then(
			(snapshot) => {
				current = { snapshot, loadedAt: Date.now() };
				return snapshot;
			},
			(error: unknown) => {
				console.error("Could not read the skills repository.", error);
				if (current) {
					// Keep the last good copy and wait before asking again.
					current.loadedAt = Date.now();
					return current.snapshot;
				}
				throw new SourceUnavailableError("Could not read the skills repository.", { cause: error });
			},
		)
		.finally(() => {
			pending = undefined;
		});
	return pending;
}
