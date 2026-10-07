/**
 * Lightweight mock of the Obsidian runtime API for running tests under Bun/Node.
 * Registered via tests/setup.ts and bunfig.toml so no node_modules mutations are needed.
 */

import moment from "moment";

export class TAbstractFile {
	vault: unknown = null;
	path = "";
	name = "";
	parent: unknown = null;
}

export class TFile extends TAbstractFile {
	stat = { ctime: 0, mtime: 0, size: 0 };
	basename = "";
	extension = "md";
}

export class TFolder extends TAbstractFile {
	children: TAbstractFile[] = [];
}

export class Vault {
	static recurseChildren(folder: TFolder, fn: (file: TAbstractFile) => void) {
		if (!folder || !folder.children) return;
		for (const child of folder.children) {
			fn(child);
			if (child instanceof TFolder) {
				Vault.recurseChildren(child, fn);
			}
		}
	}
}

export function normalizePath(path: string): string {
	return path.replace(/\\/g, "/").replace(/\/+/g, "/").replace(/^\.\//, "").replace(/\/$/, "");
}

export class Notice {
	message: string;
	duration?: number;
	constructor(message: string, duration?: number) {
		this.message = message;
		this.duration = duration;
	}
	hide() {}
}

export function requestUrl(_param: unknown): Promise<{ status: number; json: unknown }> {
	return Promise.resolve({ status: 200, json: {} });
}

export class PluginSettingTab {}
export class Setting {}
export class Plugin {}
export class Modal {
	app: unknown;
	contentEl = { createEl: () => ({}), empty: () => {} };
	constructor(app: unknown) {
		this.app = app;
	}
	open() {}
	close() {}
}

export { moment };
