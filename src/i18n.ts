import { moment } from "obsidian";
import type { LanguageSetting } from "./types";

export type Locale = "uk" | "ru" | "en";

export const LOCALES: readonly Locale[] = ["uk", "ru", "en"];

let languageOverride: LanguageSetting = "auto";

/** Applies the user's language choice ("auto" = follow the Obsidian language). */
export function setLanguage(language: LanguageSetting | undefined): void {
	languageOverride = language === "uk" || language === "ru" || language === "en" ? language : "auto";
}

export function localeFromTag(tag: string): Locale | null {
	const lang = tag.toLowerCase();
	if (lang.startsWith("uk") || lang.startsWith("ua")) return "uk";
	if (lang.startsWith("ru")) return "ru";
	return null;
}

export function getLocale(): Locale {
	if (languageOverride !== "auto") {
		return languageOverride;
	}

	try {
		const win = window as unknown as Record<string, unknown>;
		const getLangFn = win.getLanguage as (() => string) | undefined;
		const obsLang = typeof getLangFn === "function" ? String(getLangFn()) : "";
		if (obsLang) {
			return localeFromTag(obsLang) ?? "en";
		}

		const fromMoment = localeFromTag(moment.locale() || "");
		if (fromMoment) return fromMoment;

		if (typeof navigator !== "undefined" && navigator.language) {
			const fromNav = localeFromTag(navigator.language);
			if (fromNav) return fromNav;
		}
	} catch {
		// Silent catch for language detection fallback
	}
	return "en";
}

export const strings = {
	uk: {
		// Dashboard
		dashboardFileName: "Дашборд снів.md",
		dashboardTitle: "# Дашборд сновидінь та аналітики",
		dashboardCallout: "> [!INFO] Аналітика та статистика\n> Цей дашборд автоматично створено плагіном **Dream Analyzer**. Він містить ключові Dataview-запити для відстеження статистики снів, маркерів усвідомленості (Dream Signs), емоційного фону та ідей для творчості.",
		dashboardSectionStats: "## Статистика щоденника та усвідомленості (ОС)",
		dashboardSectionSigns: "## Маркери снів для усвідомлення (Dream Signs)\n*Найчастіші символи, персонажі та місця — ваші тригери для перевірки реальності у сні.*",
		dashboardSectionEmotions: "## Емоційний фон та психологічні стани\n*Емоції та внутрішні стани, які найчастіше виникають у сновидіннях.*",
		dashboardSectionCreative: "## Світ снів: Концепти & Ідеї для творчості та книг\n*Абстрактні ідеї, унікальні локації та яскраві персонажі з описом.*",
		dashboardSectionLucid: "## Усвідомлені сновидіння (ОС)\n*Журнал ваших успішних усвідомлених снів.*",
		dashboardSectionRecent: "## Останні записи щоденника",

		// Dataview notice
		dataviewNotice: "Для відображення інтерактивних таблиць у Дашборді та Індексах рекомендовано встановити плагін Dataview.",

		// Ribbon & Commands
		ribbonAnalyze: "Аналізувати сон (Dream Analyzer)",
		ribbonCreateDream: "Створити сон на сьогодні",
		cmdAnalyze: "Аналізувати активний сон",
		cmdCreateDream: "Створити сон на сьогодні",
		cmdCreateCustomDateDream: "Створити сон за обрану дату...",
		cmdRebuildEmbeddings: "Оновити ембедінги сутностей",
		cmdResetAllData: "Скинути всі проаналізовані дані та сутності...",
		contextMenuAnalyze: "Аналізувати сон",

		// Date Modal
		dateModalTitle: "Оберіть дату сну",
		dateModalLabel: "Дата сну",
		dateModalButton: "Створити / Відкрити сон",

		// Reset Modal & Settings
		resetModalTitle: "Очищення всіх знайдених сутностей та векторної бази",
		resetModalDesc: "Це видалить усі нотатки сутностей, обнулить векторні бази (embeddings.json) та скине проаналізований AI-вміст усіх снів до початкового стану. Тексти самих снів залишаться недоторканими.",
		resetModalConfirmButton: "Скинути все",
		resetModalCancelButton: "Скасувати",
		resetSuccess: "Скинуто снів: {dreams}, видалено файлів сутностей: {entities}.",

		// Notices & Alerts
		openDreamNoteFirst: "Будь ласка, відкрийте нотатку сну",
		dreamAlreadyExists: "Нотатка сну на цю дату вже існує",
		dreamCreated: "Створено нотатку сну",
		templateExportSuccess: "Шаблон для Templater успішно експортовано в {path}",
		noDreamNoteOpen: "Немає відкритої нотатки сну",
		errNotADream: "Цей файл не схожий на сон. Будь ласка, переконайтеся, що він має властивість 'type: dream' або тег #dream.",
		dreamTextTooShort: "Текст сну занадто короткий або відсутній! Заповніть опис сну у нотатці.",
		rebuildStarted: "Розпочато пакетне оновлення ембедінгів...",
		rebuildSuccess: "Оновлено ембедінги для {count} сутностей!",
		rebuildError: "Помилка оновлення ембедінгів: {msg}",
		dreamAnalyzedSuccess: "Сон успішно проаналізовано за {sec}с!",

		connDreamSigns: "Спільні Dream Signs",
		connEmotions: "Емоційний резонанс",
		connNarrative: "Сюжетна схожість",

		// Progress Steps
		step1VectorGen: "Генерація векторних даних сну...",
		step2SearchEntities: "Пошук схожих сутностей...",
		step3OpenAiReq: "Запит до OpenAI ({model})...",
		step4CreateEntities: "Створення сутностей та розрахунок зв'язків...",
		step5BatchUpdate: "Пакетне оновлення векторних ембедінгів...",

		// Settings Tab
		settingsTitle: "Налаштування аналізатора снів (Dream Analyzer)",
		sectionOpenAi: "Параметри OpenAI API",
		apiKeyName: "OpenAI API Key",
		apiKeyDesc: "Введіть свій персональний API ключ OpenAI (або збережіть його в Obsidian SecretStorage). Ключ зберігається надійно.",
		selectSecretStorageKey: "-- Обрати ключ із SecretStorage --",
		apiKeyPlaceholder: "sk-... або ім'я секрету з SecretStorage",
		modelName: "Модель аналізу снів",
		modelDesc: "Модель OpenAI GPT для аналізу тексу снів та вилучення сутностей.",
		modelCustom: "Своя модель (Custom)...",
		modelCustomPlaceholder: "Введіть назву моделі (напр. gpt-6.1-terra)",
		embeddingModelName: "Модель векторних ембедінгів",
		embeddingModelDesc: "Модель для розрахунку векторної схожості між снами та сутностями.",

		sectionFolders: "Папки та структури",
		dreamsFolderName: "Папка зберігання снів та сутностей",
		dreamsFolderDesc: "Базова папка у ваульті для снів, сутностей та векторних баз.",
		templatePathName: "Шлях до шаблону Templater",
		templatePathDesc: "Шлях до шаблону, сумісного з Templater / Calendar. Якщо файлу немає, його буде створено автоматично зі стандартним шаблоном.",
		btnExportTemplate: "Експортувати шаблон для Templater",
		dateFormatName: "Формат дати та папок сну",
		dateFormatDesc: "Визначає формат імені файлу та структуру папок (через слеш /) для нових снів. Сумісно з Moment.js.",
		dateFormatCustom: "Свій формат (Custom)...",

		sectionSimilarity: "Параметри схожості та зв'язків",
		thresholdName: "Поріг схожості сутностей (старий)",
		thresholdDesc: "Мінімальний косинусний коефіцієнт для підтягування схожих сутностей (Deprecated).",
		narrativeThresholdName: "Поріг сюжетної схожості (Narrative)",
		narrativeThresholdDesc: "Мінімальна векторна схожість (vecSim) для зв'язку снів за сюжетом/атмосферою (0.0 - 1.0).",
		dreamSignFreqName: "Максимальна частота Dream Sign",
		dreamSignFreqDesc: "Максимальна кількість снів, у яких може з'являтися об'єкт/персонаж, щоб вважатися унікальним зв'язком.",
		emotionFreqName: "Максимальна частота емоції",
		emotionFreqDesc: "Максимальна кількість снів, у яких може зустрічатися емоція, щоб створити емоційний зв'язок.",
		limitName: "Ліміт схожих сутностей",
		limitDesc: "Максимальна кількість сутностей, які передаються у контексті до OpenAI.",
		autoUpdateName: "Автоматично оновлювати ембедінги",
		autoUpdateDesc: "Автоматично розраховувати та оновлювати векторні дані сутностей після аналізу сну.",

		sectionMaintenance: "Обслуговування та Скидання",
		btnRebuildEmbeddings: "Оновити всі ембедінги сутностей",
		resetBlockTitle: "Скидання аналітичних даних",
		resetBlockDesc: "Видалити всі сутності, оновлені дати та повернути початковий AI-стан снів",
		// Dataview Columns
		dvTotalDreams: "Всього снів",
		dvLucidDreams: "Усвідомлених (ОС)",
		dvLucidPercent: "% ОС",
		dvTriggerConcept: "Тригер / Поняття",
		dvCategory: "Категорія",
		dvFrequency: "Частота у снах",
		dvLastSeen: "Остання поява",
		dvEmotionState: "Емоція / Стан",
		dvAppearances: "Появ у снах",
		dvLastDream: "Останній сон",
		dvIdeaConcept: "Ідея / Концепт",
		dvType: "Тип",
		dvDescription: "Опис та сюжетний потенціал",
		dvMentions: "Згадок у снах",
		dvDream: "Сон",
		dvDate: "Дата",
		dvLucidType: "ОС",
		dvNormalType: "Звичайний",
		dvCharacters: "Персонажі",
		dvPlaces: "Локації",
		dvConcepts: "Концепти",
		dvDreams: "Снів",

		// Note Headers & Placeholders
		tplDreamHeader: "# Сон",
		tplPlaceholder: "> Введіть сюди свій текст сну...",
		tplAiHeader: "# AI аналіз",
		tplSummaryHeader: "## Короткий опис",
		tplConnectionsHeader: "## Можливі зв'язки з попередніми снами",
		entDescHeader: "## Опис та сюжетний контекст",
		entRelHeader: "## Пов'язані сни",
		entEmptyDesc: "Опис буде додано після нових снів.",
		indexFolderSubname: "Індекс",

		// API Errors
		errNoApiKey: "OpenAI API Key не вказано! Вкажіть його у налаштуваннях плагіна.",
		errEmbedding: "Не вдалося отримати embedding від OpenAI",
		errBatchEmbedding: "Не вдалося отримати batch embeddings від OpenAI",
		errInvalidJson: "Отримано некоректний JSON від OpenAI",
		errChatCompletion: "Не вдалося отримати відповідь від OpenAI Chat Completion",

		btnResetData: "Скинути всі дані",

		// Language, summary length, misc (previously hardcoded)
		languageName: "Мова плагіна",
		languageDesc: "Мова інтерфейсу, згенерованих нотаток, дашбордів та індексів. «Авто» визначає мову за налаштуваннями Obsidian. Назви команд оновляться після перезапуску.",
		languageAuto: "Авто (мова Obsidian)",
		summaryMaxName: "Довжина короткого опису",
		summaryMaxDesc: "Максимальна кількість речень у короткому описі сну (AI-резюме). Дуже короткі сни завжди отримують одне речення.",
		errInvalidDate: "Некоректний формат дати",
		errTemplateExport: "Помилка експорту шаблону: {msg}",
		previewLabel: "Попередній перегляд",
		noSimilarDreams: "_Поки що не знайдено схожих попередніх снів._"
	},
	en: {
		// Dashboard
		dashboardFileName: "Dream Dashboard.md",
		dashboardTitle: "# Dreams Analytics & Dashboard",
		dashboardCallout: "> [!INFO] Analytics & Statistics\n> This dashboard was automatically generated by **Dream Analyzer**. It contains Dataview queries for tracking dream statistics, Dream Signs, emotional background, and creative ideas.",
		dashboardSectionStats: "## Journal & Lucidity Statistics (LD)",
		dashboardSectionSigns: "## Dream Signs for Lucidity\n*Most frequent symbols, characters, and places — your reality check triggers.*",
		dashboardSectionEmotions: "## Emotional Background & Psychological States\n*Most frequent emotions and internal states in your dreams.*",
		dashboardSectionCreative: "## Dream World: Concepts & Creative Ideas\n*Abstract ideas, unique locations, and vivid characters with descriptions.*",
		dashboardSectionLucid: "## Lucid Dreams (LD)\n*Journal of your successful lucid dreams.*",
		dashboardSectionRecent: "## Recent Journal Entries",

		// Dataview notice
		dataviewNotice: "It is recommended to install the Dataview plugin to render interactive tables in Dashboard and Indexes.",

		// Ribbon & Commands
		ribbonAnalyze: "Analyze Dream (Dream Analyzer)",
		ribbonCreateDream: "Create Today's Dream",
		cmdAnalyze: "Analyze Active Dream Note",
		cmdCreateDream: "Create Today's Dream Note",
		cmdCreateCustomDateDream: "Create Dream Note for Selected Date...",
		cmdRebuildEmbeddings: "Rebuild Entity Embeddings",
		cmdResetAllData: "Reset All Analysis Data & Entities...",
		contextMenuAnalyze: "Analyze Dream",

		// Date Modal
		dateModalTitle: "Select Dream Date",
		dateModalLabel: "Dream Date",
		dateModalButton: "Create / Open Dream",

		// Reset Modal & Settings
		resetModalTitle: "Reset All Entities & Embeddings Database",
		resetModalDesc: "This will delete all entity notes, clear vector databases (embeddings.json), and reset analyzed AI content in all dreams. Your original dream texts will remain untouched.",
		resetModalConfirmButton: "Reset Everything",
		resetModalCancelButton: "Cancel",
		resetSuccess: "Reset dreams: {dreams}, deleted entity files: {entities}.",

		// Notices & Alerts
		openDreamNoteFirst: "Please open a dream note first",
		dreamAlreadyExists: "A dream note for this date already exists",
		dreamCreated: "Created dream note",
		templateExportSuccess: "Templater template exported to {path}",
		noDreamNoteOpen: "No open dream note",
		errNotADream: "This file does not appear to be a dream. Please add 'type: dream' property or a #dream tag.",
		dreamTextTooShort: "Dream text is too short or missing! Please fill in the dream description in the note.",
		rebuildStarted: "Started batch updating embeddings...",
		rebuildSuccess: "Updated embeddings for {count} entities!",
		rebuildError: "Error updating embeddings: {msg}",
		dreamAnalyzedSuccess: "Dream successfully analyzed in {sec}s!",

		connDreamSigns: "Shared Dream Signs",
		connEmotions: "Emotional Resonance",
		connNarrative: "Narrative similarity",

		// Progress Steps
		step1VectorGen: "Generating dream vector embeddings...",
		step2SearchEntities: "Searching for similar entities...",
		step3OpenAiReq: "Requesting OpenAI ({model})...",
		step4CreateEntities: "Creating entities and calculating connections...",
		step5BatchUpdate: "Batch updating vector embeddings...",

		// Settings Tab
		settingsTitle: "Dream Analyzer Settings",
		sectionOpenAi: "OpenAI API Parameters",
		apiKeyName: "OpenAI API Key",
		apiKeyDesc: "Enter your personal OpenAI API Key (or store it in Obsidian SecretStorage). Key is kept secure.",
		selectSecretStorageKey: "-- Select key from SecretStorage --",
		apiKeyPlaceholder: "sk-... or secret name from SecretStorage",
		modelName: "Dream Analysis Model",
		modelDesc: "OpenAI GPT model for analyzing dream texts and extracting entities.",
		modelCustom: "Custom model...",
		modelCustomPlaceholder: "Enter model name (e.g. gpt-6.1-terra)",
		embeddingModelName: "Vector Embedding Model",
		embeddingModelDesc: "Model for calculating vector similarity between dreams and entities.",

		sectionFolders: "Folders & Structure",
		dreamsFolderName: "Dreams & Entities Storage Folder",
		dreamsFolderDesc: "Base folder in vault for dreams, entities, and vector databases.",
		templatePathName: "Templater Template Path",
		templatePathDesc: "Path to a Templater / Calendar compatible template. If the file does not exist, it is created automatically with the default template.",
		btnExportTemplate: "Export Templater Template",
		dateFormatName: "Dream Date & Folder Format",
		dateFormatDesc: "Defines the file name format and folder structure (using /) for new dreams. Uses Moment.js syntax.",
		dateFormatCustom: "Custom format...",

		sectionSimilarity: "Similarity & Connection Parameters",
		thresholdName: "Entity Similarity Threshold (old)",
		thresholdDesc: "Minimum cosine similarity score for matching existing entities (Deprecated).",
		narrativeThresholdName: "Narrative Similarity Threshold",
		narrativeThresholdDesc: "Minimum vector similarity (vecSim) to connect dreams by plot/atmosphere (0.0 - 1.0).",
		dreamSignFreqName: "Max Dream Sign Frequency",
		dreamSignFreqDesc: "Maximum number of dreams an object/character can appear in to be considered a unique connection.",
		emotionFreqName: "Max Emotion Frequency",
		emotionFreqDesc: "Maximum number of dreams an emotion can appear in to create an emotional connection.",
		limitName: "Similar Entities Limit",
		limitDesc: "Maximum number of existing entities provided in context to OpenAI.",
		autoUpdateName: "Auto Update Embeddings",
		autoUpdateDesc: "Automatically calculate and update vector embeddings after dream analysis.",

		sectionMaintenance: "Maintenance & Reset",
		btnRebuildEmbeddings: "Rebuild All Entity Embeddings",
		resetBlockTitle: "Reset Analytics Data",
		resetBlockDesc: "Delete all entities, reset timestamps, and return dreams to initial AI state",
		// Dataview Columns
		dvTotalDreams: "Total Dreams",
		dvLucidDreams: "Lucid Dreams (LD)",
		dvLucidPercent: "% LD",
		dvTriggerConcept: "Trigger / Concept",
		dvCategory: "Category",
		dvFrequency: "Dream Frequency",
		dvLastSeen: "Last Seen",
		dvEmotionState: "Emotion / State",
		dvAppearances: "Appearances",
		dvLastDream: "Last Dream",
		dvIdeaConcept: "Idea / Concept",
		dvType: "Type",
		dvDescription: "Description & Story Potential",
		dvMentions: "Mentions",
		dvDream: "Dream",
		dvDate: "Date",
		dvLucidType: "LD",
		dvNormalType: "Regular",
		dvCharacters: "Characters",
		dvPlaces: "Places",
		dvConcepts: "Concepts",
		dvDreams: "Dreams",

		// Note Headers & Placeholders
		tplDreamHeader: "# Dream",
		tplPlaceholder: "> Enter your dream text here...",
		tplAiHeader: "# AI Analysis",
		tplSummaryHeader: "## Summary",
		tplConnectionsHeader: "## Possible Connections",
		entDescHeader: "## Description & Story Context",
		entRelHeader: "## Related Dreams",
		entEmptyDesc: "Description will be updated after new dreams.",
		indexFolderSubname: "Index",

		// API Errors
		errNoApiKey: "OpenAI API Key is missing! Set it in plugin settings.",
		errEmbedding: "Failed to get embedding from OpenAI",
		errBatchEmbedding: "Failed to get batch embeddings from OpenAI",
		errInvalidJson: "Received invalid JSON from OpenAI",
		errChatCompletion: "Failed to get response from OpenAI Chat Completion",

		btnResetData: "Reset All Data",

		// Language, summary length, misc (previously hardcoded)
		languageName: "Plugin language",
		languageDesc: "Language of the interface, generated notes, dashboards and indexes. \"Auto\" follows the Obsidian language. Command names update after a restart.",
		languageAuto: "Auto (Obsidian language)",
		summaryMaxName: "Summary length",
		summaryMaxDesc: "Maximum number of sentences in the AI summary of a dream. Very short dreams always get a single sentence.",
		errInvalidDate: "Invalid date format",
		errTemplateExport: "Template export error: {msg}",
		previewLabel: "Preview",
		noSimilarDreams: "_No similar previous dreams found yet._"
	},
	ru: {
		// Dashboard
		dashboardFileName: "Дашборд снов.md",
		dashboardTitle: "# Дашборд сновидений и аналитики",
		dashboardCallout: "> [!INFO] Аналитика и статистика\n> Этот дашборд автоматически создан плагином **Dream Analyzer**. Он содержит ключевые Dataview-запросы для отслеживания статистики снов, маркеров осознанности (Dream Signs), эмоционального фона и идей для творчества.",
		dashboardSectionStats: "## Статистика дневника и осознанности (ОС)",
		dashboardSectionSigns: "## Маркеры снов для осознания (Dream Signs)\n*Самые частые символы, персонажи и места — ваши триггеры для проверки реальности во сне.*",
		dashboardSectionEmotions: "## Эмоциональный фон и психологические состояния\n*Эмоции и внутренние состояния, которые чаще всего возникают в сновидениях.*",
		dashboardSectionCreative: "## Мир снов: Концепты & Идеи для творчества и книг\n*Абстрактные идеи, уникальные локации и яркие персонажи с описанием.*",
		dashboardSectionLucid: "## Осознанные сновидения (ОС)\n*Журнал ваших успешных осознанных снов.*",
		dashboardSectionRecent: "## Последние записи дневника",

		// Dataview notice
		dataviewNotice: "Для отображения интерактивных таблиц в Дашборде и Индексах рекомендуется установить плагин Dataview.",

		// Ribbon & Commands
		ribbonAnalyze: "Анализировать сон (Dream Analyzer)",
		ribbonCreateDream: "Создать сон на сегодня",
		cmdAnalyze: "Анализировать активный сон",
		cmdCreateDream: "Создать сон на сегодня",
		cmdCreateCustomDateDream: "Создать сон на выбранную дату...",
		cmdRebuildEmbeddings: "Обновить эмбеддинги сущностей",
		cmdResetAllData: "Сбросить все проанализированные данные и сущности...",
		contextMenuAnalyze: "Анализировать сон",

		// Date Modal
		dateModalTitle: "Выберите дату сна",
		dateModalLabel: "Дата сна",
		dateModalButton: "Создать / Открыть сон",

		// Reset Modal & Settings
		resetModalTitle: "Очистка всех найденных сущностей и векторной базы",
		resetModalDesc: "Это удалит все заметки сущностей, обнулит векторные базы (embeddings.json) и сбросит проанализированное AI-содержимое всех снов к исходному состоянию. Тексты самих снов останутся нетронутыми.",
		resetModalConfirmButton: "Сбросить всё",
		resetModalCancelButton: "Отмена",
		resetSuccess: "Сброшено снов: {dreams}, удалено файлов сущностей: {entities}.",

		// Notices & Alerts
		openDreamNoteFirst: "Пожалуйста, откройте заметку сна",
		dreamAlreadyExists: "Заметка сна на эту дату уже существует",
		dreamCreated: "Создана заметка сна",
		templateExportSuccess: "Шаблон для Templater успешно экспортирован в {path}",
		noDreamNoteOpen: "Нет открытой заметки сна",
		errNotADream: "Этот файл не похож на сон. Убедитесь, что у него есть свойство 'type: dream' или тег #dream.",
		dreamTextTooShort: "Текст сна слишком короткий или отсутствует! Заполните описание сна в заметке.",
		rebuildStarted: "Начато пакетное обновление эмбеддингов...",
		rebuildSuccess: "Обновлены эмбеддинги для {count} сущностей!",
		rebuildError: "Ошибка обновления эмбеддингов: {msg}",
		dreamAnalyzedSuccess: "Сон успешно проанализирован за {sec}с!",

		connDreamSigns: "Общие Dream Signs",
		connEmotions: "Эмоциональный резонанс",
		connNarrative: "Сюжетное сходство",

		// Progress Steps
		step1VectorGen: "Генерация векторных данных сна...",
		step2SearchEntities: "Поиск похожих сущностей...",
		step3OpenAiReq: "Запрос к OpenAI ({model})...",
		step4CreateEntities: "Создание сущностей и расчёт связей...",
		step5BatchUpdate: "Пакетное обновление векторных эмбеддингов...",

		// Settings Tab
		settingsTitle: "Настройки анализатора снов (Dream Analyzer)",
		sectionOpenAi: "Параметры OpenAI API",
		apiKeyName: "OpenAI API Key",
		apiKeyDesc: "Введите свой персональный API-ключ OpenAI (или сохраните его в Obsidian SecretStorage). Ключ хранится надёжно.",
		selectSecretStorageKey: "-- Выбрать ключ из SecretStorage --",
		apiKeyPlaceholder: "sk-... или имя секрета из SecretStorage",
		modelName: "Модель анализа снов",
		modelDesc: "Модель OpenAI GPT для анализа текста снов и извлечения сущностей.",
		modelCustom: "Своя модель (Custom)...",
		modelCustomPlaceholder: "Введите название модели (напр. gpt-6.1-terra)",
		embeddingModelName: "Модель векторных эмбеддингов",
		embeddingModelDesc: "Модель для расчёта векторного сходства между снами и сущностями.",

		sectionFolders: "Папки и структуры",
		dreamsFolderName: "Папка хранения снов и сущностей",
		dreamsFolderDesc: "Базовая папка в хранилище для снов, сущностей и векторных баз.",
		templatePathName: "Путь к шаблону Templater",
		templatePathDesc: "Путь к шаблону, совместимому с Templater / Calendar. Если файла нет, он будет создан автоматически со стандартным шаблоном.",
		btnExportTemplate: "Экспортировать шаблон для Templater",
		dateFormatName: "Формат даты и папок сна",
		dateFormatDesc: "Определяет формат имени файла и структуру папок (через слэш /) для новых снов. Совместимо с Moment.js.",
		dateFormatCustom: "Свой формат (Custom)...",

		sectionSimilarity: "Параметры сходства и связей",
		thresholdName: "Порог сходства сущностей (старый)",
		thresholdDesc: "Минимальный косинусный коэффициент для подтягивания похожих сущностей (Deprecated).",
		narrativeThresholdName: "Порог сюжетного сходства (Narrative)",
		narrativeThresholdDesc: "Минимальное векторное сходство (vecSim) для связи снов по сюжету/атмосфере (0.0 - 1.0).",
		dreamSignFreqName: "Максимальная частота Dream Sign",
		dreamSignFreqDesc: "Максимальное количество снов, в которых может появляться объект/персонаж, чтобы считаться уникальной связью.",
		emotionFreqName: "Максимальная частота эмоции",
		emotionFreqDesc: "Максимальное количество снов, в которых может встречаться эмоция, чтобы создать эмоциональную связь.",
		limitName: "Лимит похожих сущностей",
		limitDesc: "Максимальное количество сущностей, передаваемых в контексте в OpenAI.",
		autoUpdateName: "Автоматически обновлять эмбеддинги",
		autoUpdateDesc: "Автоматически рассчитывать и обновлять векторные данные сущностей после анализа сна.",

		sectionMaintenance: "Обслуживание и сброс",
		btnRebuildEmbeddings: "Обновить все эмбеддинги сущностей",
		resetBlockTitle: "Сброс аналитических данных",
		resetBlockDesc: "Удалить все сущности, обновлённые даты и вернуть исходное AI-состояние снов",
		// Dataview Columns
		dvTotalDreams: "Всего снов",
		dvLucidDreams: "Осознанных (ОС)",
		dvLucidPercent: "% ОС",
		dvTriggerConcept: "Триггер / Понятие",
		dvCategory: "Категория",
		dvFrequency: "Частота во снах",
		dvLastSeen: "Последнее появление",
		dvEmotionState: "Эмоция / Состояние",
		dvAppearances: "Появлений во снах",
		dvLastDream: "Последний сон",
		dvIdeaConcept: "Идея / Концепт",
		dvType: "Тип",
		dvDescription: "Описание и сюжетный потенциал",
		dvMentions: "Упоминаний во снах",
		dvDream: "Сон",
		dvDate: "Дата",
		dvLucidType: "ОС",
		dvNormalType: "Обычный",
		dvCharacters: "Персонажи",
		dvPlaces: "Локации",
		dvConcepts: "Концепты",
		dvDreams: "Снов",

		// Note Headers & Placeholders
		tplDreamHeader: "# Сон",
		tplPlaceholder: "> Введите здесь текст сна...",
		tplAiHeader: "# AI анализ",
		tplSummaryHeader: "## Краткое описание",
		tplConnectionsHeader: "## Возможные связи с предыдущими снами",
		entDescHeader: "## Описание и сюжетный контекст",
		entRelHeader: "## Связанные сны",
		entEmptyDesc: "Описание будет добавлено после новых снов.",
		indexFolderSubname: "Индекс",

		// API Errors
		errNoApiKey: "OpenAI API Key не указан! Укажите его в настройках плагина.",
		errEmbedding: "Не удалось получить embedding от OpenAI",
		errBatchEmbedding: "Не удалось получить batch embeddings от OpenAI",
		errInvalidJson: "Получен некорректный JSON от OpenAI",
		errChatCompletion: "Не удалось получить ответ от OpenAI Chat Completion",

		btnResetData: "Сбросить все данные",

		// Language, summary length, misc (previously hardcoded)
		languageName: "Язык плагина",
		languageDesc: "Язык интерфейса, сгенерированных заметок, дашбордов и индексов. «Авто» определяет язык по настройкам Obsidian. Названия команд обновятся после перезапуска.",
		languageAuto: "Авто (язык Obsidian)",
		summaryMaxName: "Длина краткого описания",
		summaryMaxDesc: "Максимальное количество предложений в кратком описании сна (AI-резюме). Очень короткие сны всегда получают одно предложение.",
		errInvalidDate: "Некорректный формат даты",
		errTemplateExport: "Ошибка экспорта шаблона: {msg}",
		previewLabel: "Предпросмотр",
		noSimilarDreams: "_Пока не найдено похожих предыдущих снов._"
	}
};

export function t(key: keyof typeof strings["uk"], vars?: Record<string, string | number>): string {
	const lang = getLocale();
	const dict = strings[lang] || strings["en"];
	let str = dict[key] || strings["en"][key] || key;

	if (vars) {
		for (const [k, v] of Object.entries(vars)) {
			str = str.replace(new RegExp(`\\{${k}\\}`, "g"), String(v));
		}
	}
	return str;
}

export function tList(key: "months" | "days"): string[] {
	const lang = getLocale();
	if (lang === "uk") {
		return key === "months"
			? ["01 - січень", "02 - лютий", "03 - березень", "04 - квітень", "05 - травень", "06 - червень", "07 - липень", "08 - серпень", "09 - вересень", "10 - жовтень", "11 - листопад", "12 - грудень"]
			: ["неділя", "понеділок", "вівторок", "середа", "четвер", "п’ятниця", "субота"];
	}
	if (lang === "ru") {
		return key === "months"
			? ["01 - январь", "02 - февраль", "03 - март", "04 - апрель", "05 - май", "06 - июнь", "07 - июль", "08 - август", "09 - сентябрь", "10 - октябрь", "11 - ноябрь", "12 - декабрь"]
			: ["воскресенье", "понедельник", "вторник", "среда", "четверг", "пятница", "суббота"];
	}
	return key === "months"
		? ["01 - January", "02 - February", "03 - March", "04 - April", "05 - May", "06 - June", "07 - July", "08 - August", "09 - September", "10 - October", "11 - November", "12 - December"]
		: ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
}
