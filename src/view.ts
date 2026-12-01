import { ItemView, WorkspaceLeaf, setIcon, MarkdownRenderer } from 'obsidian';
import RuasPlugin from './main';
import { RuasService, RuasNote } from './service';

export const VIEW_TYPE_RUAS = 'ruas-view';

export class RuasView extends ItemView {
    plugin: RuasPlugin;
    service: RuasService;

    constructor(leaf: WorkspaceLeaf, plugin: RuasPlugin) {
        super(leaf);
        this.plugin = plugin;
        this.service = new RuasService(this.app, this.plugin.settings);
    }

    getViewType() {
        return VIEW_TYPE_RUAS;
    }

    getDisplayText() {
        return 'Ruas (on this day)';
    }

    getDisplayName() {
        return 'Ruas (on this day)';
    }

    getIcon() {
        return 'history';
    }

    async onOpen() {
        void this.render();
    }

    async render() {
        const container = this.containerEl.children[1];
        if (!container) return;

        container.empty();
        container.addClass('ruas-container');

        const headerEl = container.createEl('div', { cls: 'ruas-header' });
        headerEl.createEl('h4', { text: 'On this day' });
        const refreshBtn = headerEl.createEl('button', { cls: 'clickable-icon' });
        setIcon(refreshBtn, 'refresh-cw');
        refreshBtn.onclick = () => { void this.render(); };

        const contentEl = container.createEl('div', { cls: 'ruas-content' });
        contentEl.createEl('p', { text: 'Gathering your chapters...', cls: 'ruas-loading' });

        const groupedNotes = await this.service.getRuasNotes();
        contentEl.empty();

        if (groupedNotes.size === 0) {
            const emptyState = contentEl.createEl('div', { cls: 'ruas-empty' });
            emptyState.createEl('div', { text: 'No past chapters found for today.' });
            return;
        }

        for (const [year, notes] of groupedNotes) {
            this.renderYearGroup(contentEl, year, notes);
        }
    }

    renderYearGroup(container: HTMLElement, year: number, notes: RuasNote[]) {
        const groupEl = container.createEl('div', { cls: 'ruas-year-group' });
        groupEl.createEl('h5', { text: year.toString(), cls: 'ruas-year-header' });

        notes.forEach(note => {
            this.renderNoteCard(groupEl, note);
        });
    }

    renderNoteCard(container: HTMLElement, note: RuasNote) {
        const card = container.createEl('div', { cls: 'ruas-card' });

        card.addEventListener('click', (e) => {
            const target = e.target as HTMLElement;
            // Don't open file if clicking on image or tag
            if (target.tagName !== 'IMG' && !target.classList.contains('ruas-tag-pill')) {
                void this.app.workspace.getLeaf(false).openFile(note.file);
            }
        });

        const contentCol = card.createEl('div', { cls: 'ruas-card-content' });
        contentCol.createEl('div', { text: note.title, cls: 'ruas-card-title' });
        contentCol.createEl('div', { text: note.previewText, cls: 'ruas-card-excerpt' });

        const metaRow = contentCol.createEl('div', { cls: 'ruas-card-meta' });

        if (note.tags.length > 0) {
            const tagsEl = metaRow.createEl('div', { cls: 'ruas-tags' });
            note.tags.forEach(tag => {
                const tagPill = tagsEl.createEl('span', {
                    text: tag.replace('#', ''),
                    cls: 'ruas-tag-pill'
                });

                // Make tags clickable - trigger search when clicked
                tagPill.addEventListener('click', (e) => {
                    e.stopPropagation(); // Prevent card click from firing

                    // Execute search in Obsidian's global search
                    const searchQuery = `tag:${tag}`;

                    // Use Obsidian's internal search leaf via app interface
                    // eslint-disable-next-line @typescript-eslint/no-explicit-any, @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-call
                    (this.app as any).internalPlugins.plugins['global-search']?.instance.openGlobalSearch(searchQuery);
                });
            });
        }

        const infoEl = metaRow.createEl('div', { cls: 'ruas-info' });
        infoEl.createSpan({ text: note.displayDate, cls: 'ruas-date-text' });

        if (note.thumbnailSrc) {
            const imgCol = card.createEl('div', { cls: 'ruas-card-image' });
            const imageMarkdown = `![](${note.thumbnailSrc})`;
            void MarkdownRenderer.render(
                this.app,
                imageMarkdown,
                imgCol,
                note.file.path,
                this
            );
        } else {
            contentCol.addClass('full-width');
        }
    }
}