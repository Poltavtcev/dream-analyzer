import { App, TFile, Notice, Modal, Setting, moment } from "obsidian";
import { DreamAnalyzerSettings, ENTITY_TYPES, ENTITY_FOLDER_NAMES } from "./types";
import { t, tList, getLocale } from "./i18n";
import { getDreamsSubfolder, getEntitiesSubfolder } from "./embeddings";
import { resolveUniqueDreamPath } from "./helpers";

interface TypedMoment {
	format(fmt: string): string;
	day(): number;
	month(): number;
	isValid(): boolean;
}

function getMoment(date?: string | number | Date | string[], format?: string | string[]): TypedMoment {
	const fn = moment as unknown as (d?: unknown, f?: unknown) => TypedMoment;
	return fn(date, format);
}

async function ensureFolder(app: App, path: string): Promise<void> {
	const parts = path.trim().replace(/\/$/, "").split('/');
	let current = "";
	for (const part of parts) {
		if (!part) continue;
		current = current === "" ? part : `${current}/${part}`;
		if (!app.vault.getAbstractFileByPath(current)) {
			await app.vault.createFolder(current);
		}
	}
}

export class DatePickerModal extends Modal {
	private onSubmit: (dateStr: string) => void;

	constructor(app: App, onSubmit: (dateStr: string) => void) {
		super(app);
		this.onSubmit = onSubmit;
	}

	onOpen() {
		const { contentEl } = this;
		contentEl.createEl("h2", { text: t("dateModalTitle") });

		let selectedDate = getMoment().format("YYYY-MM-DD");

		new Setting(contentEl)
			.setName(t("dateModalLabel"))
			.addText(text => {
				text.inputEl.type = "date";
				text.setValue(selectedDate);
				text.onChange(value => {
					if (value) selectedDate = value;
				});
			});

		new Setting(contentEl)
			.addButton(btn => btn
				.setButtonText(t("dateModalButton"))
				.setCta()
				.onClick(() => {
					this.close();
					this.onSubmit(selectedDate);
				}));
	}

	onClose() {
		const { contentEl } = this;
		contentEl.empty();
	}
}

export async function createDreamNoteForDate(
	app: App,
	settings: DreamAnalyzerSettings,
	targetDateInput?: string
): Promise<TFile | void> {
	const now = targetDateInput ? getMoment(targetDateInput, ["YYYY-MM-DD", "D.MM.YYYY", "DD.MM.YYYY"]) : getMoment();
	if (!now.isValid()) {
		new Notice(t("errInvalidDate"));
		return;
	}

	const dateStr = now.format("YYYY-MM-DD");
	const dreamsFolder = getDreamsSubfolder(app, settings);
	await ensureFolder(app, dreamsFolder);

	const formattedPath = now.format(settings.dateFormat || "YYYY/MM - MMMM/D.MM.YYYY dddd");
	const filePath = resolveUniqueDreamPath(
		p => app.vault.getAbstractFileByPath(p) instanceof TFile,
		dreamsFolder,
		formattedPath
	);
	const parentFolder = filePath.substring(0, filePath.lastIndexOf("/"));
	await ensureFolder(app, parentFolder);

	let finalContent = "";
	const customTemplatePath = settings.templateFilePath?.trim();
	if (customTemplatePath) {
		const templateFile = await ensureCustomTemplateFileExists(app, settings);
		if (templateFile instanceof TFile) {
			const customContent = await app.vault.read(templateFile);
			// Safely replace Templater date tag with actual target date to fix date drift bugs
			finalContent = customContent.replace(/<%\s*tp\.file\.creation_date\([^)]*\)\s*%>/g, dateStr);
		}
	}

	if (!finalContent) {
		const dreamHeader = t("tplDreamHeader");
		const placeholder = t("tplPlaceholder");
		const aiHeader = t("tplAiHeader");
		const summaryHeader = t("tplSummaryHeader");
		const connectionsHeader = t("tplConnectionsHeader");

		finalContent = `---
type: dream
date: ${dateStr}
lucid: false
entities_checked: false
characters: []
places: []
objects: []
emotions: []
symbols: []
concepts: []
keywords: []
---

${dreamHeader}

${placeholder}

${aiHeader}

${summaryHeader}

-

${connectionsHeader}

-
`;
	}

	const newFile = await app.vault.create(filePath, finalContent);
	new Notice(t("dreamCreated"));

	const leaf = app.workspace.getLeaf(true);
	await leaf.openFile(newFile);

	await ensureDreamDashboard(app, settings);
	await ensureEntityIndexes(app, settings);

	return newFile;
}

export async function createTodayDreamNote(
	app: App,
	settings: DreamAnalyzerSettings
): Promise<TFile | void> {
	return await createDreamNoteForDate(app, settings);
}

export async function ensureDreamDashboard(app: App, settings: DreamAnalyzerSettings): Promise<void> {
	const dreamsBase = settings.dreamsFolder.trim().replace(/\/$/, "") || "Dreams";
	const dashboardFileName = t("dashboardFileName");
	const targetPath = `${dreamsBase}/${dashboardFileName}`;

	const dreamsSubfolder = getDreamsSubfolder(app, settings);
	const entitiesSubfolder = getEntitiesSubfolder(app, settings);

	const existingFile = app.vault.getAbstractFileByPath(targetPath);

	const content = `${t("dashboardTitle")}

${t("dashboardCallout")}

${t("dashboardSectionStats")}

\`\`\`dataview
TABLE WITHOUT ID
length(rows) AS "${t("dvTotalDreams")}",
length(filter(rows, (r) => r.lucid)) AS "${t("dvLucidDreams")}",
round(length(filter(rows, (r) => r.lucid)) / length(rows) * 100, 1) + "%" AS "${t("dvLucidPercent")}"
FROM "${dreamsSubfolder}"
WHERE type = "dream"
GROUP BY type
\`\`\`

${t("dashboardSectionSigns")}

\`\`\`dataview
TABLE WITHOUT ID
file.link AS "${t("dvTriggerConcept")}",
entity_type AS "${t("dvCategory")}",
dream_count AS "${t("dvFrequency")}",
last_seen AS "${t("dvLastSeen")}"
FROM "${entitiesSubfolder}"
WHERE type = "entity" AND contains(list("character", "place", "symbol", "object"), entity_type)
SORT dream_count DESC
LIMIT 15
\`\`\`

${t("dashboardSectionEmotions")}

\`\`\`dataview
TABLE WITHOUT ID
file.link AS "${t("dvEmotionState")}",
dream_count AS "${t("dvAppearances")}",
last_seen AS "${t("dvLastDream")}"
FROM "${entitiesSubfolder}"
WHERE entity_type = "emotion"
SORT dream_count DESC
LIMIT 15
\`\`\`

${t("dashboardSectionCreative")}

\`\`\`dataview
TABLE WITHOUT ID
file.link AS "${t("dvIdeaConcept")}",
entity_type AS "${t("dvType")}",
description AS "${t("dvDescription")}",
dream_count AS "${t("dvMentions")}"
FROM "${entitiesSubfolder}"
WHERE type = "entity" AND contains(list("concept", "character", "place"), entity_type) AND length(description) > 0
SORT dream_count DESC
LIMIT 20
\`\`\`

${t("dashboardSectionLucid")}

\`\`\`dataview
TABLE WITHOUT ID
file.link AS "${t("dvDream")}",
date AS "${t("dvDate")}"
FROM "${dreamsSubfolder}"
WHERE type = "dream" AND lucid = true
SORT date DESC
\`\`\`

${t("dashboardSectionRecent")}

\`\`\`dataview
TABLE WITHOUT ID
file.link AS "${t("dvDream")}",
date AS "${t("dvDate")}",
choice(lucid, "${t("dvLucidType")}", "${t("dvNormalType")}") AS "${t("dvType")}",
characters AS "${t("dvCharacters")}",
places AS "${t("dvPlaces")}",
concepts AS "${t("dvConcepts")}"
FROM "${dreamsSubfolder}"
WHERE type = "dream"
SORT date DESC
LIMIT 10
\`\`\`
`;

	if (existingFile instanceof TFile) {
		await app.vault.modify(existingFile, content);
	} else {
		await app.vault.create(targetPath, content);
	}
}

export async function ensureEntityIndexes(app: App, settings: DreamAnalyzerSettings): Promise<void> {
	const dreamsBase = settings.dreamsFolder.trim().replace(/\/$/, "") || "Dreams";
	const indexFolderSubname = t("indexFolderSubname");
	const indexFolderPath = `${dreamsBase}/${indexFolderSubname}`;

	await ensureFolder(app, indexFolderPath);

	const baseEntitiesFolder = getEntitiesSubfolder(app, settings);
	const lang = getLocale();

	// Clean up old "! Індекс.md" files if created inside category folders by previous versions using trashFile
	for (const type of ENTITY_TYPES) {
		const categoryFolder = `${baseEntitiesFolder}/${type.folder}`;
		const oldPath = `${categoryFolder}/! Індекс.md`;
		const oldFile = app.vault.getAbstractFileByPath(oldPath);
		if (oldFile instanceof TFile) {
			await app.fileManager.trashFile(oldFile);
		}
	}

	const ukIndexFiles = [
		{ name: "Індекс персонажів.md", header: "# Персонажі", field: "characters" as const },
		{ name: "Індекс місць.md", header: "# Місця", field: "places" as const },
		{ name: "Індекс предметів.md", header: "# Предмети", field: "objects" as const },
		{ name: "Індекс емоцій.md", header: "# Емоції", field: "emotions" as const },
		{ name: "Індекс символів.md", header: "# Символи", field: "symbols" as const },
		{ name: "Індекс концептів.md", header: "# Концепти", field: "concepts" as const },
		{ name: "Всі сутності.md", header: "# Всі сутності", field: null }
	];
	const ruIndexFiles = [
		{ name: "Индекс персонажей.md", header: "# Персонажи", field: "characters" as const },
		{ name: "Индекс мест.md", header: "# Места", field: "places" as const },
		{ name: "Индекс предметов.md", header: "# Предметы", field: "objects" as const },
		{ name: "Индекс эмоций.md", header: "# Эмоции", field: "emotions" as const },
		{ name: "Индекс символов.md", header: "# Символы", field: "symbols" as const },
		{ name: "Индекс концептов.md", header: "# Концепты", field: "concepts" as const },
		{ name: "Все сущности.md", header: "# Все сущности", field: null }
	];
	const enIndexFiles = [
		{ name: "Character Index.md", header: "# Characters", field: "characters" as const },
		{ name: "Place Index.md", header: "# Places", field: "places" as const },
		{ name: "Object Index.md", header: "# Objects", field: "objects" as const },
		{ name: "Emotion Index.md", header: "# Emotions", field: "emotions" as const },
		{ name: "Symbol Index.md", header: "# Symbols", field: "symbols" as const },
		{ name: "Concept Index.md", header: "# Concepts", field: "concepts" as const },
		{ name: "All Entities.md", header: "# All Entities", field: null }
	];

	const indexFilesInfo = lang === "uk" ? ukIndexFiles : lang === "ru" ? ruIndexFiles : enIndexFiles;

	const typeCol = t("dvType");
	const dreamsCol = t("dvDreams");
	const lastSeenCol = t("dvLastSeen");

	for (const info of indexFilesInfo) {
		const filePath = `${indexFolderPath}/${info.name}`;
		let targetFromFolder = baseEntitiesFolder;
		if (info.field) {
			const candidates = [
				ENTITY_FOLDER_NAMES.uk[info.field],
				ENTITY_FOLDER_NAMES.ru[info.field],
				ENTITY_FOLDER_NAMES.en[info.field]
			];
			const actual = candidates.find(n => Boolean(app.vault.getAbstractFileByPath(`${baseEntitiesFolder}/${n}`))) || ENTITY_FOLDER_NAMES[lang][info.field];
			targetFromFolder = `${baseEntitiesFolder}/${actual}`;
		}

		const indexContent = `${info.header}

\`\`\`dataview
TABLE
entity_type AS "${typeCol}",
dream_count AS "${dreamsCol}",
last_seen AS "${lastSeenCol}"
FROM "${targetFromFolder}"
WHERE type = "entity"
SORT dream_count DESC
\`\`\`
`;

		const existingFile = app.vault.getAbstractFileByPath(filePath);
		if (existingFile instanceof TFile) {
			await app.vault.modify(existingFile, indexContent);
		} else {
			await app.vault.create(filePath, indexContent);
		}
	}
}

export function buildDefaultTemplateContent(): string {
	const dreamHeader = t("tplDreamHeader");
	const placeholder = t("tplPlaceholder");
	const aiHeader = t("tplAiHeader");
	const summaryHeader = t("tplSummaryHeader");
	const connectionsHeader = t("tplConnectionsHeader");

	return `---
type: dream
date: <% tp.file.creation_date("YYYY-MM-DD") %>
lucid: false
entities_checked: false
characters: []
places: []
objects: []
emotions: []
symbols: []
concepts: []
keywords: []
---

${dreamHeader}

${placeholder}

${aiHeader}

${summaryHeader}

-

${connectionsHeader}

-
`;
}

export function normalizeTemplatePath(templateFilePath?: string): string {
	let templatePath = (templateFilePath || "Templates/Dream Template.md").trim().replace(/\/$/, "");
	if (!templatePath.toLowerCase().endsWith(".md")) {
		templatePath += ".md";
	}
	return templatePath;
}

/**
 * Issue #4: If the configured template file does not exist, create it
 * automatically with the default template in the active language.
 */
export async function ensureCustomTemplateFileExists(
	app: App,
	settings: DreamAnalyzerSettings
): Promise<TFile | null> {
	const templatePath = normalizeTemplatePath(settings.templateFilePath);
	const existing = app.vault.getAbstractFileByPath(templatePath);
	if (existing instanceof TFile) return existing;

	const parentFolder = templatePath.substring(0, templatePath.lastIndexOf("/"));
	if (parentFolder) {
		await ensureFolder(app, parentFolder);
	}

	const content = buildDefaultTemplateContent();
	return await app.vault.create(templatePath, content);
}

export async function exportTemplaterTemplate(app: App, settings: DreamAnalyzerSettings): Promise<void> {
	const templatePath = normalizeTemplatePath(settings.templateFilePath);
	const parentFolder = templatePath.substring(0, templatePath.lastIndexOf("/"));
	if (parentFolder) {
		await ensureFolder(app, parentFolder);
	}

	const content = buildDefaultTemplateContent();
	const existingFile = app.vault.getAbstractFileByPath(templatePath);
	if (existingFile instanceof TFile) {
		await app.vault.modify(existingFile, content);
	} else {
		await app.vault.create(templatePath, content);
	}

	new Notice(t("templateExportSuccess", { path: templatePath }));
}
