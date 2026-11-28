<script lang="ts">
	import { page } from '$app/state';
	import DemoNote from '$lib/components/DemoNote.svelte';
	import { langOf, t, ui } from '$lib/i18n';

	// T-shirts with noin. One large card at a time; swipe or use the arrows to change.
	// Ready-made links out to Achin's own page at noin (never noin's home page). Made-to-order
	// has no noin link — it will run through this site's own shop, which is not open yet.
	// Product photographs, colours and the real list are still to come from noin.
	const lang = $derived(langOf(page.url.pathname));
	const NOIN = 'https://noin.co/product-category/artists/achin/';
	const cards = [
		{ name: { zh: '聯名現成款', en: 'Ready-made' }, price: 'NT$1,280', noin: true },
		{ name: { zh: '聯名訂製款', en: 'Made to order' }, price: 'NT$1,480', noin: false }
	];
	const text = {
		title: { zh: '聯名 T-shirt', en: 'Collab · Achin × noin' },
		// The 中文 line is the artist's own wording; keep it as written.
		buy: { zh: '點這裡去 noin 購買這款 →', en: 'Buy this one at noin →' },
		soon: { zh: '訂製即將開放', en: 'Made-to-order opens soon' },
		prev: { zh: '上一款', en: 'Previous' },
		next: { zh: '下一款', en: 'Next' }
	};

	let track: HTMLDivElement | undefined = $state();
	let index = $state(0);

	function go(i: number) {
		const el = track;
		if (!el) return;
		el.scrollTo({ left: el.clientWidth * i, behavior: 'smooth' });
	}
	function onScroll() {
		if (track) index = Math.round(track.scrollLeft / track.clientWidth);
	}
</script>

<svelte:head>
	<title>{t(ui.nav.collab, lang)} — {t(ui.site, lang)}</title>
</svelte:head>

<section class="band">
	<header class="page-head">
		<h1 class="section-title">{t(text.title, lang)}</h1>
	</header>

	<div class="track" bind:this={track} onscroll={onScroll}>
		{#each cards as card, i}
			<article class="card" aria-label={t(card.name, lang)} aria-hidden={index !== i}>
				<div class="tee" aria-hidden="true">
					<svg viewBox="0 0 200 180" fill="none" stroke="currentColor" stroke-width="1">
						<path
							d="M70 12 C80 26 120 26 130 12 L172 30 L192 70 L164 84 L152 66 L152 168 L48 168 L48 66 L36 84 L8 70 L28 30 Z"
							stroke-linejoin="round"
						/>
					</svg>
				</div>
				<div class="info">
					<h2>{t(card.name, lang)}</h2>
					<p class="price">{card.price}</p>
					{#if card.noin}
						<a
							class="buy"
							href={NOIN}
							target="_blank"
							rel="noopener noreferrer"
							tabindex={index === i ? 0 : -1}>{t(text.buy, lang)}</a
						>
					{:else}
						<DemoNote text={text.soon} />
					{/if}
				</div>
			</article>
		{/each}
	</div>

	<div class="ctrl">
		<button
			type="button"
			onclick={() => go(index - 1)}
			disabled={index === 0}
			aria-label={t(text.prev, lang)}>←</button
		>
		<span>{index + 1} / {cards.length}</span>
		<button
			type="button"
			onclick={() => go(index + 1)}
			disabled={index === cards.length - 1}
			aria-label={t(text.next, lang)}>→</button
		>
	</div>
</section>

<style>
	.page-head {
		margin-bottom: clamp(40px, 6vw, 72px);
	}
	.track {
		display: flex;
		overflow-x: auto;
		scroll-snap-type: x mandatory;
		scrollbar-width: none;
	}
	.track::-webkit-scrollbar {
		display: none;
	}
	.card {
		flex: 0 0 100%;
		scroll-snap-align: start;
		display: grid;
		grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
		gap: clamp(32px, 7vw, 104px);
		align-items: center;
	}
	.tee {
		aspect-ratio: 10 / 9;
		display: grid;
		place-items: center;
		color: var(--ink-3);
		background: var(--paper-2);
	}
	.tee svg {
		width: 62%;
		height: auto;
	}
	h2 {
		font-family: var(--serif);
		font-weight: 300;
		font-size: clamp(28px, 3.4vw, 44px);
		line-height: 1.1;
		margin: 0;
	}
	.price {
		font-family: var(--mono);
		font-size: 15px;
		letter-spacing: 0.06em;
		color: var(--ink);
		margin: 24px 0 0;
		padding-top: 20px;
		border-top: 1px solid var(--rule);
	}
	.buy {
		display: inline-block;
		margin-top: 28px;
		padding-bottom: 6px;
		border-bottom: 1px solid var(--oxblood);
		font-family: var(--serif);
		font-size: 19px;
		color: var(--oxblood);
		text-decoration: none;
	}
	.buy:hover {
		color: var(--oxblood-ink);
	}
	.ctrl {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 20px;
		margin-top: clamp(32px, 5vw, 56px);
		font-family: var(--mono);
		font-size: 12px;
		letter-spacing: 0.14em;
		color: var(--ink-3);
	}
	.ctrl button {
		width: 44px;
		height: 44px;
		border: 1px solid var(--rule);
		border-radius: 50%;
		background: none;
		color: var(--ink);
		font-size: 16px;
		cursor: pointer;
	}
	.ctrl button:hover:not(:disabled) {
		border-color: var(--ink);
	}
	.ctrl button:disabled {
		color: var(--rule);
		cursor: default;
	}
	@media (max-width: 760px) {
		.card {
			grid-template-columns: 1fr;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.track {
			scroll-behavior: auto;
		}
	}
</style>
