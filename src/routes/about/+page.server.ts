import type { PageServerLoad } from './$types';
import { loadBlocks } from '$lib/server/content';

// Slugs this page renders. Each falls back to the hardcoded text in +page.svelte.
const ABOUT_SLUGS = [
	'about.concept_title',
	'about.quote',
	'about.concept',
	'about.practice_title',
	'about.practice'
] as const;

export const load: PageServerLoad = async () => ({ blocks: await loadBlocks([...ABOUT_SLUGS]) });
