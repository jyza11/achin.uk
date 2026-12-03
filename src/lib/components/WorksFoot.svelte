<script lang="ts">
	import { page } from '$app/state';
	import { langOf, localize, t, ui } from '$lib/i18n';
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

	const lang = $derived(langOf(page.url.pathname));
	const hrefOf = (key: FilterKey) =>
		key === 'sketch'
			? localize('/sketch', lang)
			: localize('/gallery', lang) + (key === 'all' ? '' : `?f=${key}`);

	function click(event: MouseEvent, key: FilterKey) {
		if (!onpick || key === 'sketch') return; // a normal link
		event.preventDefault();
		onpick(key);
	}
</script>

<!-- The original closing block (`header.section-head--footer`), same element and classes, with
     the title and the filter list as its content. Styles: portfolio.css › ART ROUTES. -->
<header class="section-head section-head--footer">
	<div>
		<h1 class="section-title">{t(ui.nav.works, lang)}</h1>
		<nav class="works-filters" aria-label={t(ui.filterWorks, lang)}>
			{#each FILTERS as f}
				{#if counts[f.key] === 0}
					<span class="off" aria-disabled="true">{t(f, lang)}</span>
				{:else}
					<a
						href={hrefOf(f.key)}
						class:on={active === f.key}
						aria-current={active === f.key ? 'true' : undefined}
						onclick={(event) => click(event, f.key)}
					>
						{t(f, lang)}
					</a>
				{/if}
			{/each}
		</nav>
	</div>
</header>
