import type { PageServerLoad } from './$types';
import { loadWorks } from '$lib/server/works';
import { loadBlocks } from '$lib/server/content';
import { filterCounts } from '$lib/works-filter';

export const load: PageServerLoad = async () => {
	const [works, sketch, blocks] = await Promise.all([
		loadWorks('gallery'),
		loadWorks('sketch'),
		loadBlocks(['gallery.note'])
	]);
	return { ...works, counts: filterCounts(works.works, sketch.works.length), blocks };
};
