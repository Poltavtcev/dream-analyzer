import { App, PluginSettingTab, Setting, Notice, normalizePath, moment } from "obsidian";
import DreamAnalyzerPlugin from "./main";
import { updateEntityEmbeddings } from "./embeddings";
import { exportTemplaterTemplate, ensureCustomTemplateFileExists } from "./dreamCreator";
import { ConfirmResetModal, resetAllDreamData } from "./resetManager";
import { getOpenAiApiKey } from "./api";
import { FolderSuggest, FileSuggest } from "./suggest";
import { t, setLanguage } from "./i18n";
import { DEFAULT_SETTINGS, type LanguageSetting } from "./types";

export class DreamAnalyzerSettingTab extends PluginSettingTab {
	plugin: DreamAnalyzerPlugin;

	constructor(app: App, plugin: DreamAnalyzerPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;
		containerEl.empty();

		// Title
		const titleSetting = new Setting(containerEl).setName(t("settingsTitle"));
		titleSetting.settingEl.addClass("setting-item-heading");

		// Language Selector Setting (Auto / uk / ru / en)
		new Setting(containerEl)
			.setName(t("languageName"))
			.setDesc(t("languageDesc"))
			.addDropdown(dropdown => {
				dropdown
					.addOption("auto", t("languageAuto"))
					.addOption("uk", "Українська")
					.addOption("ru", "Русский")
					.addOption("en", "English")
					.setValue(this.plugin.settings.language || "auto")
					.onChange(async (val: string) => {
						const lang = val as LanguageSetting;
						this.plugin.settings.language = lang;
						setLanguage(lang);
						await this.plugin.saveSettings();
						this.display(); // re-render settings tab in the newly chosen language
					});
			});

		// 1. OpenAI API Key Setting (Stacked Layout)
		const apiKeySetting = new Setting(containerEl)
			.setName(t("apiKeyName"))
			.setDesc(t("apiKeyDesc"));

		apiKeySetting.settingEl.setCssStyles({ display: "flex", flexDirection: "column", alignItems: "stretch" });
		apiKeySetting.controlEl.setCssStyles({ marginTop: "8px", display: "flex", gap: "8px", width: "100%", flexWrap: "wrap" });

		// Text input for sk-... key or secret name
		apiKeySetting.addText(text => {
			text.inputEl.type = "password";
			text.inputEl.setCssStyles({ flex: "1", minWidth: "200px" });
			text
				.setPlaceholder(t("apiKeyPlaceholder"))
				.setValue(this.plugin.settings.openaiApiKey || "")
				.onChange((value: string) => {
					this.plugin.settings.openaiApiKey = value.trim();
					void this.plugin.saveSettings();
				});
		});

		// Dropdown for selecting saved secrets from SecretStorage
		apiKeySetting.addDropdown(async (dropdown) => {
			dropdown.addOption("", t("selectSecretStorageKey"));

			const secretList: string[] = [];
			const appObj = this.app as unknown as Record<string, unknown>;
			const secretStorage = appObj ? (appObj["secretStorage"] as Record<string, unknown> | undefined) : undefined;

			if (secretStorage) {
				if (typeof secretStorage["listSecrets"] === "function") {
					try {
						const res = await (secretStorage["listSecrets"] as () => Promise<string[]>)();
						if (Array.isArray(res)) secretList.push(...res);
					} catch {
						// Ignore listSecrets error
					}
				}
				if (typeof secretStorage["getSecrets"] === "function") {
					try {
						const res = await (secretStorage["getSecrets"] as () => Promise<string[]>)();
						if (Array.isArray(res)) secretList.push(...res);
					} catch {
						// Ignore getSecrets error
					}
				}
				if (secretStorage["secrets"] && typeof secretStorage["secrets"] === "object") {
					try {
						const secretObj = secretStorage["secrets"] as Record<string, unknown>;
						secretList.push(...Object.keys(secretObj));
					} catch {
						// Ignore keys error
					}
				}
			}

			const uniqueSecrets = Array.from(new Set(secretList)).filter(Boolean);
			if (uniqueSecrets.length > 0) {
				for (const sec of uniqueSecrets) {
					dropdown.addOption(sec, sec);
				}
				const curVal = this.plugin.settings.openaiApiKey || "";
				if (uniqueSecrets.includes(curVal)) {
					dropdown.setValue(curVal);
				}
			}

			dropdown.onChange((val: string) => {
				if (val) {
					this.plugin.settings.openaiApiKey = val;
					void this.plugin.saveSettings();
					const inputEl = apiKeySetting.controlEl.querySelector("input");
					if (inputEl) inputEl.value = val;
				}
			});
		});

		// 2. OpenAI Model Selection
		const modelSetting = new Setting(containerEl)
			.setName(t("modelName"))
			.setDesc(t("modelDesc"));

		const standardModels = [
			{ label: "gpt-6.1-terra (Default)", value: "gpt-6.1-terra" },
			{ label: "gpt-6-luna (Budget)", value: "gpt-6-luna" },
			{ label: t("modelCustom"), value: "custom" }
		];

		const presetModelValues = ["gpt-6.1-terra", "gpt-6-luna"];
		const savedModel = (this.plugin.settings.openaiModel || DEFAULT_SETTINGS.openaiModel).trim();
		let isCustomModel = !presetModelValues.includes(savedModel);
		let currentModelDropdownValue = isCustomModel ? "custom" : savedModel;

		const renderModelControls = () => {
			modelSetting.clear();

			modelSetting.addDropdown(dropdown => {
				for (const m of standardModels) {
					dropdown.addOption(m.value, m.label);
				}
				dropdown.setValue(currentModelDropdownValue);
				dropdown.onChange((value: string) => {
					if (value === "custom") {
						isCustomModel = true;
					} else {
						isCustomModel = false;
						this.plugin.settings.openaiModel = value;
						void this.plugin.saveSettings();
					}
					currentModelDropdownValue = value;
					renderModelControls();
				});
			});

			if (isCustomModel) {
				modelSetting.addText(text => {
					const currentModel = (this.plugin.settings.openaiModel || "").trim();
					const initialCustomValue = presetModelValues.includes(currentModel) || currentModel === "custom"
						? ""
						: currentModel;

					text
						.setPlaceholder(t("modelCustomPlaceholder"))
						.setValue(initialCustomValue)
						.onChange((value: string) => {
							const trimmed = value.trim();
							this.plugin.settings.openaiModel = trimmed || DEFAULT_SETTINGS.openaiModel;
							void this.plugin.saveSettings();
						});
				});
			}
		};

		renderModelControls();

		// Summary Max Sentences Setting (1-5 sentences, default 2)
		new Setting(containerEl)
			.setName(t("summaryMaxName"))
			.setDesc(t("summaryMaxDesc"))
			.addDropdown(dropdown => {
				for (let i = 1; i <= 5; i++) {
					dropdown.addOption(String(i), `${i}`);
				}
				const current = String(this.plugin.settings.summaryMaxSentences || 2);
				dropdown.setValue(current);
				dropdown.onChange(async (val: string) => {
					this.plugin.settings.summaryMaxSentences = parseInt(val, 10) || 2;
					await this.plugin.saveSettings();
				});
			});

		// 3. Embedding Model Selection
		new Setting(containerEl)
			.setName(t("embeddingModelName"))
			.setDesc(t("embeddingModelDesc"))
			.addDropdown(dropdown => dropdown
				.addOption("text-embedding-3-small", "text-embedding-3-small (Default)")
				.addOption("text-embedding-3-large", "text-embedding-3-large (High Precision)")
				.addOption("text-embedding-ada-002", "text-embedding-ada-002 (Legacy)")
				.setValue(this.plugin.settings.embeddingModel || "text-embedding-3-small")
				.onChange((value: string) => {
					this.plugin.settings.embeddingModel = value;
					void this.plugin.saveSettings();
				}));

		// 4. Section: Folders & Paths
		const folderHeading = new Setting(containerEl).setName(t("sectionFolders"));
		folderHeading.settingEl.addClass("setting-item-heading");

		new Setting(containerEl)
			.setName(t("dreamsFolderName"))
			.setDesc(t("dreamsFolderDesc"))
			.addText(text => {
				text
					.setPlaceholder("Dreams")
					.setValue(this.plugin.settings.dreamsFolder)
					.onChange((value: string) => {
						const cleanVal = normalizePath(value.trim() || "Dreams");
						this.plugin.settings.dreamsFolder = cleanVal;
						void this.plugin.saveSettings();
					});

				new FolderSuggest(this.app, text.inputEl);
			});

		// Template File Path (Stacked Layout)
		const templateSetting = new Setting(containerEl)
			.setName(t("templatePathName"))
			.setDesc(t("templatePathDesc"));

		templateSetting.settingEl.setCssStyles({ display: "flex", flexDirection: "column", alignItems: "stretch" });
		templateSetting.controlEl.setCssStyles({ marginTop: "8px", display: "flex", gap: "8px", width: "100%" });

		templateSetting
			.addText(text => {
				text.inputEl.setCssStyles({ flex: "1", minWidth: "200px" });
				text
					.setPlaceholder("Templates/Dream Template.md")
					.setValue(this.plugin.settings.templateFilePath)
					.onChange(async (value: string) => {
						const cleanVal = normalizePath(value.trim() || "Templates/Dream Template.md");
						this.plugin.settings.templateFilePath = cleanVal;
						await this.plugin.saveSettings();
						try {
							await ensureCustomTemplateFileExists(this.app, this.plugin.settings);
						} catch {
							// Non-fatal if vault adapter is temporarily not ready
						}
					});

				new FileSuggest(this.app, text.inputEl);
			})
			.addButton(btn => btn
				.setButtonText(t("btnExportTemplate"))
				.onClick(async () => {
					try {
						await exportTemplaterTemplate(this.app, this.plugin.settings);
					} catch (error: unknown) {
						const msg = error instanceof Error ? error.message : String(error);
						new Notice(t("errTemplateExport", { msg }));
					}
				}));

		// Date Format Setting
		const dateSetting = new Setting(containerEl)
			.setName(t("dateFormatName"))
			.setDesc(t("dateFormatDesc"));
		
		const standardFormats = [
			{ label: "Default (YYYY/MM - MMMM/D.MM.YYYY dddd)", value: "YYYY/MM - MMMM/D.MM.YYYY dddd" },
			{ label: "Standard ISO (YYYY-MM-DD)", value: "YYYY-MM-DD" },
			{ label: "Nested ISO (YYYY/MM/YYYY-MM-DD)", value: "YYYY/MM/YYYY-MM-DD" },
			{ label: t("dateFormatCustom"), value: "custom" }
		];

		const updateDatePreview = (formatStr: string) => {
			const example = moment().format(formatStr || "YYYY-MM-DD");
			const previewText = `${t("previewLabel")}: ${this.plugin.settings.dreamsFolder}/${example}.md`;
			dateSetting.descEl.innerHTML = `
				${t("dateFormatDesc")}<br><br>
				<em>${previewText}</em><br>
				<a href="https://momentjs.com/docs/#/displaying/format/" target="_blank">Moment.js Format Reference</a>
			`;
		};

		let isCustom = !standardFormats.some(f => f.value === this.plugin.settings.dateFormat) || this.plugin.settings.dateFormat === "custom";
		let currentDropdownValue = isCustom ? "custom" : this.plugin.settings.dateFormat;

		const renderControls = () => {
			dateSetting.clear();
			
			dateSetting.addDropdown(dropdown => {
				for (const f of standardFormats) {
					dropdown.addOption(f.value, f.label);
				}
				dropdown.setValue(currentDropdownValue);
				dropdown.onChange((value: string) => {
					if (value === "custom") {
						isCustom = true;
					} else {
						isCustom = false;
						this.plugin.settings.dateFormat = value;
						void this.plugin.saveSettings();
					}
					currentDropdownValue = value;
					renderControls();
					updateDatePreview(this.plugin.settings.dateFormat);
				});
			});

			if (isCustom) {
				dateSetting.addText(text => {
					text.setPlaceholder("YYYY-MM-DD")
						.setValue(this.plugin.settings.dateFormat === "custom" ? "YYYY-MM-DD" : this.plugin.settings.dateFormat)
						.onChange((value: string) => {
							this.plugin.settings.dateFormat = value || "YYYY-MM-DD";
							void this.plugin.saveSettings();
							updateDatePreview(this.plugin.settings.dateFormat);
						});
				});
			}
		};

		renderControls();
		updateDatePreview(this.plugin.settings.dateFormat);

		// 5. Section: Similarity Parameters
		const simHeading = new Setting(containerEl).setName(t("sectionSimilarity"));
		simHeading.settingEl.addClass("setting-item-heading");

		new Setting(containerEl)
			.setName(t("narrativeThresholdName"))
			.setDesc(t("narrativeThresholdDesc"))
			.addText(text => {
				text.inputEl.type = "number";
				text.inputEl.step = "0.01";
				text.inputEl.min = "0";
				text.inputEl.max = "1";
				text
					.setValue(String(this.plugin.settings.narrativeThreshold))
					.onChange((value: string) => {
						const val = parseFloat(value);
						if (!isNaN(val) && val >= 0 && val <= 1) {
							this.plugin.settings.narrativeThreshold = val;
							void this.plugin.saveSettings();
						}
					});
			});

		new Setting(containerEl)
			.setName(t("dreamSignFreqName"))
			.setDesc(t("dreamSignFreqDesc"))
			.addText(text => {
				text.inputEl.type = "number";
				text.inputEl.step = "1";
				text.inputEl.min = "1";
				text.inputEl.max = "100";
				text
					.setValue(String(this.plugin.settings.dreamSignMaxFrequency))
					.onChange((value: string) => {
						const val = parseInt(value, 10);
						if (!isNaN(val) && val >= 1) {
							this.plugin.settings.dreamSignMaxFrequency = val;
							void this.plugin.saveSettings();
						}
					});
			});

		new Setting(containerEl)
			.setName(t("emotionFreqName"))
			.setDesc(t("emotionFreqDesc"))
			.addText(text => {
				text.inputEl.type = "number";
				text.inputEl.step = "1";
				text.inputEl.min = "1";
				text.inputEl.max = "100";
				text
					.setValue(String(this.plugin.settings.emotionMaxFrequency))
					.onChange((value: string) => {
						const val = parseInt(value, 10);
						if (!isNaN(val) && val >= 1) {
							this.plugin.settings.emotionMaxFrequency = val;
							void this.plugin.saveSettings();
						}
					});
			});

		new Setting(containerEl)
			.setName(t("limitName"))
			.setDesc(t("limitDesc"))
			.addText(text => {
				text.inputEl.type = "number";
				text.inputEl.step = "1";
				text.inputEl.min = "1";
				text.inputEl.max = "100";
				text
					.setValue(String(this.plugin.settings.similarityLimit))
					.onChange((value: string) => {
						const val = parseInt(value, 10);
						if (!isNaN(val) && val > 0) {
							this.plugin.settings.similarityLimit = val;
							void this.plugin.saveSettings();
						}
					});
			});

		new Setting(containerEl)
			.setName(t("autoUpdateName"))
			.setDesc(t("autoUpdateDesc"))
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.autoUpdateEmbeddings)
				.onChange((value: boolean) => {
					this.plugin.settings.autoUpdateEmbeddings = value;
					void this.plugin.saveSettings();
				}));

		// 6. Section: Maintenance
		const maintHeading = new Setting(containerEl).setName(t("sectionMaintenance"));
		maintHeading.settingEl.addClass("setting-item-heading");

		new Setting(containerEl)
			.setName(t("btnRebuildEmbeddings"))
			.addButton(btn => btn
				.setButtonText(t("btnRebuildEmbeddings"))
				.onClick(async () => {
					try {
						const apiKey = await getOpenAiApiKey(this.app, this.plugin.settings);
						new Notice(t("rebuildStarted"));
						const count = await updateEntityEmbeddings(this.app, apiKey, this.plugin.settings, true);
						new Notice(t("rebuildSuccess", { count }));
					} catch (error: unknown) {
						const msg = error instanceof Error ? error.message : String(error);
						new Notice(t("rebuildError", { msg }));
					}
				}));

		new Setting(containerEl)
			.setName(t("resetBlockTitle"))
			.setDesc(t("resetBlockDesc"))
			.addButton(btn => {
				btn.setButtonText(t("btnResetData"));
				btn.buttonEl.addClass("mod-warning");
				btn.onClick(() => {
					new ConfirmResetModal(this.app, () => {
						void resetAllDreamData(this.app, this.plugin.settings);
					}).open();
				});
			});
	}
}
