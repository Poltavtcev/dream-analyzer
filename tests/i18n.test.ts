import { describe, expect, it } from "bun:test";
import { t, strings, setLanguage, getLocale, LOCALES, Locale } from "../src/i18n";
import { AI_SECTION_HEADERS, DREAM_HEADER_TITLES, DREAM_PLACEHOLDERS } from "../src/text";

describe("i18n completeness and parity (src/i18n.ts)", () => {
	it("all three dictionaries (uk, ru, en) share the EXACT same set of keys", () => {
		const ukKeys = Object.keys(strings.uk).sort();
		const ruKeys = Object.keys(strings.ru).sort();
		const enKeys = Object.keys(strings.en).sort();

		expect(ruKeys).toEqual(ukKeys);
		expect(enKeys).toEqual(ukKeys);
	});

	it("no string in any locale is empty or whitespace-only", () => {
		for (const loc of LOCALES) {
			const dict = strings[loc];
			for (const [k, v] of Object.entries(dict)) {
				expect(typeof v).toBe("string");
				expect((v as string).trim().length).toBeGreaterThan(0);
			}
		}
	});

	it("t() substitutes variables properly across all locales", () => {
		setLanguage("uk");
		expect(t("rebuildSuccess", { count: 42 })).toBe("Оновлено ембедінги для 42 сутностей!");

		setLanguage("ru");
		expect(t("rebuildSuccess", { count: 42 })).toBe("Обновлены эмбеддинги для 42 сущностей!");

		setLanguage("en");
		expect(t("rebuildSuccess", { count: 42 })).toBe("Updated embeddings for 42 entities!");
		setLanguage("auto");
	});

	it("AI headers, dream headers, and placeholders in i18n are accounted for in text.ts constants", () => {
		// Crucial safety invariant: if an i18n locale adds a new header, text.ts must know about it
		// so extractDreamTextOnly() never leaks raw headers to the API
		for (const loc of LOCALES) {
			const dict = strings[loc];

			// AI header must be registered in AI_SECTION_HEADERS
			expect(AI_SECTION_HEADERS.includes(dict.tplAiHeader)).toBe(true);

			// Dream header title must be in DREAM_HEADER_TITLES
			const dreamTitle = dict.tplDreamHeader.replace(/^#\s*/, "").trim();
			expect(DREAM_HEADER_TITLES.includes(dreamTitle)).toBe(true);

			// Placeholder (without "> ") must be in DREAM_PLACEHOLDERS
			const placeholderClean = dict.tplPlaceholder.replace(/^>\s*/, "").trim();
			expect(DREAM_PLACEHOLDERS.includes(placeholderClean)).toBe(true);
		}
	});
});
