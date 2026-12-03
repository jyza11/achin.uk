export type WorkCollection = 'gallery' | 'sketch';

export type Work = {
	/** PocketBase record id — the stable key for /works/<id>. */
	id: string;
	collection: WorkCollection;
	src: string;
	/** Larger copy for the zoom viewer (the CMS's 2400px web image); falls back to src. */
	hires?: string;
	alt: string;
	/** 中文 · English joined, for labels and alt text. */
	title: string;
	titleZh: string;
	titleEn: string;
	descriptionZh: string;
	descriptionEn: string;
	year: string;
	medium: string;
	size: string;
	sold?: boolean;
};
