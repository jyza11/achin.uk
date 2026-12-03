<script lang="ts">
	import '../app.postcss';

	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import Lightbox from '$lib/components/Lightbox.svelte';
	import {
		HTML_LANG,
		LANGS,
		LANG_NAME,
		SITE,
		basePath,
		langAttr,
		langOf,
		localize,
		t,
		ui,
		type Lang
	} from '$lib/i18n';
	interface Props {
		children?: import('svelte').Snippet;
	}

	let { children }: Props = $props();

	// Order fixed by the artist (next-version spec). No numbers, no second Home / Menu button.
	const navItems = [
		{ href: '/', label: ui.nav.home },
		{ href: '/about', label: ui.nav.about },
		{ href: '/gallery', label: ui.nav.works },
		{ href: '/bidding', label: ui.nav.bidding },
		{ href: '/sponsorship', label: ui.nav.sponsorship },
		{ href: '/collab', label: ui.nav.collab },
		{ href: '/events', label: ui.nav.exhibitions },
		{ href: '/contact', label: ui.nav.contact }
	];

	let menuOpen = $state(false);

	function toggleMenu() {
		menuOpen = !menuOpen;
	}
	function closeMenu() {
		menuOpen = false;
	}

	onMount(() => {
		function handleKeydown(event: KeyboardEvent) {
			if (event.key === 'Escape') closeMenu();
		}
		document.addEventListener('keydown', handleKeydown);
		return () => document.removeEventListener('keydown', handleKeydown);
	});

	let currentPath = $derived(page.url.pathname);
	// The page's language comes from its URL (/en/… = English); `base` is the same page
	// without the /en prefix, which the nav compares against.
	const lang = $derived(langOf(currentPath));
	const base = $derived(basePath(currentPath));
	// 作品 stays lit on all three kinds of works page: paintings, sketches, one work.
	const inWorks = (path: string) => /^\/(gallery|sketch|works)(\/|$)/.test(path);
	// Decoded, so an encoded address such as /%61dmin is recognised as /admin too.
	const decodedPath = $derived.by(() => {
		try {
			return decodeURIComponent(currentPath);
		} catch {
			return currentPath;
		}
	});
	let isAdmin = $derived(decodedPath === '/admin' || decodedPath.startsWith('/admin/'));
	const year = new Date().getFullYear();

	// The server writes <html lang> on a full page load (src/hooks.server.ts); a client-side
	// move between 中文 and English pages has to update it here, or screen readers keep
	// reading English pages with the Chinese voice.
	$effect(() => {
		document.documentElement.lang = HTML_LANG[lang];
	});

	// The 中文 / English switch. The link goes to the same page in the other language; on click
	// (also a middle click, which opens a new tab) it carries the current query (a filter, a
	// chosen work), which cannot be read while prerendering, and stores the choice in the
	// `nf_lang` cookie so Netlify's home-page language redirect follows the visitor's choice
	// from then on (`_redirects`). "Open in new tab" from the context menu fires no event, so
	// it opens the page without the query and the cookie.
	function switchTo(event: MouseEvent, l: Lang) {
		const secure = location.protocol === 'https:' ? '; secure' : '';
		document.cookie = `nf_lang=${l}; path=/; max-age=31536000; samesite=lax${secure}`;
		(event.currentTarget as HTMLAnchorElement).href = localize(base, l) + location.search;
		closeMenu();
	}
</script>

<svelte:head>
	{#if !isAdmin && page.status === 200}
		<link rel="canonical" href={SITE + localize(base, lang)} />
		<link rel="alternate" hreflang="zh-TW" href={SITE + localize(base, 'zh')} />
		<link rel="alternate" hreflang="en" href={SITE + localize(base, 'en')} />
		<link rel="alternate" hreflang="x-default" href={SITE + localize(base, 'zh')} />
	{/if}
</svelte:head>

{#snippet wordmark()}
	<span lang={langAttr('zh', lang)}>阿晉</span> <span lang={langAttr('en', lang)}>Achin</span>
{/snippet}

{#snippet langSwitch(where: string)}
	<nav class="pf-lang {where}" aria-label={t(ui.language, lang)}>
		{#each LANGS as l, i}
			{#if i > 0}<span class="sep" aria-hidden="true">/</span>{/if}
			{#if l === lang}
				<span class="cur" aria-current="true" lang={HTML_LANG[l]}>{LANG_NAME[l]}</span>
			{:else}
				<a
					href={localize(base, l)}
					hreflang={HTML_LANG[l]}
					lang={HTML_LANG[l]}
					onclick={(event) => switchTo(event, l)}
					onauxclick={(event) => switchTo(event, l)}>{LANG_NAME[l]}</a
				>
			{/if}
		{/each}
	</nav>
{/snippet}

{#if isAdmin}
	<!-- /admin is its own client-only app — no site chrome (sidebar, topbar, Lightbox). -->
	{@render children?.()}
{:else}
	<!-- Mobile topbar — only renders on mobile (CSS controls display) -->
	<header class="pf-topbar-mobile">
		<a href={localize('/', lang)} class="pf-wordmark-small" onclick={closeMenu}
			>{@render wordmark()}</a
		>
		{@render langSwitch('in-topbar')}
		<button
			class="pf-menu-btn"
			class:open={menuOpen}
			onclick={toggleMenu}
			aria-label={t(menuOpen ? ui.menuClose : ui.menuOpen, lang)}
			aria-expanded={menuOpen}
			aria-controls="primary-nav"
		>
			<span></span>
		</button>
	</header>

	<!-- Mobile backdrop (visible only when drawer is open on mobile) -->
	<button
		class="pf-sidebar-backdrop"
		class:open={menuOpen}
		onclick={closeMenu}
		aria-label={t(ui.menuClose, lang)}
		tabindex={menuOpen ? 0 : -1}
	></button>

	<!-- Sidebar — fixed on desktop, slides in on mobile -->
	<aside class="pf-sidebar" class:open={menuOpen}>
		<a href={localize('/', lang)} class="pf-sidebar-wordmark" onclick={closeMenu}
			>{@render wordmark()}</a
		>
		<span class="pf-sidebar-tag">{t(ui.tag, lang)}</span>

		<nav class="pf-sidebar-nav" id="primary-nav" aria-label={t(ui.menu, lang)}>
			{#each navItems as item}
				<a
					href={localize(item.href, lang)}
					class:active={item.href === '/'
						? base === '/'
						: item.href === '/gallery'
							? inWorks(base)
							: base === item.href || base.startsWith(item.href + '/')}
					aria-current={base === item.href ? 'page' : undefined}
					onclick={closeMenu}
				>
					<span>{t(item.label, lang)}</span>
				</a>
			{/each}
		</nav>

		{@render langSwitch('in-sidebar')}

		<div class="pf-sidebar-foot">
			© {@render wordmark()}
			{year}<br />
			{t(ui.place, lang)}
		</div>
	</aside>

	<!-- Main content — offset to make room for the fixed sidebar -->
	<div class="pf-content">
		<main class="pf-main">
			{@render children?.()}
		</main>

		<footer class="pf-footer">
			<div>© {t(ui.site, lang)} {year} · {t(ui.copyright, lang)}</div>
			<div class="right">{t(ui.originals, lang)}</div>
		</footer>
	</div>

	<!-- Lightbox mounted once globally; renders nothing while closed -->
	<Lightbox />
{/if}

<style>
	.pf-content {
		margin-left: 220px;
		min-height: 100vh;
		display: flex;
		flex-direction: column;
	}
	.pf-main {
		flex: 1;
		padding: 24px;
		min-width: 0;
	}
	@media (max-width: 768px) {
		.pf-content {
			margin-left: 0;
		}
		.pf-main {
			padding: 16px;
		}
	}

	/* 中文 / English switch: each language named in itself, the current one marked. One copy
	   shows per screen size (sidebar on desktop, top bar on phones), so assistive tech meets
	   it once. */
	.pf-lang {
		display: flex;
		align-items: center;
		gap: 8px;
		font-family: var(--sans);
		font-size: 13px;
		letter-spacing: 0.04em;
		color: var(--ink-3);
	}
	.pf-lang a,
	.pf-lang .cur {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 0 2px;
		border-bottom: 1px solid transparent;
		text-decoration: none;
	}
	.pf-lang a {
		color: var(--ink-3);
	}
	.pf-lang a:hover {
		color: var(--oxblood);
	}
	.pf-lang a:focus-visible {
		outline: 2px solid var(--oxblood);
		outline-offset: 2px;
	}
	.pf-lang .cur {
		color: var(--ink);
		border-bottom-color: var(--oxblood);
	}
	.pf-lang .sep {
		color: var(--rule);
	}
	.pf-lang.in-sidebar {
		margin-top: 8px;
	}
	.pf-lang.in-topbar {
		margin-left: auto;
		margin-right: 10px;
	}
	@media (max-width: 768px) {
		.pf-lang.in-sidebar {
			display: none;
		}
	}
</style>
