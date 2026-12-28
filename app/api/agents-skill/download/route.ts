import {
	loadSnapshot,
	REVALIDATE_SECONDS,
	SLUG_PATTERN,
	SourceUnavailableError,
} from "@/lib/agent-skills/source";
import { getTool, zipName } from "@/lib/agent-skills/tools";
import { buildZip } from "@/lib/agent-skills/zip";

export const runtime = "nodejs";

const CHUNK_BYTES = 256 * 1024;

function fail(status: number, message: string): Response {
	return new Response(message, {
		status,
		headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-store" },
	});
}

// Vercel caps a buffered response at 4.5 MB. A streamed one can be larger.
function stream(bytes: Uint8Array): ReadableStream<Uint8Array> {
	let offset = 0;
	return new ReadableStream({
		pull(controller) {
			controller.enqueue(bytes.subarray(offset, (offset += CHUNK_BYTES)));
			if (offset >= bytes.length) controller.close();
		},
	});
}

export async function GET(request: Request): Promise<Response> {
	const params = new URL(request.url).searchParams;
	const slugs = [...new Set(params.getAll("skill"))].sort();
	const tool = getTool(params.get("tool"));

	if (slugs.length === 0) return fail(400, "Pick at least one skill.");
	if (!tool) return fail(400, "Pick one of the listed tools.");
	if (!slugs.every((slug) => SLUG_PATTERN.test(slug))) {
		return fail(404, "That skill is not in the repository.");
	}

	let snapshot;
	try {
		snapshot = await loadSnapshot();
	} catch (error) {
		if (!(error instanceof SourceUnavailableError)) throw error;
		return fail(
			503,
			"GitHub is not responding, so skills cannot be downloaded right now. Try again in a few minutes.",
		);
	}

	const missing = slugs.find((slug) => !snapshot.skills.has(slug));
	if (missing) {
		return fail(404, `"${missing}" is no longer in the repository. Remove it and try again.`);
	}

	return new Response(stream(buildZip(snapshot, slugs, tool.folder)), {
		headers: {
			"Content-Type": "application/zip",
			"Content-Disposition": `attachment; filename="${zipName(slugs)}"`,
			"Cache-Control": `public, max-age=0, s-maxage=${REVALIDATE_SECONDS}`,
			"X-Content-Type-Options": "nosniff",
		},
	});
}
