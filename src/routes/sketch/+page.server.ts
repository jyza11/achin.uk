import type { PageServerLoad } from './$types';
import { loadWorks } from '$lib/server/works';
import { loadBlocks } from '$lib/server/content';
import { filterCounts } from '$lib/works-filter';

export const load: PageServerLoad = async () => {
	const [works, gallery, blocks] = await Promise.all([
		loadWorks('sketch'),
		loadWorks('gallery'),
		loadBlocks(['sketch.note'])
	]);
	return { ...works, counts: filterCounts(gallery.works, works.works.length), blocks };
};
