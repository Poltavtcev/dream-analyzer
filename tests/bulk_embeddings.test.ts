import { describe, expect, it, mock, spyOn } from "bun:test";
import { App, TFile, TFolder, Vault } from "obsidian";
import * as apiModule from "../src/api";
import { syncUnindexedDreams, clearMemoryCache } from "../src/embeddings";
import { DreamAnalyzerSettings, DEFAULT_SETTINGS } from "../src/types";

describe("Issue #9: syncUnindexedDreams bulk indexing (src/embeddings.ts)", () => {
	it("cleans raw content and strips YAML/AI sections before calling getEmbedding", async () => {
		clearMemoryCache();

		// Record all payloads sent to getEmbedding
		const capturedEmbedPayloads: string[] = [];

		const getEmbeddingSpy = spyOn(apiModule, "getEmbedding").mockImplementation(
			async (_key: string, _model: string, text: string) => {
				capturedEmbedPayloads.push(text);
				return [0.1, 0.2, 0.3];
			}
		);

		// Prepare mock files
		const rawDreamContent = `---
type: dream
date: 2026-10-07
tags:
  - dream
---
# Сон
> Введіть сюди свій текст сну...
> Мені наснилося, що я знайшов потаємні двері за старою книжковою полицею.

# AI аналіз
## Короткий опис
Сон про потаємні двері.
## Персонажі
- [[Книгар]]
`;

		const dreamFile = new TFile();
		dreamFile.path = "Dreams/Сни/2026-10-07.md";
		dreamFile.name = "2026-10-07.md";
		dreamFile.basename = "2026-10-07";
		dreamFile.extension = "md";

		const dreamsFolder = new TFolder();
		dreamsFolder.path = "Dreams/Сни";
		dreamsFolder.name = "Сни";
		dreamsFolder.children = [dreamFile];

		const filesMap = new Map<string, string>();
		filesMap.set("Dreams/Сни/2026-10-07.md", rawDreamContent);

		const mockApp = {
			vault: {
				getAbstractFileByPath: (path: string) => {
					if (path === "Dreams/Сни") return dreamsFolder;
					return null;
				},
				read: async (file: TFile) => filesMap.get(file.path) || "",
				createFolder: async () => {},
				create: async () => {},
				modify: async () => {},
				adapter: {
					exists: async () => false,
					write: async () => {},
					read: async () => "[]"
				}
			},
			metadataCache: {
				getFileCache: (file: TFile) => {
					if (file.path === "Dreams/Сни/2026-10-07.md") {
						return {
							frontmatter: {
								type: "dream",
								date: "2026-10-07",
								characters: ["[[Книгар]]"]
							}
						};
					}
					return null;
				}
			}
		} as unknown as App;

		const settings: DreamAnalyzerSettings = {
			...DEFAULT_SETTINGS,
			dreamsFolder: "Dreams"
		};

		const result = await syncUnindexedDreams(mockApp, "test-api-key", settings);

		// 1. Verify getEmbedding was called
		expect(capturedEmbedPayloads.length).toBe(1);

		const payload = capturedEmbedPayloads[0];

		// 2. CRITICAL ACCEPTANCE CRITERIA:
		// Payload MUST NOT contain YAML frontmatter
		expect(payload.includes("---")).toBe(false);
		expect(payload.includes("type: dream")).toBe(false);

		// Payload MUST NOT contain previous AI analysis
		expect(payload.includes("# AI аналіз")).toBe(false);
		expect(payload.includes("Короткий опис")).toBe(false);
		expect(payload.includes("[[Книгар]]")).toBe(false);

		// Payload MUST NOT contain placeholder text or blockquote '>'
		expect(payload.includes("Введіть сюди свій текст сну")).toBe(false);
		expect(payload.includes(">")).toBe(false);

		// Payload MUST contain clean dream text
		expect(payload).toBe("Мені наснилося, що я знайшов потаємні двері за старою книжковою полицею.");

		// Verify result item has vector and metadata
		expect(result.length).toBe(1);
		expect(result[0].file).toBe("Dreams/Сни/2026-10-07.md");
		expect(result[0].vector).toEqual([0.1, 0.2, 0.3]);

		getEmbeddingSpy.mockRestore();
	});

	it("skips unindexed files with empty or short content (< 10 chars) without calling getEmbedding", async () => {
		clearMemoryCache();

		const capturedEmbedPayloads: string[] = [];
		const getEmbeddingSpy = spyOn(apiModule, "getEmbedding").mockImplementation(
			async (_key: string, _model: string, text: string) => {
				capturedEmbedPayloads.push(text);
				return [0.1, 0.2, 0.3];
			}
		);

		// Template-only file with no actual dream text
		const emptyDreamContent = `---
type: dream
date: 2026-10-08
---
# Сон
> Введіть сюди свій текст сну...
`;

		const stubFile = new TFile();
		stubFile.path = "Dreams/Сни/2026-10-08.md";
		stubFile.name = "2026-10-08.md";
		stubFile.basename = "2026-10-08";
		stubFile.extension = "md";

		const dreamsFolder = new TFolder();
		dreamsFolder.path = "Dreams/Сни";
		dreamsFolder.name = "Сни";
		dreamsFolder.children = [stubFile];

		const mockApp = {
			vault: {
				getAbstractFileByPath: (path: string) => {
					if (path === "Dreams/Сни") return dreamsFolder;
					return null;
				},
				read: async () => emptyDreamContent,
				adapter: {
					exists: async () => false,
					write: async () => {},
					read: async () => "[]"
				}
			},
			metadataCache: {
				getFileCache: () => ({
					frontmatter: { type: "dream", date: "2026-10-08" }
				})
			}
		} as unknown as App;

		const settings: DreamAnalyzerSettings = {
			...DEFAULT_SETTINGS,
			dreamsFolder: "Dreams"
		};

		const result = await syncUnindexedDreams(mockApp, "test-api-key", settings);

		// getEmbedding must NOT be called for empty/stub dream
		expect(capturedEmbedPayloads.length).toBe(0);
		expect(result.length).toBe(0);

		getEmbeddingSpy.mockRestore();
	});

	it("skips files that are not of type 'dream'", async () => {
		clearMemoryCache();

		const capturedEmbedPayloads: string[] = [];
		const getEmbeddingSpy = spyOn(apiModule, "getEmbedding").mockImplementation(
			async (_key: string, _model: string, text: string) => {
				capturedEmbedPayloads.push(text);
				return [0.1, 0.2, 0.3];
			}
		);

		const nonDreamFile = new TFile();
		nonDreamFile.path = "Dreams/Сни/Notes.md";
		nonDreamFile.name = "Notes.md";
		nonDreamFile.basename = "Notes";
		nonDreamFile.extension = "md";

		const dreamsFolder = new TFolder();
		dreamsFolder.path = "Dreams/Сни";
		dreamsFolder.name = "Сни";
		dreamsFolder.children = [nonDreamFile];

		const mockApp = {
			vault: {
				getAbstractFileByPath: (path: string) => {
					if (path === "Dreams/Сни") return dreamsFolder;
					return null;
				},
				read: async () => "Just some regular notes in the folder",
				adapter: {
					exists: async () => false,
					write: async () => {},
					read: async () => "[]"
				}
			},
			metadataCache: {
				getFileCache: () => ({
					frontmatter: { type: "note" } // Not "dream"
				})
			}
		} as unknown as App;

		const settings: DreamAnalyzerSettings = {
			...DEFAULT_SETTINGS,
			dreamsFolder: "Dreams"
		};

		await syncUnindexedDreams(mockApp, "test-api-key", settings);
		expect(capturedEmbedPayloads.length).toBe(0);

		getEmbeddingSpy.mockRestore();
	});
});
