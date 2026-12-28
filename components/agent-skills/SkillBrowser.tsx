"use client";

import Link from "next/link";
import { useDeferredValue, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { flushSync } from "react-dom";
import { DOWNLOAD_PATH } from "@/lib/agent-skills/tools";
import type { SkillSummary } from "@/lib/agent-skills/types";
import DownloadPanel from "./DownloadPanel";
import { shorten } from "./shorten";
import { selectionStore, useStored } from "./stores";
import styles from "./agent-skills.module.css";

const FIRST_PAGE = 30;
const URL_CHANGE = "agent-skills:url";

function subscribeToUrl(listener: () => void) {
	window.addEventListener("popstate", listener);
	window.addEventListener(URL_CHANGE, listener);
	return () => {
		window.removeEventListener("popstate", listener);
		window.removeEventListener(URL_CHANGE, listener);
	};
}

function setParam(name: "q" | "topic" | "all", value: string) {
	const url = new URL(window.location.href);
	if (value) url.searchParams.set(name, value);
	else url.searchParams.delete(name);
	window.history.replaceState(null, "", url);
	window.dispatchEvent(new Event(URL_CHANGE));
}

const count = (n: number) => `${n} ${n === 1 ? "skill" : "skills"}`;

export default function SkillBrowser({ skills }: { skills: SkillSummary[] }) {
	const search = useSyncExternalStore(subscribeToUrl, () => window.location.search, () => "");
	const params = new URLSearchParams(search);
	const query = params.get("q") ?? "";
	const deferredQuery = useDeferredValue(query);
	const showAll = params.has("all");

	const topics = useMemo(() => {
		const totals = new Map<string, number>();
		for (const { topic } of skills) totals.set(topic, (totals.get(topic) ?? 0) + 1);
		return [...totals].sort(([a], [b]) => a.localeCompare(b));
	}, [skills]);
	const requested = params.get("topic") ?? "";
	const topic = topics.some(([name]) => name === requested) ? requested : "";

	// On phones the topics are one scrolling row; keep a restored choice in view.
	const topicRow = useRef<HTMLDivElement>(null);
	useEffect(() => {
		const row = topicRow.current;
		const pressed = row?.querySelector('[aria-pressed="true"]')?.getBoundingClientRect();
		if (!row || !pressed) return;
		const { left, right } = row.getBoundingClientRect();
		if (pressed.left < left || pressed.right > right) row.scrollLeft += pressed.left - left - 24;
	}, [topic]);

	const stored = useStored(selectionStore);
	// Filtering through the catalog drops skills that have left the repository.
	const selected = useMemo(() => {
		const picked = new Set(stored.split(","));
		return skills.map((skill) => skill.slug).filter((slug) => picked.has(slug));
	}, [skills, stored]);
	const picked = new Set(selected);
	const save = (slugs: string[]) => selectionStore.set(slugs.join(","));
	const toggle = (slug: string) =>
		save(picked.has(slug) ? selected.filter((item) => item !== slug) : [...selected, slug]);

	const index = useMemo(
		() =>
			skills.map((skill) => ({
				skill,
				text: `${skill.slug} ${skill.topic} ${skill.description}`.toLowerCase(),
				short: shorten(skill.description, 160),
			})),
		[skills],
	);
	const words = deferredQuery.toLowerCase().split(/\s+/).filter(Boolean);
	const matches = index.filter(
		({ skill, text }) => (!topic || skill.topic === topic) && words.every((word) => text.includes(word)),
	);
	const limited = !showAll && !topic && words.length === 0 && matches.length > FIRST_PAGE;
	const shown = new Set((limited ? matches.slice(0, FIRST_PAGE) : matches).map((entry) => entry.skill.slug));
	const inName = (slug: string) => words.every((word) => slug.includes(word));
	const rows = words.length
		? [...index].sort((a, b) => Number(inName(b.skill.slug)) - Number(inName(a.skill.slug)))
		: index;

	function revealAll() {
		flushSync(() => setParam("all", "1"));
		// The button is gone now, so continue from the first new row.
		document.querySelectorAll<HTMLInputElement>("[data-skill-row] input")[FIRST_PAGE]?.focus();
	}

	return (
		<form method="get" action={DOWNLOAD_PATH} className={styles.browser}>
			<noscript>
				{/* The theme layer outranks the preflight rule that enforces `hidden`. */}
				<style>{"@layer theme{[data-skill-row][hidden]{display:grid!important}[data-needs-js]{display:none!important}}"}</style>
			</noscript>
			<div className={styles.results}>
				<div data-needs-js>
					<label htmlFor="skill-search" className={styles.label}>
						Search skills
					</label>
					{/* No form owner: Enter here must never submit the download. */}
					<input
						id="skill-search"
						type="search"
						form="no-form"
						className={styles.search}
						placeholder={'Try "accessibility" or "code review"'}
						autoComplete="off"
						spellCheck={false}
						value={query}
						onChange={(event) => setParam("q", event.target.value)}
					/>
					<div ref={topicRow} role="group" aria-label="Topic" className={styles.topics}>
						{[["", skills.length] as const, ...topics].map(([name, total]) => (
							<button
								key={name}
								type="button"
								aria-pressed={topic === name}
								onClick={() => setParam("topic", name)}
							>
								{name || "All"} <span>{total}</span>
							</button>
						))}
					</div>
				</div>

				<p className={styles.count} aria-live="polite">
					{count(matches.length)}
				</p>
				{matches.length === 0 && (
					<div className={styles.noResults}>
						<p>No skills match &quot;{deferredQuery}&quot;. Try a shorter word or clear the search.</p>
						<button
							type="button"
							className="action"
							onClick={() => {
								flushSync(() => setParam("q", ""));
								document.getElementById("skill-search")?.focus();
							}}
						>
							Clear search
						</button>
					</div>
				)}

				<ul className={styles.list}>
					{rows.map(({ skill, short }) => (
						<li key={skill.slug} className={styles.row} data-skill-row hidden={!shown.has(skill.slug)}>
							<label className={styles.check}>
								<input
									type="checkbox"
									name="skill"
									value={skill.slug}
									aria-label={skill.slug}
									checked={picked.has(skill.slug)}
									onChange={() => toggle(skill.slug)}
								/>
							</label>
							<div>
								<div className={styles.rowHeading}>
									<Link href={`/agents-skill/${skill.slug}`} prefetch={false}>
										{skill.slug}
									</Link>
									<span>{skill.topic}</span>
								</div>
								<p>{short}</p>
							</div>
						</li>
					))}
				</ul>
				{limited && (
					<button type="button" className={`action ${styles.showAll}`} onClick={revealAll} data-needs-js>
						Show all {count(matches.length)}
					</button>
				)}
			</div>

			<div className={styles.aside}>
				<DownloadPanel
					slugs={selected}
					onRemove={toggle}
					onClear={() => save([])}
				/>
			</div>
			{selected.length > 0 && <SelectionBar label={`${count(selected.length)} picked`} />}
		</form>
	);
}

/** Phones only: the panel is below the whole list there. */
function SelectionBar({ label }: { label: string }) {
	const [panelVisible, setPanelVisible] = useState(false);

	useEffect(() => {
		const panel = document.getElementById("download");
		if (!panel) return;
		const observer = new IntersectionObserver(([entry]) => setPanelVisible(entry.isIntersecting));
		observer.observe(panel);
		return () => observer.disconnect();
	}, []);

	return (
		<div className={styles.bar} data-agent-skills-bar hidden={panelVisible}>
			<span>{label}</span>
			<a
				href="#download"
				className="action action-primary"
				onClick={(event) => {
					// A native hash jump adds a history entry the router cannot restore with Back.
					event.preventDefault();
					const panel = document.getElementById("download");
					panel?.focus({ preventScroll: true });
					panel?.scrollIntoView();
				}}
			>
				Go to download
			</a>
		</div>
	);
}
