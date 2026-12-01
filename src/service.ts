import { App, TFile } from 'obsidian';

export interface RuasNote {
    file: TFile;
    title: string;
    year: number;
    previewText: string;
    thumbnailSrc: string | null;
    tags: string[];
    folder: string;
    displayDate: string;
}

export interface RuasSettings {
    dateProperty: string;
    showTime: boolean;
    imageFrontmatterFields: string[];
}

export class RuasService {
    app: App;
    settings: RuasSettings;

    constructor(app: App, settings: RuasSettings) {
        this.app = app;
        this.settings = settings;
    }

    async getRuasNotes(): Promise<Map<number, RuasNote[]>> {
        const today = new Date();
        const currentMonth = today.getMonth();
        const currentDay = today.getDate();
        const currentYear = today.getFullYear();

        const notes: RuasNote[] = [];
        const files = this.app.vault.getMarkdownFiles();

        for (const file of files) {
            const dateObj = this.getFileDate(file);
            if (!dateObj) continue;

            if (dateObj.getMonth() === currentMonth &&
                dateObj.getDate() === currentDay &&
                dateObj.getFullYear() < currentYear) {

                const noteData = await this.processNote(file, dateObj);
                notes.push(noteData);
            }
        }

        const grouped = new Map<number, RuasNote[]>();
        notes.sort((a, b) => b.year - a.year);

        notes.forEach(note => {
            if (!grouped.has(note.year)) {
                grouped.set(note.year, []);
            }
            grouped.get(note.year)?.push(note);
        });

        return grouped;
    }

    private getFileDate(file: TFile): Date | null {
        const cache = this.app.metadataCache.getFileCache(file);
        if (cache?.frontmatter && cache.frontmatter[this.settings.dateProperty]) {
            const fmDate = new Date(cache.frontmatter[this.settings.dateProperty] as string);
            if (!isNaN(fmDate.getTime())) return fmDate;
        }
        return new Date(file.stat.ctime);
    }

    private async processNote(file: TFile, dateObj: Date): Promise<RuasNote> {
        const cache = this.app.metadataCache.getFileCache(file);
        const content = await this.app.vault.cachedRead(file);

        // Collect both inline tags and frontmatter tags
        const inlineTags = (cache?.tags || []).map(t => t.tag);
        const frontmatterTags: string[] = [];

        if (cache?.frontmatter?.tags) {
            const fmTags: unknown = cache.frontmatter.tags;
            if (Array.isArray(fmTags)) {
                frontmatterTags.push(...fmTags.map(t => {
                    const tag = String(t);
                    return tag.startsWith('#') ? tag : `#${tag}`;
                }));
            } else if (typeof fmTags === 'string') {
                const tag = fmTags.startsWith('#') ? fmTags : `#${fmTags}`;
                frontmatterTags.push(tag);
            }
        }

        // Combine and deduplicate tags
        const allTags = [...new Set([...inlineTags, ...frontmatterTags])];
        const tags = allTags.slice(0, 3);

        let contentWithoutFrontmatter = content;
        if (content.startsWith('---')) {
            const endOfFrontmatter = content.indexOf('---', 3);
            if (endOfFrontmatter !== -1) {
                contentWithoutFrontmatter = content.substring(endOfFrontmatter + 3).trim();
            }
        }

        const cleanText = contentWithoutFrontmatter
            .split('\n')
            .filter(line => {
                const trimmed = line.trim();
                return trimmed.length > 0 && !trimmed.match(/^#+\s+/);
            })
            .join(' ')
            .replace(/!\[\[.*?\]\]/g, '')
            .replace(/\[\[(.*?)\]\]/g, '$1')
            .replace(/(\*\*|__)(.*?)\1/g, '$2')
            .replace(/(\*|_)(.*?)\1/g, '$2')
            .trim()
            .substring(0, 150) + '...';

        let thumbnailSrc: string | null = null;

        if (cache?.frontmatter) {
            for (const field of this.settings.imageFrontmatterFields) {
                const fieldValue: unknown = cache.frontmatter[field];
                if (fieldValue && typeof fieldValue === 'string') {
                    const linkedFile = this.app.metadataCache.getFirstLinkpathDest(fieldValue, file.path);
                    if (linkedFile instanceof TFile) {
                        thumbnailSrc = this.app.vault.getResourcePath(linkedFile);
                        break;
                    }
                }
            }
        }

        if (!thumbnailSrc && cache?.embeds) {
            const imageExtensions = ['png', 'jpg', 'jpeg', 'gif', 'webp', 'bmp'];
            for (const embed of cache.embeds) {
                const ext = embed.link.split('.').pop()?.toLowerCase();
                if (ext && imageExtensions.includes(ext)) {
                    const linkedFile = this.app.metadataCache.getFirstLinkpathDest(embed.link, file.path);
                    if (linkedFile instanceof TFile) {
                        thumbnailSrc = this.app.vault.getResourcePath(linkedFile);
                        break;
                    }
                }
            }
        }

        return {
            file: file,
            title: file.basename,
            year: dateObj.getFullYear(),
            previewText: cleanText,
            thumbnailSrc: thumbnailSrc,
            tags: tags,
            folder: file.parent ? file.parent.name : '/',
            displayDate: dateObj.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })
        };
    }
}