import { useSyncExternalStore } from "react";

/** A string kept for the browser session. Still works in memory when storage is blocked. */
function sessionValue(key: string) {
	let value: string | undefined;
	const listeners = new Set<() => void>();
	return {
		subscribe(listener: () => void) {
			listeners.add(listener);
			return () => listeners.delete(listener);
		},
		get() {
			if (value === undefined) {
				try {
					value = sessionStorage.getItem(key) ?? "";
				} catch {
					value = "";
				}
			}
			return value;
		},
		set(next: string) {
			value = next;
			try {
				sessionStorage.setItem(key, next);
			} catch {
				// Blocked or full: the in-memory value is enough for this visit.
			}
			listeners.forEach((listener) => listener());
		},
	};
}

export const selectionStore = sessionValue("agent-skills:selection");
export const toolStore = sessionValue("agent-skills:tool");

export function useStored(store: ReturnType<typeof sessionValue>): string {
	return useSyncExternalStore(store.subscribe, store.get, () => "");
}

const never = () => () => {};

/** False in server HTML, so controls stay usable without JavaScript. */
export function useHydrated(): boolean {
	return useSyncExternalStore(never, () => true, () => false);
}
