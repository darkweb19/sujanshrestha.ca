/** Where each coding tool looks for skills inside a project. */
export const TOOLS = [
	{ id: "claude-code", name: "Claude Code", folder: ".claude/skills" },
	{ id: "codex", name: "Codex", folder: ".agents/skills" },
	{ id: "cursor", name: "Cursor", folder: ".cursor/skills" },
	{ id: "github-copilot", name: "GitHub Copilot", folder: ".github/skills" },
	// No parent folder: the ZIP has the same layout as the GitHub repository.
	{ id: "other", name: "Something else", folder: "" },
] as const;

export type Tool = (typeof TOOLS)[number];
export type ToolId = Tool["id"];

export function getTool(id: string | null): Tool | undefined {
	return TOOLS.find((tool) => tool.id === id);
}

export const DOWNLOAD_PATH = "/api/agents-skill/download";

export function zipName(slugs: string[]): string {
	return slugs.length === 1 ? `${slugs[0]}.zip` : "agent-skills.zip";
}

export function starterPrompt(slugs: string[]): string {
	const names = new Intl.ListFormat("en", { type: "conjunction" }).format(slugs);
	return `Use the ${names} ${slugs.length === 1 ? "skill" : "skills"} for this task: `;
}
