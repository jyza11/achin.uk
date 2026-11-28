import type { PageServerLoad } from './$types';
import { loadAllWorks } from '$lib/server/works';

// Only what the page needs to name a chosen work (`?work=<id>`), not the full records.
export const load: PageServerLoad = async () => ({
	works: (await loadAllWorks()).map(({ id, titleZh, titleEn, src }) => ({
		id,
		titleZh,
		titleEn,
		src
	}))
});
