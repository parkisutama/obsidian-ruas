import { Plugin, WorkspaceLeaf } from 'obsidian';
import { RuasView, VIEW_TYPE_RUAS } from './view';
import { RuasSettingTab } from './settings';

export type FilterMode = 'day' | 'week' | 'month' | 'weekday';

interface RuasSettings {
	dateProperty: string;
	showTime: boolean;
	imageFrontmatterFields: string[];
	filterMode: FilterMode;
}

const DEFAULT_SETTINGS: RuasSettings = {
	dateProperty: 'date',
	showTime: false,
	imageFrontmatterFields: ['image', 'cover', 'thumbnail'],
	filterMode: 'day'
}

export default class RuasPlugin extends Plugin {
	settings: RuasSettings;

	async onload() {
		await this.loadSettings();

		// Register the UI View
		this.registerView(
			VIEW_TYPE_RUAS,
			(leaf) => new RuasView(leaf, this)
		);

		// Add Ribbon Icon
		this.addRibbonIcon('history', 'Open ruas', () => {
			void this.activateView();
		});

		// Add Command Palette support
		this.addCommand({
			id: 'open-ruas-view',
			name: 'Open on this day',
			callback: () => {
				void this.activateView();
			}
		});

		// Add Settings Tab
		this.addSettingTab(new RuasSettingTab(this.app, this));
	}

	async activateView() {
		const { workspace } = this.app;

		let leaf: WorkspaceLeaf | null = null;
		const leaves = workspace.getLeavesOfType(VIEW_TYPE_RUAS);

		if (leaves.length > 0) {
			leaf = leaves[0] ?? null;
		} else {
			const rightLeaf = workspace.getRightLeaf(false);
			if (rightLeaf) {
				await rightLeaf.setViewState({ type: VIEW_TYPE_RUAS, active: true });
				leaf = rightLeaf;
			}
		}

		if (leaf) {
			await workspace.revealLeaf(leaf);
		}
	}

	async loadSettings() {
		const data = await this.loadData() as Partial<RuasSettings> | null;
		this.settings = Object.assign({}, DEFAULT_SETTINGS, data ?? {});
	}

	async saveSettings() {
		await this.saveData(this.settings);
	}
}