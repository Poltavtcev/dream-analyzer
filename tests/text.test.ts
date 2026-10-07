import { describe, expect, it } from "bun:test";
import {
	extractDreamTextOnly,
	findAiSectionIndex,
	replaceAiSection,
	stripAiSection,
	limitSentences,
	AI_SECTION_HEADERS,
	DREAM_HEADER_TITLES,
	DREAM_PLACEHOLDERS
} from "../src/text";

describe("extractDreamTextOnly (src/text.ts)", () => {
	it("strips standard YAML frontmatter", () => {
		const raw = `---
type: dream
date: 2026-10-07
lucid: true
tags:
  - dream
  - lucid
---

Сьогодні мені наснився дивний сон про старе місто на скелі біля моря.`;

		const cleaned = extractDreamTextOnly(raw);
		expect(cleaned).toBe("Сьогодні мені наснився дивний сон про старе місто на скелі біля моря.");
		expect(cleaned.includes("---")).toBe(false);
		expect(cleaned.includes("type: dream")).toBe(false);
	});

	it("strips Ukrainian '# AI аналіз' section and all trailing content", () => {
		const raw = `---
type: dream
---
Я летів над зеленим каньйоном і бачив величезний міст.

# AI аналіз
## Короткий опис
Сон про політ над каньйоном.
## Персонажі
- [[Птах]]
## Можливі зв'язки
- [[Сон 2026-09-01]]`;

		const cleaned = extractDreamTextOnly(raw);
		expect(cleaned).toBe("Я летів над зеленим каньйоном і бачив величезний міст.");
		expect(cleaned.includes("AI аналіз")).toBe(false);
		expect(cleaned.includes("Птах")).toBe(false);
		expect(cleaned.includes("Можливі зв'язки")).toBe(false);
	});

	it("strips Russian '# AI анализ' section and all trailing content (#8)", () => {
		const raw = `---
type: dream
---
Мне снился старый маяк на северном мысу.

# AI анализ
## Краткое описание
Сон о маяке и тумане.
## Персонажи
- [[Смотритель]]`;

		const cleaned = extractDreamTextOnly(raw);
		expect(cleaned).toBe("Мне снился старый маяк на северном мысу.");
		expect(cleaned.includes("AI анализ")).toBe(false);
		expect(cleaned.includes("Смотритель")).toBe(false);
	});

	it("strips English '# AI Analysis' section and all trailing content", () => {
		const raw = `---
type: dream
---
I was walking through an ancient library with floating books.

# AI Analysis
## Summary
Walking in a mystical library with flying manuscripts.
## Characters
- [[Librarian]]`;

		const cleaned = extractDreamTextOnly(raw);
		expect(cleaned).toBe("I was walking through an ancient library with floating books.");
		expect(cleaned.includes("AI Analysis")).toBe(false);
		expect(cleaned.includes("Librarian")).toBe(false);
	});

	it("removes document headers '# Сон' and '# Dream'", () => {
		const raw = `---
type: dream
---
# Сон
Ми стояли на березі гірського озера під зоряним небом.`;

		const cleaned = extractDreamTextOnly(raw);
		expect(cleaned).toBe("Ми стояли на березі гірського озера під зоряним небом.");
		expect(cleaned.includes("# Сон")).toBe(false);
	});

	it("removes English '# Dream' header", () => {
		const raw = `---
type: dream
---
# Dream
Walking in the foggy forest during twilight.`;

		const cleaned = extractDreamTextOnly(raw);
		expect(cleaned).toBe("Walking in the foggy forest during twilight.");
		expect(cleaned.includes("# Dream")).toBe(false);
	});

	it("removes template placeholder text in Ukrainian, Russian and English", () => {
		const rawUk = `# Сон\n> Введіть сюди свій текст сну...\nРеальний текст сну після пробудження.`;
		expect(extractDreamTextOnly(rawUk)).toBe("Реальний текст сну після пробудження.");

		const rawRu = `# Сон\n> Введите здесь текст сна...\nРеальный текст сна после пробуждения.`;
		expect(extractDreamTextOnly(rawRu)).toBe("Реальный текст сна после пробуждения.");

		const rawEn = `# Dream\n> Enter your dream text here...\nActual dream notes recorded in the morning.`;
		expect(extractDreamTextOnly(rawEn)).toBe("Actual dream notes recorded in the morning.");
	});

	it("strips blockquote markers '>' leaving clean prose for LLM/Embeddings", () => {
		const raw = `---
type: dream
---
> Перша лінія сну про космічний корабель.
> Друга лінія сну про відкритий космос.
Звичайна лінія без лапок.`;

		const cleaned = extractDreamTextOnly(raw);
		expect(cleaned).toBe("Перша лінія сну про космічний корабель.\nДруга лінія сну про відкритий космос.\nЗвичайна лінія без лапок.");
		expect(cleaned.includes(">")).toBe(false);
	});

	it("returns empty string when note contains only template placeholders and headers", () => {
		const raw = `---
type: dream
date: 2026-10-07
---
# Сон
> Введіть сюди свій текст сну...
`;
		const cleaned = extractDreamTextOnly(raw);
		expect(cleaned).toBe("");
		expect(cleaned.length < 10).toBe(true);
	});

	it("handles note without YAML frontmatter gracefully", () => {
		const raw = `Сон про білого коня у високій траві на схилі пагорба.`;
		expect(extractDreamTextOnly(raw)).toBe("Сон про білого коня у високій траві на схилі пагорба.");
	});

	it("handles malformed frontmatter gracefully", () => {
		const raw = `--- no closing frontmatter\nТекст сну без закриття frontmatter.`;
		expect(extractDreamTextOnly(raw)).toBe("--- no closing frontmatter\nТекст сну без закриття frontmatter.");
	});
});

describe("AI section helpers (replaceAiSection, stripAiSection)", () => {
	it("finds the AI section index for all supported locales", () => {
		expect(findAiSectionIndex("text\n# AI аналіз\nmore")).toBe(5);
		expect(findAiSectionIndex("text\n# AI анализ\nmore")).toBe(5);
		expect(findAiSectionIndex("text\n# AI Analysis\nmore")).toBe(5);
		expect(findAiSectionIndex("text without AI")).toBe(-1);
	});

	it("replaces existing AI section cleanly, preserving body text", () => {
		const original = `# Сон\nЯ йшов лісом.\n\n# AI аналіз\n## Старий опис`;
		const next = replaceAiSection(original, "# AI Analysis\n## New summary");
		expect(next).toBe("# Сон\nЯ йшов лісом.\n\n# AI Analysis\n## New summary");
	});

	it("appends AI section if absent", () => {
		const original = `# Сон\nЯ йшов лісом.`;
		const next = replaceAiSection(original, "# AI аналіз\n## Опис");
		expect(next).toBe("# Сон\nЯ йшов лісом.\n\n# AI аналіз\n## Опис");
	});

	it("stripAiSection cuts off AI section and trims the remaining body", () => {
		const note = `# Сон\nТекст сну.\n\n# AI анализ\n## Краткое описание\n...`;
		expect(stripAiSection(note)).toBe("# Сон\nТекст сну.");
		expect(stripAiSection("# Сон\nБез аналізу.")).toBe("# Сон\nБез аналізу.");
	});
});

describe("Issue #2: limitSentences safety net", () => {
	const threeSentences = "First sentence. Second sentence! Third sentence? Fourth sentence.";

	it("keeps at most N sentences", () => {
		expect(limitSentences(threeSentences, 1)).toBe("First sentence.");
		expect(limitSentences(threeSentences, 2)).toBe("First sentence. Second sentence!");
		expect(limitSentences(threeSentences, 3)).toBe("First sentence. Second sentence! Third sentence?");
	});

	it("handles Cyrillic sentences with abbreviations and multiple punctuation", () => {
		const text = "Сьогодні я летів над морем... Це було дивно!? Потім я прокинувся. Четверте речення.";
		expect(limitSentences(text, 2)).toBe("Сьогодні я летів над морем... Це було дивно!?");
	});

	it("handles edge cases (text with fewer sentences, invalid limit, empty string)", () => {
		expect(limitSentences("Just one sentence.", 5)).toBe("Just one sentence.");
		expect(limitSentences("", 2)).toBe("");
		expect(limitSentences("Single sentence", 0)).toBe("Single sentence");
	});
});
