/** What the list page needs to show, search and select a skill. */
export interface SkillSummary {
	slug: string;
	description: string;
	topic: string;
	fileCount: number;
}

export interface SkillFileInfo {
	/** Path inside the skill folder, such as `scripts/scan.py`. */
	path: string;
	bytes: number;
}

/** What the detail page needs. File contents stay on GitHub, apart from SKILL.md. */
export interface SkillDetail extends SkillSummary {
	files: SkillFileInfo[];
	markdown: string;
}

export interface Catalog {
	/** Commit the skills were read from. */
	commit: string;
	skills: SkillSummary[];
}
