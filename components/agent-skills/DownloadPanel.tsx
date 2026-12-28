"use client";

import { useRef, useState, type MouseEvent } from "react";
import { flushSync } from "react-dom";
import { DOWNLOAD_PATH, TOOLS, getTool, starterPrompt, zipName, type Tool } from "@/lib/agent-skills/tools";
import { toolStore, useHydrated, useStored } from "./stores";
import styles from "./agent-skills.module.css";

const FAILED = "The ZIP could not be prepared. Check your connection and try again.";

interface Result {
	/** The selection and tool it belongs to. */
	key: string;
	error?: string;
}

/**
 * Must sit inside a GET form pointing at DOWNLOAD_PATH. Without `onRemove` the
 * skills are fixed and the panel submits them itself.
 */
export default function DownloadPanel({
	slugs,
	onRemove,
	onClear,
}: {
	slugs: string[];
	onRemove?: (slug: string) => void;
	onClear?: () => void;
}) {
	const tool = getTool(useStored(toolStore)) ?? TOOLS[0];
	const hydrated = useHydrated();
	const [busy, setBusy] = useState(false);
	const [result, setResult] = useState<Result | null>(null);
	const pending = useRef(false);
	const heading = useRef<HTMLHeadingElement>(null);
	const tree = useRef<HTMLUListElement>(null);
	const key = [tool.id, ...slugs].join(" ");
	const empty = hydrated && slugs.length === 0;

	// A message about an earlier selection would be wrong now.
	if (result && result.key !== key) setResult(null);
	const current = result?.key === key ? result : null;

	async function download(event: MouseEvent) {
		// Enter on a checkbox or radio also arrives here, as a click on the submit button.
		event.preventDefault();
		if (pending.current || slugs.length === 0) return;
		pending.current = true;
		setBusy(true);
		setResult(null);
		const query = new URLSearchParams(slugs.map((slug) => ["skill", slug]));
		query.set("tool", tool.id);
		try {
			const response = await fetch(`${DOWNLOAD_PATH}?${query}`);
			if (!response.ok) {
				const plain = response.headers.get("content-type")?.startsWith("text/plain");
				setResult({ key, error: (plain && (await response.text())) || FAILED });
				return;
			}
			const url = URL.createObjectURL(await response.blob());
			const link = document.createElement("a");
			link.href = url;
			link.download = zipName(slugs);
			document.body.append(link);
			link.click();
			link.remove();
			// Some browsers start reading the blob after click() returns.
			setTimeout(() => URL.revokeObjectURL(url), 30_000);
			setResult({ key });
		} catch {
			setResult({ key, error: FAILED });
		} finally {
			pending.current = false;
			setBusy(false);
		}
	}

	function remove(slug: string, index: number) {
		flushSync(() => onRemove?.(slug));
		const buttons = tree.current?.querySelectorAll("button");
		const next = buttons?.[Math.min(index, buttons.length - 1)];
		(next ?? heading.current)?.focus();
	}

	return (
		<section id="download" tabIndex={-1} className={styles.panel} aria-labelledby="download-heading">
			<h2 id="download-heading" ref={heading} tabIndex={-1} className={styles.panelHeading}>
				Your ZIP
			</h2>

			<fieldset className={styles.tools}>
				<legend>Which tool do you use?</legend>
				<div>
					{TOOLS.map((option) => (
						<label key={option.id}>
							<input
								type="radio"
								name="tool"
								value={option.id}
								checked={option.id === tool.id}
								onChange={() => toolStore.set(option.id)}
							/>
							{option.name}
						</label>
					))}
				</div>
			</fieldset>

			<div className={styles.tree}>
				{tool.folder && (
					<p className={styles.root}>
						<FolderIcon />
						{tool.folder}/
					</p>
				)}
				{slugs.length === 0 ? (
					<p className={`${styles.empty} ${tool.folder ? styles.indented : ""}`}>
						Tick a skill to add it here.
					</p>
				) : (
					<ul ref={tree} className={tool.folder ? styles.branches : undefined}>
						{slugs.map((slug, index) => (
							<li key={slug}>
								<span className={styles.folderName}>
									<FolderIcon />
									<span>{slug}/</span>
								</span>
								{onRemove ? (
									<button
										type="button"
										className={styles.textButton}
										aria-label={`Remove ${slug}`}
										onClick={() => remove(slug, index)}
									>
										Remove
									</button>
								) : (
									<input type="hidden" name="skill" value={slug} />
								)}
							</li>
						))}
					</ul>
				)}
			</div>
			{onClear && slugs.length > 0 && (
				<button
					type="button"
					className={`${styles.textButton} ${styles.clearAll}`}
					onClick={() => {
						flushSync(onClear);
						heading.current?.focus();
					}}
				>
					Clear all
				</button>
			)}

			<button
				type="submit"
				className={`action action-primary ${styles.submit}`}
				aria-disabled={empty || undefined}
				aria-busy={busy || undefined}
				onClick={download}
			>
				{busy ? "Preparing ZIP…" : "Download ZIP"}
			</button>

			{current?.error && (
				<p role="alert" className={styles.error}>
					{current.error}
				</p>
			)}
			<p role="status" className={styles.done}>
				{current && !current.error ? `Downloaded ${zipName(slugs)}.` : ""}
			</p>
			{current && !current.error && <NextSteps slugs={slugs} tool={tool} />}
		</section>
	);
}

function NextSteps({ slugs, tool }: { slugs: string[]; tool: Tool }) {
	const [copy, setCopy] = useState<"idle" | "copied" | "blocked">("idle");
	const prompt = starterPrompt(slugs);

	async function copyPrompt() {
		try {
			await navigator.clipboard.writeText(prompt);
			setCopy("copied");
		} catch {
			setCopy("blocked");
		}
	}

	return (
		<div className={styles.next}>
			<ol>
				<li>
					{tool.folder
						? "Unzip it in your project's main folder."
						: "Unzip it where your tool looks for skills."}
				</li>
				<li>Read any scripts before your agent runs them.</li>
				<li>Tell your agent to use the skill.</li>
			</ol>
			<p className={styles.prompt}>{prompt}</p>
			<button type="button" className={`action ${styles.copy}`} onClick={copyPrompt}>
				<span aria-live="polite">{copy === "copied" ? "Copied" : "Copy prompt"}</span>
			</button>
			{copy === "blocked" && (
				<p role="alert" className={styles.error}>
					Copying is blocked in this browser. Select the text instead.
				</p>
			)}
		</div>
	);
}

function FolderIcon() {
	return (
		<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" aria-hidden="true">
			<path d="M3 6.5A1.5 1.5 0 0 1 4.5 5h4l2 2.5h9A1.5 1.5 0 0 1 21 9v8.5a1.5 1.5 0 0 1-1.5 1.5h-15A1.5 1.5 0 0 1 3 17.5z" />
		</svg>
	);
}
