<script lang="ts">
	import { onMount } from 'svelte';
	import { replaceState } from '$app/navigation';
	import WorksWall from '$lib/components/WorksWall.svelte';
	import { FILTERS, matches, type FilterKey } from '$lib/works-filter';

	// Paintings and sketches together; the filter list is fixed by the artist. A filter with
	// no works yet (sizes are not in the CMS) stays visible but cannot be picked.
	let { data } = $props();
	let active = $state<FilterKey>('all');

	const counts = $derived(
		Object.fromEntries(
			FILTERS.map((f) => [f.key, data.works.filter((w) => matches(w, f.key)).length])
		) as Record<FilterKey, number>
	);
	const shown = $derived(data.works.filter((w) => matches(w, active)));

	function pick(key: FilterKey) {
		active = key;
		// Keep the choice in the address so a shared link opens the same view.
		replaceState(key === 'all' ? '/works' : `/works?f=${key}`, {});
	}

	onMount(() => {
		const wanted = new URLSearchParams(location.search).get('f') as FilterKey | null;
		if (wanted && FILTERS.some((f) => f.key === wanted) && counts[wanted] > 0) active = wanted;
	});
</script>

<svelte:head>
	<title>作品 · Works — 阿晉 Achin</title>
</svelte:head>

<section class="band">
	<header class="page-head">
		<h1 class="section-title">作品<span class="title-en" lang="en">Works</span></h1>
		<div class="filters" role="group" aria-label="作品篩選 Filter works">
			{#each FILTERS as f}
				<button
					type="button"
					class:on={active === f.key}
					aria-pressed={active === f.key}
					disabled={counts[f.key] === 0}
					onclick={() => pick(f.key)}
				>
					{f.zh} <span lang="en">{f.en}</span>
				</button>
			{/each}
		</div>
	</header>

	{#if shown.length === 0}
		<p class="art-empty">尚無作品 · <span lang="en">No works to show yet.</span></p>
	{:else}
		<WorksWall works={shown} />
	{/if}
</section>

<style>
	.page-head {
		margin-bottom: clamp(48px, 7vw, 96px);
	}
	.filters {
		display: flex;
		flex-wrap: wrap;
		gap: 4px 26px;
		margin-top: 36px;
	}
	.filters button {
		min-height: 44px;
		padding: 0;
		background: none;
		border: 0;
		border-bottom: 1px solid transparent;
		font-family: var(--sans);
		font-size: 14px;
		letter-spacing: 0.04em;
		color: var(--ink-3);
		cursor: pointer;
	}
	.filters button [lang='en'] {
		font-family: var(--mono);
		font-size: 10px;
		letter-spacing: 0.12em;
		text-transform: uppercase;
		margin-left: 4px;
	}
	.filters button:hover:not(:disabled) {
		color: var(--oxblood);
	}
	.filters button.on {
		color: var(--ink);
		border-bottom-color: var(--oxblood);
	}
	.filters button:disabled {
		color: #a59d94;
		cursor: default;
	}
</style>
