import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import DownloadPanel from "@/components/agent-skills/DownloadPanel";
import SkillMarkdown from "@/components/agent-skills/SkillMarkdown";
import { shorten } from "@/components/agent-skills/shorten";
import styles from "@/components/agent-skills/agent-skills.module.css";
import { getCatalog, getSkill } from "@/lib/agent-skills/catalog";
import { renderSkillMarkdown } from "@/lib/agent-skills/markdown";
import { REPOSITORY_URL } from "@/lib/agent-skills/source";
import { DOWNLOAD_PATH } from "@/lib/agent-skills/tools";
import type { SkillFileInfo } from "@/lib/agent-skills/types";

export const revalidate = 1800;

type Props = { params: Promise<{ slug: string }> };

export async function generateStaticParams() {
	const { skills } = await getCatalog();
	return skills.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
	const skill = await getSkill((await params).slug);
	if (!skill) return {};
	const title = skill.slug;
	const description = shorten(skill.description, 155);
	const url = `/agents-skill/${skill.slug}`;
	return {
		title,
		description,
		alternates: { canonical: url },
		twitter: { card: "summary_large_image", title, description },
		openGraph: { url, title, description },
	};
}

function size(bytes: number) {
	return bytes < 1024 ? `${bytes} B` : `${(bytes / 1024).toFixed(1)} KB`;
}

function FileList({ slug, files }: { slug: string; files: SkillFileInfo[] }) {
	return (
		<ul className={styles.files}>
			{files.map((file) => (
				<li key={file.path}>
					<a href={`${REPOSITORY_URL}/blob/main/${slug}/${file.path.split("/").map(encodeURIComponent).join("/")}`}>
						{file.path}
					</a>
					<span>{size(file.bytes)}</span>
				</li>
			))}
		</ul>
	);
}

export default async function SkillPage({ params }: Props) {
	const skill = await getSkill((await params).slug);
	if (!skill) notFound();
	const { slug, files } = skill;
	const html = await renderSkillMarkdown(skill.markdown, slug);

	return (
		<main tabIndex={-1} id="main-content" className={`section-container pb-24 ${styles.detail}`}>
			<header className={styles.detailHeader}>
				<Link className="article-back" href="/agents-skill">
					<span aria-hidden="true">←&nbsp;</span>All skills
				</Link>
				<h1>{slug}</h1>
				<p className="section-copy">{skill.description}</p>
				<a className={styles.source} href={`${REPOSITORY_URL}/tree/main/${slug}`}>
					View on GitHub
				</a>
			</header>

			<div className={styles.aside}>
				<form method="get" action={DOWNLOAD_PATH}>
					<DownloadPanel slugs={[slug]} />
				</form>
			</div>

			<div className={styles.detailBody}>
				<section aria-labelledby="files-heading">
					<h2 id="files-heading">Files in this skill</h2>
					{files.length > 8 ? (
						<details className={styles.moreFiles}>
							<summary>{files.length} files</summary>
							<FileList slug={slug} files={files} />
						</details>
					) : (
						<FileList slug={slug} files={files} />
					)}
				</section>
				<section aria-labelledby="instructions-heading">
					<h2 id="instructions-heading">What the agent reads</h2>
					<SkillMarkdown html={html} />
				</section>
			</div>
		</main>
	);
}
