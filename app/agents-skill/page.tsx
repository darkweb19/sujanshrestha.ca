import type { Metadata } from "next";
import SkillBrowser from "@/components/agent-skills/SkillBrowser";
import styles from "@/components/agent-skills/agent-skills.module.css";
import { getCatalog } from "@/lib/agent-skills/catalog";
import { REPOSITORY_URL } from "@/lib/agent-skills/source";

export const revalidate = 1800;

const description =
	"Free skills for Claude Code, Codex, Cursor and GitHub Copilot. Pick the ones you need and download them in one ZIP.";

export const metadata: Metadata = {
	title: "Agent skills",
	description,
	alternates: { canonical: "/agents-skill" },
	twitter: { card: "summary_large_image", title: "Agent skills", description },
	openGraph: { url: "/agents-skill", title: "Agent skills", description },
};

export default async function AgentSkillsPage() {
	// Errors are not caught, so revalidation keeps serving the last good page.
	const { skills } = await getCatalog();
	return (
		<main tabIndex={-1} id="main-content" className="section-container pb-24">
			<header className={`page-intro ${styles.intro}`}>
				<h1 className={styles.title}>Agent skills, ready to download.</h1>
				<p>
					A skill is a folder of instructions that teaches a coding agent one job. Pick the ones
					you need and get them in one ZIP.
				</p>
				<p className={styles.source}>
					All {skills.length} skills come straight from{" "}
					<a href={REPOSITORY_URL}>darkweb19/skills</a> on GitHub.
				</p>
			</header>
			<SkillBrowser skills={skills} />
		</main>
	);
}
