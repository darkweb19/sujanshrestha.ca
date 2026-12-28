import { zipSync, type Zippable } from "fflate";
import type { Snapshot } from "./source";

// Any fixed local date: the same input then always gives the same ZIP.
const MTIME = new Date(2000, 0, 1);

export function buildZip(snapshot: Snapshot, slugs: string[], folder: string): Uint8Array {
	const entries: Zippable = {};
	for (const slug of slugs) {
		const files = snapshot.skills.get(slug);
		if (!files) throw new Error(`Unknown skill: ${slug}`);
		const root = folder ? `${folder}/${slug}` : slug;
		for (const [path, bytes] of files) entries[`${root}/${path}`] = bytes;
		// Apache-2.0 asks for the licence to travel with every copy.
		if (snapshot.license && !files.has("LICENSE")) entries[`${root}/LICENSE`] = snapshot.license;
	}
	return zipSync(entries, { mtime: MTIME });
}
