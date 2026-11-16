<script lang="ts">
	import '../app.postcss';

	import { onMount } from 'svelte';
	import { page } from '$app/stores';
	import Lightbox from '$lib/components/Lightbox.svelte';
	interface Props {
		children?: import('svelte').Snippet;
	}

	let { children }: Props = $props();

	// Order fixed by the artist (next-version spec). No numbers, no second Home / Menu button.
	const navItems = [
		{ href: '/', label: '首頁', romaji: 'Home' },
		{ href: '/about', label: '關於', romaji: 'About' },
		{ href: '/gallery', label: '作品', romaji: 'Works' },
		{ href: '/bidding', label: '競標', romaji: 'Bidding' },
		{ href: '/sponsorship', label: '贊助', romaji: 'Sponsorship' },
		{ href: '/collab', label: '聯名', romaji: 'Collab' },
		{ href: '/events', label: '展覽', romaji: 'Exhibitions' },
		{ href: '/contact', label: '聯絡', romaji: 'Contact' }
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

	let currentPath = $derived($page.url.pathname);
	// 作品 stays lit on all three kinds of works page: paintings, sketches, one work.
	const inWorks = (path: string) => /^\/(gallery|sketch|works)(\/|$)/.test(path);
	let isAdmin = $derived(currentPath === '/admin' || currentPath.startsWith('/admin/'));
</script>

{#if isAdmin}
	<!-- /admin is its own client-only app — no site chrome (sidebar, topbar, Lightbox). -->
	{@render children?.()}
{:else}
	<!-- Mobile topbar — only renders on mobile (CSS controls display) -->
	<header class="pf-topbar-mobile">
		<a href="/" class="pf-wordmark-small" onclick={closeMenu}>阿晉 <span lang="en">Achin</span></a>
		<button
			class="pf-menu-btn"
			class:open={menuOpen}
			onclick={toggleMenu}
			aria-label={menuOpen ? 'Close menu' : 'Open menu'}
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
		aria-label="Close menu"
		tabindex={menuOpen ? 0 : -1}
	></button>

	<!-- Sidebar — fixed on desktop, slides in on mobile -->
	<aside class="pf-sidebar" class:open={menuOpen}>
		<a href="/" class="pf-sidebar-wordmark" onclick={closeMenu}>阿晉 <span lang="en">Achin</span></a
		>
		<span class="pf-sidebar-tag">畫家 · 淡水 <span lang="en">Painter · Tamsui</span></span>

		<nav class="pf-sidebar-nav" id="primary-nav" aria-label="Primary">
			{#each navItems as item}
				<a
					href={item.href}
					class:active={item.href === '/'
						? currentPath === '/'
						: item.href === '/gallery'
							? inWorks(currentPath)
							: currentPath === item.href || currentPath.startsWith(item.href + '/')}
					aria-current={currentPath === item.href ? 'page' : undefined}
					onclick={closeMenu}
				>
					<span>{item.label}</span>
					<span class="romaji" lang="en">{item.romaji}</span>
				</a>
			{/each}
		</nav>

		<div class="pf-sidebar-foot">
			© 阿晉 Achin {new Date().getFullYear()}<br />
			淡水 · <span lang="en">Tamsui</span>
		</div>
	</aside>

	<!-- Main content — offset to make room for the fixed sidebar -->
	<div class="pf-content">
		<main class="pf-main">
			{@render children?.()}
		</main>

		<footer class="pf-footer">
			<div>© 阿晉 Achin {new Date().getFullYear()} · All works copyright the artist</div>
			<div class="right">
				原作展示於淡水黑客茶舖 · <span lang="en">Originals on view at Hacha, Tamsui</span>
			</div>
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
</style>
