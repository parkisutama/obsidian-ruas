import { App, PluginSettingTab, Setting } from "obsidian";
import RuasPlugin from "./main";

export class RuasSettingTab extends PluginSettingTab {
	plugin: RuasPlugin;

	constructor(app: App, plugin: RuasPlugin) {
		super(app, plugin);
		this.plugin = plugin;
	}

	display(): void {
		const { containerEl } = this;

		containerEl.empty();

		new Setting(containerEl)
			.setName('Date property')
			.setDesc('The frontmatter property name for note dates')
			.addText(text => text
				.setPlaceholder('Date')
				.setValue(this.plugin.settings.dateProperty)
				.onChange(async (value) => {
					this.plugin.settings.dateProperty = value || 'date';
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Show time')
			.setDesc('Display the time along with the date')
			.addToggle(toggle => toggle
				.setValue(this.plugin.settings.showTime)
				.onChange(async (value) => {
					this.plugin.settings.showTime = value;
					await this.plugin.saveSettings();
				}));

		new Setting(containerEl)
			.setName('Image frontmatter fields')
			.setDesc('Comma-separated list of frontmatter field names to check for images (e.g., image, cover, thumbnail)')
			.addTextArea(text => text
				.setPlaceholder('Image, cover, thumbnail')
				.setValue(this.plugin.settings.imageFrontmatterFields.join(', '))
				.onChange(async (value) => {
					const fields = value.split(',').map(f => f.trim()).filter(f => f.length > 0);
					this.plugin.settings.imageFrontmatterFields = fields.length > 0 ? fields : ['image'];
					await this.plugin.saveSettings();
				}));
	}
}