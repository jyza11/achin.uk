<script lang="ts">
	import BiText from '$lib/components/BiText.svelte';
	import { lightboxStore } from '$lib/stores/lightbox';

	// One work: the picture (click = zoom), its facts, its story, then three quiet actions.
	// Price, framing and shipping are not in the CMS yet, so the page says "on request"
	// instead of showing a number nobody set.
	let { data } = $props();
	const work = $derived(data.work);
	const story = $derived({ zh: work.descriptionZh, en: work.descriptionEn });
	const facts = $derived(
		[
			{ zh: '媒材', en: 'Medium', v: work.medium },
			{ zh: '尺寸', en: 'Size', v: work.size },
			{ zh: '年份', en: 'Year', v: work.year },
			{ zh: '標價', en: 'Price', v: work.sold ? '已售出 · Sold' : '洽詢 · On request' }
		].filter((f) => f.v)
	);
</script>

<svelte:head>
	<title>{work.title} — 阿晉 Achin</title>
</svelte:head>

<article class="band detail">
	<button
		type="button"
		class="pic"
		onclick={() => lightboxStore.open([work], 0)}
		aria-label={`放大 Zoom: ${work.title}`}
	>
		<img src={work.src} alt={work.alt} />
	</button>

	<div class="side">
		<a class="back" href="/gallery">← 作品 <span lang="en">Works</span></a>
		<h1>
			{work.titleZh || work.titleEn}
			{#if work.titleZh && work.titleEn}<span class="title-en" lang="en">{work.titleEn}</span>{/if}
		</h1>

		<dl>
			{#each facts as f}
				<div>
					<dt>{f.zh} <span lang="en">{f.en}</span></dt>
					<dd>{f.v}</dd>
				</div>
			{/each}
		</dl>

		{#if story.zh || story.en}
			<div class="story"><BiText text={story} /></div>
		{/if}

		<nav class="acts" aria-label="這件作品 This work">
			<a href="/contact">收藏 <span lang="en">Collect</span></a>
			<a href="/bidding">競標 <span lang="en">Bid</span></a>
			<a href={`/sponsorship?work=${work.id}`}>贊助 <span lang="en">Sponsor</span></a>
		</nav>
	</div>

	<nav class="pager" aria-label="其他作品 Other works">
		<a href={`/works/${data.prev.id}`}>← {data.prev.title}</a>
		<a href={`/works/${data.next.id}`}>{data.next.title} →</a>
	</nav>
</article>

<style>
	.detail {
		display: grid;
		grid-template-columns: minmax(0, 1.5fr) minmax(0, 1fr);
		gap: clamp(32px, 6vw, 96px);
		align-items: start;
	}
	.pic {
		padding: 0;
		border: 0;
		background: none;
		cursor: zoom-in;
		display: block;
	}
	.pic img {
		display: block;
		width: 100%;
		height: auto;
		max-height: 82vh;
		object-fit: contain; /* whole painting, never cropped */
	}
	.pic:focus-visible {
		outline: 2px solid var(--oxblood);
		outline-offset: 6px;
	}
	.back,
	.pager a {
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--ink-3);
		text-decoration: none;
	}
	.back:hover,
	.pager a:hover {
		color: var(--oxblood);
	}
	h1 {
		font-family: var(--serif);
		font-weight: 300;
		font-size: clamp(30px, 3.6vw, 46px);
		line-height: 1.1;
		margin: 28px 0 36px;
		text-wrap: balance;
	}
	dl {
		margin: 0;
		border-top: 1px solid var(--rule);
	}
	dl div {
		display: grid;
		grid-template-columns: 9.5em 1fr;
		gap: 12px;
		padding: 14px 0;
		border-bottom: 1px solid var(--rule);
	}
	dt {
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		color: var(--ink-3);
		align-self: center;
	}
	dd {
		margin: 0;
		font-family: var(--serif);
		font-size: 17px;
		color: var(--ink);
	}
	.story {
		margin-top: 32px;
	}
	.story :global(p) {
		font-family: var(--serif);
		font-size: 18px;
		line-height: 1.7;
		color: var(--ink-2);
		margin: 0 0 16px;
		max-width: 46ch;
	}
	.story :global(p.bi-en) {
		font-size: 16px;
		color: var(--ink-3);
	}
	/* Three actions drawn as lines, not boxes and not numbered. */
	.acts {
		margin-top: 44px;
		display: grid;
	}
	.acts a {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		padding: 16px 0;
		border-bottom: 1px solid var(--ink);
		font-family: var(--serif);
		font-size: 20px;
		color: var(--ink);
		text-decoration: none;
		transition:
			color 0.2s ease,
			border-color 0.2s ease,
			padding 0.2s ease;
	}
	.acts a [lang='en'] {
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--ink-3);
	}
	.acts a:hover {
		color: var(--oxblood);
		border-color: var(--oxblood);
		padding-left: 8px;
	}
	.pager {
		grid-column: 1 / -1;
		display: flex;
		justify-content: space-between;
		gap: 24px;
		margin-top: clamp(40px, 6vw, 80px);
		padding-top: 24px;
		border-top: 1px solid var(--rule);
	}
	.pager a {
		padding: 10px 0;
	}
	@media (max-width: 860px) {
		.detail {
			grid-template-columns: 1fr;
		}
		.pic img {
			max-height: 70vh;
		}
	}
</style>
