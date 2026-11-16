import type { PageServerLoad } from './$types';
import { loadBlocks } from '$lib/server/content';

export const load: PageServerLoad = async () => ({
	blocks: await loadBlocks(['events.current_title', 'events.current_note'])
});
