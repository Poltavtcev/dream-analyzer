import { describe, expect, it } from "bun:test";
import { moment, TFile } from "obsidian";
import {
	isDreamNote,
	resolveUniqueDreamPath,
	buildSummaryInstruction,
	clampSummarySentences
} from "../src/helpers";
import {
	normalizeTemplatePath,
	buildDefaultTemplateContent,
	ensureCustomTemplateFileExists
} from "../src/dreamCreator";
import { t, setLanguage, getLocale } from "../src/i18n";
import { DEFAULT_SETTINGS, DreamAnalyzerSettings } from "../src/types";

describe("Issue #1 & #8: Real Dataview headers in all languages (src/i18n.ts)", () => {
	const headerKeys = [
		"dvTotalDreams", "dvLucidDreams", "dvLucidPercent", "dvTriggerConcept",
		"dvCategory", "dvFrequency", "dvLastSeen", "dvEmotionState",
		"dvAppearances", "dvLastDream", "dvIdeaConcept", "dvType",
		"dvDescription", "dvMentions", "dvDream", "dvDate", "dvLucidType",
		"dvNormalType", "dvCharacters", "dvPlaces", "dvConcepts", "dvDreams"
	] as const;

	it("returns Ukrainian headers when language is uk", () => {
		setLanguage("uk");
		expect(getLocale()).toBe("uk");
		for (const k of headerKeys) {
			const s = t(k);
			expect(s).not.toBe(k);
			expect(s.length > 0).toBe(true);
		}
		expect(t("dvTotalDreams")).toBe("Всього снів");
		expect(t("dvDream")).toBe("Сон");
	});

	it("returns Russian headers when language is ru (#8)", () => {
		setLanguage("ru");
		expect(getLocale()).toBe("ru");
		for (const k of headerKeys) {
			const s = t(k);
			expect(s).not.toBe(k);
			expect(s.length > 0).toBe(true);
		}
		expect(t("dvTotalDreams")).toBe("Всего снов");
		expect(t("dvDream")).toBe("Сон");
	});

	it("returns English headers when language is en", () => {
		setLanguage("en");
		expect(getLocale()).toBe("en");
		for (const k of headerKeys) {
			const s = t(k);
			expect(s).not.toBe(k);
			expect(s.length > 0).toBe(true);
		}
		expect(t("dvTotalDreams")).toBe("Total Dreams");
		expect(t("dvDream")).toBe("Dream");
		setLanguage("auto");
	});
});

describe("Issue #5: Real isDreamNote() guard (src/helpers.ts called by analyzer.ts)", () => {
	it("accepts file with frontmatter type: 'dream'", () => {
		expect(isDreamNote({ frontmatter: { type: "dream" } })).toBe(true);
	});

	it("accepts file with frontmatter tags containing 'dream'", () => {
		expect(isDreamNote({ frontmatter: { type: "note", tags: ["journal", "dream"] } })).toBe(true);
		expect(isDreamNote({ frontmatter: { tags: "dream" } })).toBe(true);
	});

	it("accepts file with frontmatter tags containing Ukrainian 'сон' or Russian 'сны'", () => {
		expect(isDreamNote({ frontmatter: { tags: ["щоденник", "сон"] } })).toBe(true);
		expect(isDreamNote({ frontmatter: { tags: ["дневник", "сны"] } })).toBe(true);
	});

	it("accepts file with inline body tags (#dream, #сон, #сны, including sub-tags like #dream/lucid)", () => {
		expect(isDreamNote({ tags: [{ tag: "#dream" }] })).toBe(true);
		expect(isDreamNote({ tags: [{ tag: "#сон" }] })).toBe(true);
		expect(isDreamNote({ tags: [{ tag: "#сны" }] })).toBe(true);
		expect(isDreamNote({ tags: [{ tag: "#dream/lucid" }] })).toBe(true);
		expect(isDreamNote({ tags: [{ tag: "#сон/усвідомлений" }] })).toBe(true);
	});

	it("rejects non-dream file without dream frontmatter or tag", () => {
		expect(isDreamNote({
			frontmatter: { type: "note", tags: ["work", "meeting"] },
			tags: [{ tag: "#work" }]
		})).toBe(false);
	});

	it("rejects file with null or empty cache", () => {
		expect(isDreamNote(null)).toBe(false);
		expect(isDreamNote(undefined)).toBe(false);
		expect(isDreamNote({})).toBe(false);
	});
});

describe("Issue #6: Custom Date Format formatting", () => {
	it("formats date paths according to moment format presets", () => {
		const date = moment("2026-10-07T12:00:00Z");
		expect(date.format("YYYY-MM-DD")).toBe("2026-10-07");
		expect(date.format("YYYY/MM/YYYY-MM-DD")).toBe("2026/10/2026-10-07");
		expect(date.format("YYYY/MM")).toBe("2026/10");
	});
});

describe("Issue #7: Real resolveUniqueDreamPath() (src/helpers.ts called by dreamCreator.ts)", () => {
	it("creates initial dream without suffix when file does not exist", () => {
		const existing = new Set<string>();
		const path = resolveUniqueDreamPath(p => existing.has(p), "Dreams", "2026-10-07");
		expect(path).toBe("Dreams/2026-10-07.md");
	});

	it("appends ' - 2' suffix for second dream on the same day", () => {
		const existing = new Set<string>(["Dreams/2026-10-07.md"]);
		const path = resolveUniqueDreamPath(p => existing.has(p), "Dreams", "2026-10-07");
		expect(path).toBe("Dreams/2026-10-07 - 2.md");
	});

	it("appends ' - 3' suffix for third dream on the same day", () => {
		const existing = new Set<string>([
			"Dreams/2026-10-07.md",
			"Dreams/2026-10-07 - 2.md"
		]);
		const path = resolveUniqueDreamPath(p => existing.has(p), "Dreams", "2026-10-07");
		expect(path).toBe("Dreams/2026-10-07 - 3.md");
	});
});

describe("Issue #2: Real buildSummaryInstruction() (src/helpers.ts called by analyzer.ts)", () => {
	it("clamps summary sentence setting between 1 and 5", () => {
		expect(clampSummarySentences(0)).toBe(1);
		expect(clampSummarySentences(2)).toBe(2);
		expect(clampSummarySentences(10)).toBe(5);
		expect(clampSummarySentences("invalid")).toBe(2);
	});

	it("short dreams (< 60 words) always ask for exactly 1 sentence, regardless of setting", () => {
		const shortText = "Я йшов уздовж набережної і раптом побачив дельфіна у хмарах.";
		const instruction = buildSummaryInstruction(shortText, 4);
		expect(instruction.includes("exactly 1 sentence")).toBe(true);
	});

	it("longer dreams ask for 1 to N sentences where N is the user setting (default 2 per issue #2)", () => {
		const longText = Array(70).fill("сон").join(" ");
		const instruction2 = buildSummaryInstruction(longText, 2);
		expect(instruction2.includes("1 to 2 sentences (never more than 2)")).toBe(true);

		const instruction3 = buildSummaryInstruction(longText, 3);
		expect(instruction3.includes("1 to 3 sentences (never more than 3)")).toBe(true);
	});
});

describe("Issue #4: Template auto-creation (src/dreamCreator.ts)", () => {
	it("normalizes template paths by appending .md", () => {
		expect(normalizeTemplatePath("Templates/MyTemplate")).toBe("Templates/MyTemplate.md");
		expect(normalizeTemplatePath("Templates/MyTemplate.md")).toBe("Templates/MyTemplate.md");
		expect(normalizeTemplatePath("")).toBe("Templates/Dream Template.md");
	});

	it("buildDefaultTemplateContent uses current locale headers", () => {
		setLanguage("uk");
		const ukContent = buildDefaultTemplateContent();
		expect(ukContent.includes("# Сон")).toBe(true);
		expect(ukContent.includes("> Введіть сюди свій текст сну...")).toBe(true);

		setLanguage("en");
		const enContent = buildDefaultTemplateContent();
		expect(enContent.includes("# Dream")).toBe(true);
		expect(enContent.includes("> Enter your dream text here...")).toBe(true);
		setLanguage("auto");
	});

	it("ensureCustomTemplateFileExists creates the file with default content when missing", async () => {
		const createdFiles: Record<string, string> = {};
		const existingFiles = new Set<string>();

		const mockApp = {
			vault: {
				getAbstractFileByPath: (p: string) => {
					if (existingFiles.has(p) || createdFiles[p]) {
						const f = new TFile();
						f.path = p;
						return f;
					}
					return null;
				},
				createFolder: async () => {},
				create: async (path: string, content: string) => {
					createdFiles[path] = content;
					const f = new TFile();
					f.path = path;
					return f;
				}
			}
		} as unknown as import("obsidian").App;

		const settings: DreamAnalyzerSettings = {
			...DEFAULT_SETTINGS,
			templateFilePath: "Custom/Path/MyDream.md"
		};

		const file = await ensureCustomTemplateFileExists(mockApp, settings);
		expect(file).not.toBeNull();
		expect(createdFiles["Custom/Path/MyDream.md"]).toBeDefined();
		expect(createdFiles["Custom/Path/MyDream.md"].includes("type: dream")).toBe(true);

		// Second call returns existing file without creating again
		const second = await ensureCustomTemplateFileExists(mockApp, settings);
		expect(second).not.toBeNull();
	});
});
