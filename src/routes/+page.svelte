<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import type { Work } from '$lib/data/works';
	import Tx from '$lib/components/Tx.svelte';
	import { labelled, langAttr, langOf, localize, t, ui, workTitle } from '$lib/i18n';
	import { lightboxStore } from '$lib/stores/lightbox';
	import { bi } from '$lib/text';

	let { data } = $props();
	const b = $derived(data.blocks);
	const lang = $derived(langOf(page.url.pathname));

	// PROVISIONAL TEXT (2026-11-16): the 中文 lines are stand-ins until the artist's own two
	// sentences are pasted into the CMS; the English lines are to be checked against the
	// printed translations (Sartre tr. Barnes 1956; Jung tr. Hull, CW 7) before launch.
	const sartre = $derived(
		bi(b['home.sartre'], {
			zh: '他在扮演咖啡館裡的侍者。',
			en: 'He is playing at being a waiter in a café.'
		})
	);
	const jung = $derived(
		bi(b['home.jung'], {
			zh: '人格面具其實並不真實：它是個人與社會之間，對於「一個人該以什麼樣貌出現」所達成的妥協。',
			en: 'Fundamentally the persona is nothing real: it is a compromise between individual and society as to what a man should appear to be.'
		})
	);
	// Two lines on purpose — the line break is part of the text.
	const closing = $derived(
		bi(b['home.closing'], {
			zh: '當我們意識到自己戴著面具時，\n我們才重新擁有了自我。',
			en: 'Only when we see that we are wearing a mask\ndo we have ourselves again.'
		})
	);
	const text = {
		title: { zh: '阿晉 Achin｜台灣當代畫家', en: 'Achin | Contemporary painter, Taiwan' },
		sartre: { zh: '沙特', en: 'Jean-Paul Sartre' },
		jung: { zh: '榮格', en: 'C. G. Jung' },
		latest: { zh: '最新作品', en: 'Latest work' },
		selected: { zh: '精選作品', en: 'Selected works' },
		shuffle: { zh: '換一批', en: 'Shuffle' }
	};

	// Main picture = the newest painting. The CMS lists works by `sort`, newest last.
	const latest = $derived(data.works[data.works.length - 1]);

	// Three paintings, different on every visit. The static page carries the first three (for
	// search engines and no-JS readers); the browser swaps in a random set before showing them.
	let chosen = $state<Work[]>([]);
	const picks = $derived(chosen.length > 0 ? chosen : data.works.slice(0, 3));
	let ready = $state(false);

	function shuffle() {
		const pool = [...data.works];
		for (let i = pool.length - 1; i > 0; i--) {
			const j = Math.floor(Math.random() * (i + 1));
			[pool[i], pool[j]] = [pool[j], pool[i]];
		}
		// Never show the same three twice in a row when there are enough works to avoid it.
		const fresh = pool.filter((w) => !picks.some((p) => p.id === w.id));
		chosen = (fresh.length >= 3 ? fresh : pool).slice(0, 3);
	}

	onMount(() => {
		shuffle();
		ready = true;
	});
</script>

<svelte:head>
	<title>{t(text.title, lang)}</title>
</svelte:head>

<section class="home-hero">
	<div class="words reveal">
		<h1><Tx text={sartre} /></h1>
		<p class="by">{t(text.sartre, lang)}</p>

		<p class="intro"><Tx text={jung} /></p>
		<p class="by">{t(text.jung, lang)}</p>

		<a class="btn primary" href={localize('/gallery', lang)}
			>{t(ui.viewWorks, lang)} <span class="arrow"></span></a
		>
	</div>

	{#if latest}
		{@const title = workTitle(latest, lang)}
		<figure class="main">
			<a
				href={localize(`/works/${latest.id}`, lang)}
				aria-label={labelled(t(text.latest, lang), title.text, lang)}
			>
				<img src={latest.src} alt={title.text} fetchpriority="high" />
			</a>
			<figcaption>
				<span>{t(text.latest, lang)}</span>
				<span class="t" lang={langAttr(title.lang, lang)}>{title.text}</span>
			</figcaption>
		</figure>
	{/if}
</section>

{#if data.works.length > 0}
	<section class="band picks-band">
		<header class="picks-head">
			<h2 class="section-title">{t(text.selected, lang)}</h2>
			<button type="button" class="shuffle" onclick={shuffle}>{t(text.shuffle, lang)}</button>
		</header>

		<ul class="picks" class:ready aria-live="polite">
			{#each picks as work, i (work.id)}
				{@const title = workTitle(work, lang)}
				<li>
					<button
						type="button"
						class="pic"
						onclick={() => lightboxStore.open(picks, i)}
						aria-label={labelled(t(ui.zoom, lang), title.text, lang)}
					>
						<img src={work.src} alt={title.text} loading="lazy" />
					</button>
					<a
						class="cap"
						href={localize(`/works/${work.id}`, lang)}
						lang={langAttr(title.lang, lang)}>{title.text}</a
					>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<section class="closing">
	<blockquote>
		<p><Tx text={closing} /></p>
	</blockquote>
</section>

<style>
	.home-hero {
		max-width: 1200px;
		margin: 0 auto;
		padding: clamp(40px, 7vw, 96px) 28px;
		display: grid;
		grid-template-columns: minmax(0, 0.9fr) minmax(0, 1.1fr);
		gap: clamp(40px, 7vw, 112px);
		align-items: center;
		min-height: 78vh;
	}
	/* The two quotations: left-aligned and deliberately small — the painting leads. */
	h1,
	.intro {
		font-family: var(--serif);
		font-weight: 300;
		color: var(--ink);
		margin: 0;
		text-wrap: balance;
	}
	h1 {
		font-size: clamp(28px, 3vw, 40px);
		line-height: 1.25;
	}
	.intro {
		font-size: clamp(18px, 1.6vw, 21px);
		line-height: 1.65;
		color: var(--ink-2);
		max-width: 30em;
		text-wrap: pretty;
	}
	.by {
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--oxblood);
		margin: 14px 0 clamp(36px, 5vw, 56px);
	}
	.main {
		margin: 0;
	}
	.main img {
		display: block;
		width: 100%;
		height: auto;
		max-height: 74vh;
		object-fit: contain; /* whole painting, never cropped */
	}
	.main figcaption {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 16px;
		margin-top: 16px;
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--ink-3);
	}
	.main .t {
		font-family: var(--serif);
		font-style: italic;
		font-size: 15px;
		letter-spacing: 0;
		text-transform: none;
		color: var(--ink-2);
		text-align: right;
	}

	.picks-head {
		display: flex;
		justify-content: space-between;
		align-items: end;
		gap: 24px;
		margin-bottom: clamp(40px, 6vw, 72px);
	}
	.shuffle {
		min-height: 44px;
		padding: 0;
		background: none;
		border: 0;
		border-bottom: 1px solid var(--oxblood);
		font-family: var(--sans);
		font-size: 14px;
		letter-spacing: 0.04em;
		color: var(--oxblood);
		cursor: pointer;
		white-space: nowrap;
	}
	.shuffle:hover {
		color: var(--oxblood-ink);
	}
	.picks {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(28px, 5vw, 72px);
		opacity: 0;
		transition: opacity 0.5s ease;
	}
	.picks.ready {
		opacity: 1;
	}
	/* Same-height boxes keep the row calm; `contain` keeps each painting whole. */
	.pic {
		display: block;
		width: 100%;
		aspect-ratio: 4 / 5;
		padding: 0;
		border: 0;
		background: none;
		cursor: zoom-in;
	}
	.pic img {
		width: 100%;
		height: 100%;
		object-fit: contain;
		object-position: center bottom;
		display: block;
	}
	.pic:focus-visible {
		outline: 2px solid var(--oxblood);
		outline-offset: 6px;
	}
	.cap {
		display: block;
		margin-top: 14px;
		padding: 4px 0;
		font-family: var(--serif);
		font-size: 16px;
		color: var(--ink-2);
		text-decoration: none;
	}
	.cap:hover {
		color: var(--oxblood);
	}

	.closing {
		max-width: 1100px;
		margin: 0 auto;
		padding: clamp(56px, 9vw, 128px) 28px clamp(72px, 10vw, 144px);
	}
	.closing blockquote {
		margin: 0;
		border-top: 1px solid var(--rule);
		padding-top: clamp(40px, 6vw, 72px);
	}
	.closing p {
		font-family: var(--serif);
		font-weight: 300;
		font-size: clamp(22px, 2.6vw, 34px);
		line-height: 1.5;
		color: var(--ink);
		margin: 0;
		white-space: pre-line; /* the two lines are part of the text */
	}

	@media (max-width: 900px) {
		.home-hero {
			grid-template-columns: 1fr;
			min-height: 0;
		}
		.main img {
			max-height: 64vh;
		}
	}
	@media (max-width: 640px) {
		.picks {
			grid-template-columns: 1fr;
			gap: 48px;
		}
		.pic {
			aspect-ratio: auto;
		}
		.pic img {
			height: auto;
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.picks {
			transition: none;
		}
	}
</style>
