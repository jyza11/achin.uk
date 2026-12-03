import type { Work } from '$lib/data/works';

// Works filters, fixed by the artist (next-version spec): all / sketches / multi-panel, then
// four canvas-size groups. Taiwan sells canvas by 號 (the French F series): 20號 = 72.5 cm on
// the long edge, 50號 = 116.5, 80號 = 145.5, 100號 = 162. A size group is read from the
// `size` text ("116.5 × 91 cm"), so it only fills in once the CMS has real sizes.
export type FilterKey = 'all' | 'sketch' | 'multi' | 'xl' | 'l' | 'm' | 's';

export const FILTERS: { key: FilterKey; zh: string; en: string }[] = [
	{ key: 'all', zh: '全部', en: 'All' },
	{ key: 'sketch', zh: '手稿', en: 'Sketches' },
	{ key: 'multi', zh: '聯幅', en: 'Multi-panel' },
	{ key: 'xl', zh: '100號以上', en: 'No. 100 +' },
	{ key: 'l', zh: '60～90號', en: 'No. 60–90' },
	{ key: 'm', zh: '30～50號', en: 'No. 30–50' },
	{ key: 's', zh: '20號以內', en: 'Up to No. 20' }
];

/** Long edge in cm from a size text, or null when the text has no two dimensions. */
export function longEdgeCm(size: string): number | null {
	const nums = (size.match(/\d+(?:\.\d+)?/g) ?? []).map(Number);
	if (nums.length < 2) return null;
	return Math.max(nums[0], nums[1]);
}

/** "40 × 40 cm × 2", 雙聯 / 三聯 / 聯幅, diptych / triptych. */
export function isMultiPanel(work: Work): boolean {
	const text = `${work.size} ${work.titleZh} ${work.titleEn}`;
	return /cm\s*[×x]\s*\d/i.test(work.size) || /聯幅|雙聯|三聯|diptych|triptych/i.test(text);
}

function sizeGroup(work: Work): FilterKey | null {
	if (work.collection !== 'gallery') return null;
	const edge = longEdgeCm(work.size);
	if (edge === null) return null;
	if (edge <= 76) return 's';
	if (edge <= 120) return 'm';
	if (edge <= 155) return 'l';
	return 'xl';
}

export function matches(work: Work, key: FilterKey): boolean {
	if (key === 'all') return true;
	if (key === 'sketch') return work.collection === 'sketch';
	if (key === 'multi') return isMultiPanel(work);
	return sizeGroup(work) === key;
}

/** How many works each filter would show — paintings for every filter but 手稿. */
export function filterCounts(paintings: Work[], sketchCount: number): Record<FilterKey, number> {
	const out = {} as Record<FilterKey, number>;
	for (const f of FILTERS) {
		out[f.key] =
			f.key === 'sketch' ? sketchCount : paintings.filter((w) => matches(w, f.key)).length;
	}
	return out;
}
