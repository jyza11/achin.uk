<script lang="ts">
	import { onMount } from 'svelte';
	import type { Work } from '$lib/data/works';
	import { lightboxStore } from '$lib/stores/lightbox';
	import { bi } from '$lib/text';

	let { data } = $props();
	const b = $derived(data.blocks);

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
	<title>阿晉 Achin｜台灣當代畫家 · Contemporary painter, Taiwan</title>
</svelte:head>

<section class="home-hero">
	<div class="words reveal">
		<h1>
			{sartre.zh}<span class="title-en" lang="en">{sartre.en}</span>
		</h1>
		<p class="by">沙特 · <span lang="en">Jean-Paul Sartre</span></p>

		<p class="intro">
			{jung.zh}<span class="title-en" lang="en">{jung.en}</span>
		</p>
		<p class="by">榮格 · <span lang="en">C. G. Jung</span></p>

		<a class="btn primary" href="/gallery">看作品 · View works <span class="arrow"></span></a>
	</div>

	{#if latest}
		<figure class="main">
			<a href={`/works/${latest.id}`} aria-label={`最新作品 Latest work: ${latest.title}`}>
				<img src={latest.src} alt={latest.alt} fetchpriority="high" />
			</a>
			<figcaption>
				<span>最新作品 · <span lang="en">Latest</span></span>
				<span class="t">{latest.title}</span>
			</figcaption>
		</figure>
	{/if}
</section>

{#if data.works.length > 0}
	<section class="band picks-band">
		<header class="picks-head">
			<h2 class="section-title">精選作品<span class="title-en" lang="en">Selected works</span></h2>
			<button type="button" class="shuffle" onclick={shuffle}>
				換一批 <span lang="en">Shuffle</span>
			</button>
		</header>

		<ul class="picks" class:ready aria-live="polite">
			{#each picks as work, i (work.id)}
				<li>
					<button
						type="button"
						class="pic"
						onclick={() => lightboxStore.open(picks, i)}
						aria-label={`放大 Zoom: ${work.title}`}
					>
						<img src={work.src} alt={work.alt} loading="lazy" />
					</button>
					<a class="cap" href={`/works/${work.id}`}>{work.title}</a>
				</li>
			{/each}
		</ul>
	</section>
{/if}

<section class="closing">
	<blockquote>
		<p>{closing.zh}</p>
		{#if closing.en}<p class="en" lang="en">{closing.en}</p>{/if}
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
	h1 .title-en {
		font-size: 0.56em;
	}
	.intro .title-en {
		font-size: 0.82em;
		line-height: 1.5;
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
	.shuffle [lang='en'] {
		font-family: var(--mono);
		font-size: 10px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		margin-left: 4px;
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
	.closing .en {
		font-style: italic;
		font-size: clamp(16px, 1.6vw, 20px);
		color: var(--ink-3);
		margin-top: 18px;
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
