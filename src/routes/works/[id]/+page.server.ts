import { error } from '@sveltejs/kit';
import type { EntryGenerator, PageServerLoad } from './$types';
import { loadAllWorks } from '$lib/server/works';

// One static page per published work.
export const entries: EntryGenerator = async () => (await loadAllWorks()).map(({ id }) => ({ id }));

export const load: PageServerLoad = async ({ params }) => {
	const works = await loadAllWorks();
	const index = works.findIndex((w) => w.id === params.id);
	if (index === -1) error(404, 'Work not found');
	const link = (i: number) => {
		const w = works[(i + works.length) % works.length];
		return { id: w.id, titleZh: w.titleZh, titleEn: w.titleEn };
	};
	return { work: works[index], prev: link(index - 1), next: link(index + 1) };
};
