// Runs after `vite build` (part of `npm run build`). Two checks on the static output:
//
// 1. Every prerendered 中文 page has its English twin (index.html ↔ en.html, x.html ↔ en/x.html).
//    The English pages are found only through links while prerendering. An English address that
//    was not prerendered would be served the 中文 file by SvelteKit (the /en reroute falls back
//    to the prerendered page of the same route), a silent wrong-language page. So the build
//    fails instead (review 2026-11-28).
// 2. No page still carries the `lang="%lang%"` placeholder from src/app.html.
//
// Usage: node scripts/check-i18n-build.mjs [output dir, default build]. Node built-ins only.
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const out = process.argv[2] ?? 'build';
const pages = [];
(function walk(dir) {
	for (const name of readdirSync(dir)) {
		const path = join(dir, name);
		if (statSync(path).isDirectory()) {
			if (name !== '_app') walk(path);
		} else if (name.endsWith('.html')) {
			pages.push(relative(out, path));
		}
	}
})(out);

const isEnglish = (page) => page === 'en.html' || page.startsWith('en/');
const zh = pages.filter((page) => !isEnglish(page));
const en = new Set(pages.filter(isEnglish));
const twin = (page) => (page === 'index.html' ? 'en.html' : `en/${page}`);

const missing = zh.filter((page) => !en.has(twin(page)));
const placeholder = pages.filter((page) =>
	readFileSync(join(out, page), 'utf8').includes('lang="%lang%"')
);

const list = (items) => items.slice(0, 10).join(', ') + (items.length > 10 ? ', …' : '');
if (missing.length > 0) {
	console.error(`[i18n] ${missing.length} 中文 page(s) have no English twin: ${list(missing)}`);
}
if (placeholder.length > 0) {
	console.error(
		`[i18n] ${placeholder.length} page(s) still say lang="%lang%": ${list(placeholder)}`
	);
}
if (missing.length > 0 || placeholder.length > 0) process.exit(1);

console.log(`[i18n] ${zh.length} 中文 + ${en.size} English pages, every 中文 page has its twin.`);
