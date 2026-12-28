/** Cuts at the last whole word so a description never ends mid-word. */
export function shorten(text: string, max: number): string {
	if (text.length <= max) return text;
	const cut = text.slice(0, max + 1);
	const end = cut.lastIndexOf(" ");
	return `${cut.slice(0, end > 0 ? end : max).replace(/[\s.,;:(–—-]+$/, "")}…`;
}
