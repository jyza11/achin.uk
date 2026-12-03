import type { Reroute } from '@sveltejs/kit';
import { basePath, langOf } from '$lib/i18n';

// English pages live at /en/… and reuse the 中文 routes: /en/gallery renders
// src/routes/gallery, and the page reads its language from the URL (`langOf`). Runs on the
// server, in the browser and while prerendering. /admin and /q/* have no English version,
// so /en/admin and /en/q/… stay unmatched (404) — also when written encoded (/en/%61dmin).
export const reroute: Reroute = ({ url }) => {
	if (langOf(url.pathname) !== 'en') return;
	const base = basePath(url.pathname);
	let decoded: string;
	try {
		decoded = decodeURIComponent(base);
	} catch {
		return; // malformed escape: leave the URL as it is, which ends in a 404
	}
	if (/^\/(admin|q)(\/|$)/.test(decoded)) return;
	return base;
};
