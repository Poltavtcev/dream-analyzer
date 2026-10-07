/**
 * Shared pure text helpers for dream content processing.
 * Lives in its own module with ZERO imports to avoid circular dependencies
 * between analyzer.ts, embeddings.ts and resetManager.ts.
 *
 * IMPORTANT: the constants below must stay in sync with the `tplAiHeader`,
 * `tplDreamHeader` and `tplPlaceholder` strings of every locale in i18n.ts
 * (tests/i18n.test.ts enforces this). If a header is missing here, an old
 * AI section would leak into text sent to the embeddings/chat API.
 */

/** "# AI ..." section headers written by the plugin, one per locale. */
export const AI_SECTION_HEADERS: readonly string[] = ["# AI аналіз", "# AI анализ", "# AI Analysis"];

/** Titles of the "# Dream" header written by the plugin (ru and uk share "Сон"). */
export const DREAM_HEADER_TITLES: readonly string[] = ["Сон", "Dream"];

/** Template placeholder lines (without the leading "> "). */
export const DREAM_PLACEHOLDERS: readonly string[] = [
	"Введіть сюди свій текст сну...",
	"Введите здесь текст сна...",
	"Enter your dream text here..."
];

function escapeRegExp(s: string): string {
	return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

/** Index of the earliest AI section header in `body`, or -1 if there is none. */
export function findAiSectionIndex(body: string): number {
	let best = -1;
	for (const header of AI_SECTION_HEADERS) {
		const idx = body.indexOf(header);
		if (idx !== -1 && (best === -1 || idx < best)) best = idx;
	}
	return best;
}

/** Replaces an existing AI section (and everything after it) with `aiText`; appends it if absent. */
export function replaceAiSection(content: string, aiText: string): string {
	const idx = findAiSectionIndex(content);
	const block = aiText.trim();
	if (idx === -1) return `${content}\n\n${block}`;
	return content.slice(0, idx) + block;
}

/** Removes the AI section (and everything after it). Returns the content unchanged if there is none. */
export function stripAiSection(content: string): string {
	const idx = findAiSectionIndex(content);
	if (idx === -1) return content;
	return content.slice(0, idx).trim();
}

/**
 * Extracts only the dream narrative text from a full file, stripping YAML
 * frontmatter, AI analysis sections, standard dream headers, placeholder
 * text, and blockquote markers.
 */
export function extractDreamTextOnly(fullFileContent: string): string {
	// Strip YAML frontmatter if present
	let body = fullFileContent;
	if (body.startsWith("---")) {
		const endIdx = body.indexOf("---", 3);
		if (endIdx !== -1) {
			body = body.slice(endIdx + 3);
		}
	}

	// Cut off previous AI analysis section (any locale)
	const aiIdx = findAiSectionIndex(body);
	if (aiIdx !== -1) {
		body = body.slice(0, aiIdx);
	}

	// Remove standard headers like "# Сон" or "# Dream"
	for (const title of DREAM_HEADER_TITLES) {
		body = body.replace(new RegExp(`^#\\s*${escapeRegExp(title)}\\s*$`, "gm"), "");
	}

	// Clean up placeholder text if user forgot to remove it
	for (const placeholder of DREAM_PLACEHOLDERS) {
		body = body.replace(new RegExp(`>\\s*${escapeRegExp(placeholder)}`, "gi"), "");
	}

	// Strip blockquote markers '>' so API receives clean prose
	body = body.replace(/^>\s?/gm, "");

	return body.trim();
}

/**
 * Keeps at most `max` sentences of `text` (code-level safety net for issue #2:
 * a model may ignore the length instruction in the prompt).
 * A sentence ends at . ! ? … followed by whitespace or end of text.
 */
export function limitSentences(text: string, max: number): string {
	const trimmed = (text || "").trim();
	if (!trimmed || !Number.isFinite(max) || max < 1) return trimmed;

	const limit = Math.floor(max);
	let count = 0;
	let i = 0;
	while (i < trimmed.length) {
		const ch = trimmed[i];
		if (ch === "." || ch === "!" || ch === "?" || ch === "…") {
			let j = i + 1;
			while (j < trimmed.length && ".!?…".includes(trimmed[j])) j++; // "?!" / "..."
			while (j < trimmed.length && "\"'»”)]".includes(trimmed[j])) j++; // closing quotes
			if (j >= trimmed.length || /\s/.test(trimmed[j])) {
				count++;
				if (count >= limit) return trimmed.slice(0, j).trim();
			}
			i = j;
			continue;
		}
		i++;
	}
	return trimmed;
}
