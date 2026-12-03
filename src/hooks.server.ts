import { sequence } from '@sveltejs/kit/hooks';
import { securityHeaders } from '$lib/server/security-headers';

// At the next-ui merge, compose its lang handle as sequence(lang, securityHeaders).
export const handle = sequence(securityHeaders);
