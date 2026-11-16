import type { PageServerLoad } from './$types';
import { loadAllWorks } from '$lib/server/works';

export const load: PageServerLoad = async () => ({ works: await loadAllWorks() });
