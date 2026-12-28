"use client";

import type { MouseEvent } from "react";
import styles from "./agent-skills.module.css";

// A native hash jump makes a history entry the router cannot restore with Back.
// pushState is patched by Next to keep its state on the entry.
function jump(event: MouseEvent) {
	const hash = (event.target as Element).closest("a")?.getAttribute("href");
	if (!hash?.startsWith("#") || event.metaKey || event.ctrlKey || event.shiftKey) return;
	const target = document.getElementById(hash.slice(1));
	if (!target) return;
	event.preventDefault();
	window.history.pushState(null, "", hash);
	target.tabIndex = -1;
	target.focus({ preventScroll: true });
	target.scrollIntoView();
}

/** `html` must already be sanitised. */
export default function SkillMarkdown({ html }: { html: string }) {
	return (
		<div className={`prose ${styles.markdown}`} onClick={jump} dangerouslySetInnerHTML={{ __html: html }} />
	);
}
