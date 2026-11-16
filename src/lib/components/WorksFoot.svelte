<script lang="ts">
	import { FILTERS, type FilterKey } from '$lib/works-filter';

	// Closing block of the two art routes (/gallery, /sketch): the 作品 title and the artist's
	// fixed filter list, below the works and the note — works first, title last.
	// 手稿 is the /sketch page; every other filter is a view of /gallery. A filter with no
	// works yet (sizes are not in the CMS) is shown but cannot be picked.
	let {
		active,
		counts,
		onpick
	}: {
		active: FilterKey;
		counts: Record<FilterKey, number>;
		/** Given on /gallery: filter in place instead of loading the page again. */
		onpick?: (key: FilterKey) => void;
	} = $props();

	const hrefOf = (key: FilterKey) =>
		key === 'sketch' ? '/sketch' : key === 'all' ? '/gallery' : `/gallery?f=${key}`;

	function click(event: MouseEvent, key: FilterKey) {
		if (!onpick || key === 'sketch') return; // a normal link
		event.preventDefault();
		onpick(key);
	}
</script>

<header class="foot">
	<h1 class="section-title">作品<span class="title-en" lang="en">Works</span></h1>
	<nav class="filters" aria-label="作品篩選 Filter works">
		{#each FILTERS as f}
			{#if counts[f.key] === 0}
				<span class="off" aria-disabled="true">{f.zh} <span lang="en">{f.en}</span></span>
			{:else}
				<a
					href={hrefOf(f.key)}
					class:on={active === f.key}
					aria-current={active === f.key ? 'true' : undefined}
					onclick={(event) => click(event, f.key)}
				>
					{f.zh} <span lang="en">{f.en}</span>
				</a>
			{/if}
		{/each}
	</nav>
</header>

<style>
	/* Same closing rule as `.section-head--footer`, which this block replaces. */
	.foot {
		border-top: 1px solid var(--rule);
		padding-top: 24px;
		margin-top: 56px;
	}
	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 26px;
		margin-top: 28px;
	}
	.filters a,
	.filters .off {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		border-bottom: 1px solid transparent;
		font-family: var(--sans);
		font-size: 14px;
		letter-spacing: 0.04em;
		color: var(--ink-3);
		text-decoration: none;
	}
	.filters [lang='en'] {
		font-family: var(--mono);
		font-size: 10px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		margin-left: 6px;
	}
	.filters a:hover {
		color: var(--oxblood);
	}
	.filters a.on {
		color: var(--ink);
		border-bottom-color: var(--oxblood);
	}
	.filters .off {
		color: #a59d94;
	}
	@media (max-width: 768px) {
		.foot {
			margin-top: 40px;
		}
	}
</style>
