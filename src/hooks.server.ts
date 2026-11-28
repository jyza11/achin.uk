import type { Handle } from '@sveltejs/kit';
import { sequence } from '@sveltejs/kit/hooks';
import { HTML_LANG, langOf } from '$lib/i18n';

// <html lang> for every page: src/app.html carries a `%lang%` placeholder. Also runs while
// prerendering, so the static /en/… pages get lang="en".
const lang: Handle = ({ event, resolve }) =>
	resolve(event, {
		transformPageChunk: ({ html }) =>
			html.replace('<html lang="%lang%"', `<html lang="${HTML_LANG[langOf(event.url.pathname)]}"`)
	});

// One `handle` for the whole app, built with `sequence()`. The /admin security headers
// (AGENTS.md › Deployment, after launch) join this list. Headers set here reach only the
// function routes (/admin, /q/*); prerendered pages get theirs from netlify.toml.
export const handle = sequence(lang);
