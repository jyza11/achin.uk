<script lang="ts">
	import { page } from '$app/state';
	import BiText from '$lib/components/BiText.svelte';
	import {
		HTML_LANG,
		labelled,
		langAttr,
		langOf,
		localize,
		mediumLabel,
		t,
		ui,
		workTitle
	} from '$lib/i18n';
	import { lightboxStore } from '$lib/stores/lightbox';

	// One work: the picture (click = zoom), its facts, its story, then three quiet actions.
	// Price, framing and shipping are not in the CMS yet, so the page says "on request"
	// instead of showing a number nobody set.
	let { data } = $props();
	const lang = $derived(langOf(page.url.pathname));
	const work = $derived(data.work);
	const title = $derived(workTitle(work, lang));
	// The title in the other language as a small second line, the way a museum label keeps
	// an original title.
	const other = $derived(lang === 'zh' ? ('en' as const) : ('zh' as const));
	const otherTitle = $derived(
		title.lang === lang ? (other === 'en' ? work.titleEn : work.titleZh) : ''
	);
	const story = $derived({ zh: work.descriptionZh, en: work.descriptionEn });
	const facts = $derived(
		[
			{ label: { zh: '媒材', en: 'Medium' }, v: mediumLabel(work.medium, lang) },
			{ label: { zh: '尺寸', en: 'Size' }, v: work.size },
			{ label: { zh: '年份', en: 'Year' }, v: work.year },
			{ label: { zh: '標價', en: 'Price' }, v: t(work.sold ? ui.sold : ui.onRequest, lang) }
		].filter((f) => f.v)
	);
	const text = {
		actions: { zh: '這件作品', en: 'This work' },
		collect: { zh: '收藏', en: 'Collect' },
		bid: { zh: '競標', en: 'Bid' },
		sponsor: { zh: '贊助', en: 'Sponsor' },
		others: { zh: '其他作品', en: 'Other works' }
	};
	const prev = $derived(workTitle(data.prev, lang));
	const next = $derived(workTitle(data.next, lang));
</script>

<svelte:head>
	<title>{title.text} — {t(ui.site, lang)}</title>
</svelte:head>

<article class="band detail">
	<button
		type="button"
		class="pic"
		onclick={() => lightboxStore.open([work], 0)}
		aria-label={labelled(t(ui.zoom, lang), title.text, lang)}
	>
		<img src={work.src} alt={title.text} />
	</button>

	<div class="side">
		<a class="back" href={localize('/gallery', lang)}>← {t(ui.nav.works, lang)}</a>
		<h1>
			<span lang={langAttr(title.lang, lang)}>{title.text}</span>
			{#if otherTitle && otherTitle !== title.text}<span class="title-en" lang={HTML_LANG[other]}
					>{otherTitle}</span
				>{/if}
		</h1>

		<dl>
			{#each facts as f}
				<div>
					<dt>{t(f.label, lang)}</dt>
					<dd>{f.v}</dd>
				</div>
			{/each}
		</dl>

		{#if story.zh || story.en}
			<div class="story"><BiText text={story} /></div>
		{/if}

		<nav class="acts" aria-label={t(text.actions, lang)}>
			<a href={localize('/contact', lang)}>{t(text.collect, lang)}</a>
			<a href={localize('/bidding', lang)}>{t(text.bid, lang)}</a>
			<a href={`${localize('/sponsorship', lang)}?work=${work.id}`}>{t(text.sponsor, lang)}</a>
		</nav>
	</div>

	<nav class="pager" aria-label={t(text.others, lang)}>
		<a href={localize(`/works/${data.prev.id}`, lang)} lang={langAttr(prev.lang, lang)}
			>← {prev.text}</a
		>
		<a href={localize(`/works/${data.next.id}`, lang)} lang={langAttr(next.lang, lang)}
			>{next.text} →</a
		>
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
