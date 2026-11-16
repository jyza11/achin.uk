<script lang="ts">
	import DemoNote from '$lib/components/DemoNote.svelte';
	import { isMultiPanel } from '$lib/works-filter';

	// PREVIEW ONLY — no bids are taken and no money moves. Every painting is a lot. The two
	// opening prices are the artist's display figures for this preview, not real prices; the
	// real prices and auction times are still to be set.
	let { data } = $props();
	const OPENING = { single: 8800, multi: 18800 };
	const nt = (n: number) => `NT$${n.toLocaleString('en-US')}`;
	const lots = $derived(
		data.works.map((work, i) => ({
			work,
			lot: String(i + 1).padStart(2, '0'),
			opening: isMultiPanel(work) ? OPENING.multi : OPENING.single
		}))
	);
	const rules = [
		{ zh: '每一件作品都可以競標。', en: 'Every work can be bid on.' },
		{ zh: '每次加價最少 NT$500。', en: 'Each bid raises the price by at least NT$500.' },
		{
			zh: '最後 5 分鐘內有人出價，結標時間延長 5 分鐘。',
			en: 'A bid in the last 5 minutes extends the closing time by 5 minutes.'
		}
	];
</script>

<svelte:head>
	<title>競標 · Bidding — 阿晉 Achin</title>
</svelte:head>

<section class="band">
	<header class="page-head">
		<h1 class="section-title">競標<span class="title-en" lang="en">Bidding</span></h1>
		<DemoNote zh="競標即將開放 · 目前為展示" en="Opening soon · Preview only" />
	</header>

	<ul class="rules">
		{#each rules as r}
			<li>{r.zh}<span lang="en">{r.en}</span></li>
		{/each}
	</ul>

	<ul class="lots">
		{#each lots as { work, lot, opening } (work.id)}
			<li>
				<a href={`/works/${work.id}`}>
					<div class="thumb"><img src={work.src} alt={work.alt} loading="lazy" /></div>
					<div class="row">
						<span class="lot">Lot {lot}</span>
						<span class="t">{work.titleZh || work.titleEn}</span>
					</div>
					<div class="row price">
						<span>展示起標價 <span lang="en">Preview opening</span></span>
						<span class="n">{nt(opening)}</span>
					</div>
				</a>
			</li>
		{/each}
	</ul>

	<div class="page-cta">
		<p>想在開放時收到通知？<span lang="en">Want to hear when bidding opens?</span></p>
		<a href="/contact">聯絡 · Contact →</a>
	</div>
</section>

<style>
	.page-head {
		margin-bottom: clamp(40px, 6vw, 72px);
	}
	.rules {
		list-style: none;
		margin: 0 0 clamp(56px, 8vw, 104px);
		padding: 0;
		max-width: 44em;
		border-top: 1px solid var(--rule);
	}
	.rules li {
		padding: 18px 0;
		border-bottom: 1px solid var(--rule);
		font-family: var(--serif);
		font-size: 19px;
		color: var(--ink);
	}
	.rules [lang='en'],
	.page-cta [lang='en'] {
		display: block;
		font-style: italic;
		font-size: 16px;
		color: var(--ink-3);
		margin-top: 2px;
	}
	.lots {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(40px, 6vw, 80px) clamp(28px, 5vw, 72px);
	}
	.lots a {
		display: block;
		text-decoration: none;
		color: inherit;
	}
	.thumb {
		aspect-ratio: 4 / 5;
	}
	.thumb img {
		width: 100%;
		height: 100%;
		object-fit: contain; /* whole painting, never cropped */
		object-position: center bottom;
		display: block;
	}
	.row {
		display: flex;
		justify-content: space-between;
		align-items: baseline;
		gap: 12px;
		margin-top: 14px;
	}
	.lot,
	.price {
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--ink-3);
	}
	.lot {
		color: var(--oxblood);
	}
	.t {
		font-family: var(--serif);
		font-size: 16px;
		color: var(--ink-2);
		text-align: right;
	}
	.price {
		margin-top: 8px;
		padding-top: 8px;
		border-top: 1px solid var(--rule);
	}
	.price .n {
		font-size: 13px;
		letter-spacing: 0.04em;
		color: var(--ink);
	}
	.lots a:hover .t {
		color: var(--oxblood);
	}
	@media (max-width: 900px) {
		.lots {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 480px) {
		.lots {
			column-gap: 20px;
		}
		.row {
			flex-direction: column;
			gap: 2px;
		}
		.t {
			text-align: left;
		}
	}
</style>
