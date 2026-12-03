<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import WorksGrid from '$lib/components/WorksGrid.svelte';
	import BiText from '$lib/components/BiText.svelte';
	import WorksFoot from '$lib/components/WorksFoot.svelte';
	import { replaceState } from '$app/navigation';
	import { langOf, localize, t, ui } from '$lib/i18n';
	import { bi } from '$lib/text';
	import { FILTERS, matches, type FilterKey } from '$lib/works-filter';

	// Works come from PocketBase via +page.server.ts (server-side, so crawlers get
	// full HTML); `data.source` is 'local' when the backend was unreachable.
	let { data } = $props();
	const lang = $derived(langOf(page.url.pathname));
	// The filter list sits at the foot of the page (WorksFoot). Picking one changes the
	// paintings above, so the page goes back to the top to show them.
	let active = $state<FilterKey>('all');
	let galleryWorks = $derived(data.works.filter((w) => matches(w, active)));

	function pick(key: FilterKey) {
		active = key;
		replaceState(localize('/gallery', lang) + (key === 'all' ? '' : `?f=${key}`), {});
		window.scrollTo({ top: 0 });
	}
	const note = $derived(
		bi(data.blocks['gallery.note'], {
			zh: '原作多數展示於淡水黑客茶舖。',
			en: 'Most of the originals hang at Hacha in Tamsui.'
		})
	);

	// Minimal-canvas mode: adds `body.minimal-canvas` while this route is
	// mounted; removed on navigation away. All the visual overrides (white
	// background, no frames, no hairlines, no paper grain, no pull-hint,
	// hidden footer) live under that class in portfolio.css so any other
	// art-viewing route (e.g. /sketch) can opt in the same way — one line.
	onMount(() => {
		// A shared link such as /gallery?f=m opens the same view.
		const wanted = new URLSearchParams(location.search).get('f') as FilterKey | null;
		if (wanted && wanted !== 'sketch' && FILTERS.some((f) => f.key === wanted)) {
			if (data.counts[wanted] > 0) active = wanted;
		}
		document.body.classList.add('minimal-canvas');
		return () => document.body.classList.remove('minimal-canvas');
	});
</script>

<svelte:head>
	<title>{t(ui.nav.works, lang)} — {t(ui.site, lang)}</title>
</svelte:head>

<!--
	Editorial reading order per artist's brief:
	  1. Artwork first (WorksGrid — image only, no title above)
	  2. Text description (the .art-note paragraph)
	  3. Title and filters last (WorksFoot — reads as a closing colophon,
	     not a lead-in)

	The user lands on the paintings; the section title only appears after they've
	seen and read past the work. On mobile the WorksGrid fills 100dvh, so the
	description + header are revealed by scrolling the page down past the gallery.
-->
<section class="band art-band">
	{#if galleryWorks.length === 0}
		<p class="art-empty">{t(ui.noWorks, lang)}</p>
	{:else}
		<WorksGrid works={galleryWorks} />
	{/if}

	<div class="art-note">
		<BiText text={note} />
	</div>

	<WorksFoot {active} counts={data.counts} onpick={pick} />
</section>
