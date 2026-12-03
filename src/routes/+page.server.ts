import type { PageServerLoad } from './$types';
import { loadWorks } from '$lib/server/works';
import { loadBlocks } from '$lib/server/content';

// Home: the newest painting as the main picture, three paintings picked at random in the
// browser, and three short texts (each editable in the CMS, each with a fallback in the page).
export const load: PageServerLoad = async () => {
	const [gallery, blocks] = await Promise.all([
		loadWorks('gallery'),
		loadBlocks(['home.sartre', 'home.jung', 'home.closing'])
	]);
	return { works: gallery.works, blocks };
};
