import type { Handle } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import { HTML_LANG, langOf } from '$lib/i18n';
import { securityHeaders } from '$lib/server/security-headers';

// <html lang> for every page: src/app.html carries a `%lang%` placeholder. Also runs while
// prerendering, so the static /en/… pages get lang="en".
const lang: Handle = ({ event, resolve }) =>
	resolve(event, {
		transformPageChunk: ({ html }) =>
			html.replace('<html lang="%lang%"', `<html lang="${HTML_LANG[langOf(event.url.pathname)]}"`)
	});

// Keep next-ui's language transform and Phase 1's function headers in the same handle.
// Prerendered pages also receive Netlify's static headers from netlify.toml.
export const handle = sequence(lang, securityHeaders);
