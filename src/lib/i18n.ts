// Two languages, one per page (AGENTS.md › Languages, 2026-11-28): 中文 (zh-TW, the default) at
// /…, English at /en/…. The /en pages reuse the same routes through `reroute` (src/hooks.ts);
// every page and component reads its language from the URL with `langOf`, so nothing has to
// pass it down.
//
// Bilingual values are `Bi` ({ zh, en }), the shape the CMS blocks already use. Interface
// words shared by several pages live in `ui` below; copy that belongs to one page stays in
// that page as a `Bi`, next to where it is used.
import type { Work } from '$lib/data/works';
import type { Bi } from '$lib/text';

export type Lang = 'zh' | 'en';

export const LANGS: Lang[] = ['zh', 'en'];

/** BCP 47 tags for `lang` and `hreflang`. */
export const HTML_LANG: Record<Lang, string> = { zh: 'zh-TW', en: 'en' };

/** Each language's name in itself, for the switch. */
export const LANG_NAME: Record<Lang, string> = { zh: '中文', en: 'English' };

/** The live site, for absolute canonical and hreflang links. */
export const SITE = 'https://achin.uk';

/** /en and /en/… are English; every other path is 中文. */
export function langOf(pathname: string): Lang {
	return pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'zh';
}

/** The path without its /en prefix: /en/gallery → /gallery, /en → /. */
export function basePath(pathname: string): string {
	const rest =
		pathname === '/en' ? '/' : pathname.startsWith('/en/') ? pathname.slice(3) : pathname;
	// Collapse leading slashes: /en//evil.com must never become the off-site link //evil.com
	// in the language switch (review 2026-11-28).
	return '/' + rest.replace(/^\/+/, '');
}

/** The same page in `lang`: ('/gallery', 'en') → /en/gallery, ('/en/gallery', 'zh') → /gallery. */
export function localize(path: string, lang: Lang): string {
	const base = basePath(path);
	if (lang === 'zh') return base;
	return base === '/' ? '/en' : `/en${base}`;
}

/**
 * One side of a bilingual text. An empty side falls back to the other one, so a page never
 * shows a gap while a translation is missing; `lang` says which side you got.
 */
export function pick(text: Bi, lang: Lang): { text: string; lang: Lang } {
	if (text[lang]) return { text: text[lang], lang };
	const other: Lang = lang === 'zh' ? 'en' : 'zh';
	return { text: text[other], lang: other };
}

/** `lang` attribute for text on a page in `page`: set only when it is the other language. */
export function langAttr(text: Lang, page: Lang): string | undefined {
	return text === page ? undefined : HTML_LANG[text];
}

/** One side of an interface word. */
export function t(text: Bi, lang: Lang): string {
	return pick(text, lang).text;
}

/** "Label: text" with the colon each language uses. */
export function labelled(label: string, text: string, lang: Lang): string {
	return lang === 'zh' ? `${label}：${text}` : `${label}: ${text}`;
}

/** A work's title in `lang`, falling back to the other language, then to "Untitled". */
export function workTitle(work: Pick<Work, 'titleZh' | 'titleEn'>, lang: Lang) {
	if (!work.titleZh && !work.titleEn) return pick({ zh: '未命名', en: 'Untitled' }, lang);
	return pick({ zh: work.titleZh, en: work.titleEn }, lang);
}

// The CMS `medium` field is one text, written in English. DRAFT 中文 for the two media in use
// (2026-11-28) until the field is bilingual; any other value is shown as written.
const MEDIUM: Record<string, Bi> = {
	'oil on linen': { zh: '油彩、麻布', en: 'Oil on linen' },
	'graphite on paper': { zh: '鉛筆、紙本', en: 'Graphite on paper' }
};

export function mediumLabel(medium: string, lang: Lang): string {
	const known = MEDIUM[medium.trim().toLowerCase()];
	return known ? known[lang] : medium;
}

/** Interface words used on more than one page. English is a first draft (2026-11-28). */
export const ui = {
	site: { zh: '阿晉 Achin', en: 'Achin' },
	tag: { zh: '畫家 · 淡水', en: 'Painter · Tamsui' },
	place: { zh: '淡水', en: 'Tamsui' },
	copyright: { zh: '作品版權屬於藝術家', en: 'All works copyright the artist' },
	originals: { zh: '原作展示於淡水黑客茶舖', en: 'Originals on view at Hacha, Tamsui' },
	language: { zh: '語言', en: 'Language' },
	menu: { zh: '主選單', en: 'Main menu' },
	menuOpen: { zh: '開啟選單', en: 'Open menu' },
	menuClose: { zh: '關閉選單', en: 'Close menu' },
	nav: {
		home: { zh: '首頁', en: 'Home' },
		about: { zh: '關於', en: 'About' },
		works: { zh: '作品', en: 'Works' },
		bidding: { zh: '競標', en: 'Bidding' },
		sponsorship: { zh: '贊助', en: 'Sponsorship' },
		collab: { zh: '聯名', en: 'Collab' },
		exhibitions: { zh: '展覽', en: 'Exhibitions' },
		contact: { zh: '聯絡', en: 'Contact' }
	},
	sketches: { zh: '手稿', en: 'Sketches' },
	viewWorks: { zh: '看作品', en: 'View works' },
	details: { zh: '看說明', en: 'Details' },
	view: { zh: '查看', en: 'View' },
	zoom: { zh: '放大', en: 'Zoom' },
	sold: { zh: '已售出', en: 'Sold' },
	onRequest: { zh: '洽詢', en: 'On request' },
	noWorks: { zh: '目前還沒有作品。', en: 'No works to show yet.' },
	filterWorks: { zh: '作品篩選', en: 'Filter works' },
	previewOnly: { zh: '即將開放 · 目前為展示', en: 'Opening soon · Preview only' },
	viewer: {
		label: { zh: '作品', en: 'Artwork' },
		close: { zh: '關閉', en: 'Close' },
		failed: { zh: '圖片載入失敗。', en: "Couldn't load this image." },
		retry: { zh: '重試', en: 'Retry' },
		prev: { zh: '上一件', en: 'Previous' },
		next: { zh: '下一件', en: 'Next' },
		zoomOut: { zh: '縮小', en: 'Zoom out' },
		zoomIn: { zh: '放大', en: 'Zoom in' },
		level: { zh: '縮放比例', en: 'Zoom level' }
	}
} satisfies Record<string, Bi | Record<string, Bi>>;
