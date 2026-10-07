/**
 * Pure helpers (no Obsidian imports) so they can be unit-tested directly.
 */

export interface DreamCacheLike {
	frontmatter?: Record<string, unknown>;
	tags?: Array<{ tag: string }>;
}

const DREAM_TAG_WORDS = ["dream", "сон", "сны"];

function inlineTagMatches(rawTag: string): boolean {
	const tag = rawTag.toLowerCase().replace(/^#/, "");
	return DREAM_TAG_WORDS.some(w => tag === w || tag.startsWith(`${w}/`));
}

/**
 * Issue #5 guard: a note counts as a dream if it has frontmatter `type: dream`,
 * a dream tag in frontmatter, or an inline #dream / #сон / #сны tag (sub-tags like #dream/lucid included).
 */
export function isDreamNote(cache: DreamCacheLike | null | undefined): boolean {
	const fm = cache?.frontmatter;
	if (fm?.type === "dream") return true;

	if (fm?.tags) {
		const tags = Array.isArray(fm.tags) ? fm.tags : [fm.tags];
		if (tags.some(tag => {
			const s = String(tag).toLowerCase();
			return DREAM_TAG_WORDS.some(w => s.includes(w));
		})) return true;
	}

	return Boolean(cache?.tags?.some(t => inlineTagMatches(t.tag)));
}

/**
 * Issue #7: path for a new dream note; appends " - 2", " - 3", ... when a note
 * for the same date/format already exists.
 */
export function resolveUniqueDreamPath(
	exists: (path: string) => boolean,
	dreamsFolder: string,
	formattedPath: string
): string {
	let filePath = `${dreamsFolder}/${formattedPath}.md`;
	let counter = 2;
	while (exists(filePath)) {
		filePath = `${dreamsFolder}/${formattedPath} - ${counter}.md`;
		counter++;
	}
	return filePath;
}

export const MIN_SUMMARY_SENTENCES = 1;
export const MAX_SUMMARY_SENTENCES = 5;

export function clampSummarySentences(value: unknown): number {
	const n = typeof value === "number" ? value : Number(value);
	if (!Number.isFinite(n)) return 2;
	return Math.min(MAX_SUMMARY_SENTENCES, Math.max(MIN_SUMMARY_SENTENCES, Math.floor(n)));
}

/**
 * Issue #2: the prompt line for the "summary" field. Short dreams (< 60 words)
 * always get a single-sentence logline; otherwise at most `maxSentences`.
 */
export function buildSummaryInstruction(dreamText: string, maxSentences: number): string {
	const wordCount = dreamText.trim().split(/\s+/).filter(Boolean).length;
	const max = wordCount < 60 ? 1 : clampSummarySentences(maxSentences);
	const count = max === 1 ? "exactly 1 sentence" : `1 to ${max} sentences (never more than ${max})`;
	return `A very brief summary of the dream in ${count}, in the dream's language. It must be much shorter than the dream itself. Do NOT copy or paraphrase the original text; extract only the core plot.`;
}

/** Returns the first existing name (so existing localized folders are reused), else `fallback`. */
export function pickExistingName(exists: (name: string) => boolean, names: readonly string[], fallback: string): string {
	for (const name of names) {
		if (exists(name)) return name;
	}
	return fallback;
}
