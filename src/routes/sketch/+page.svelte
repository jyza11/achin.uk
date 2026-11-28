<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import WorksGrid from '$lib/components/WorksGrid.svelte';
	import BiText from '$lib/components/BiText.svelte';
	import WorksFoot from '$lib/components/WorksFoot.svelte';
	import { langOf, t, ui } from '$lib/i18n';
	import { bi } from '$lib/text';

	// Works come from PocketBase via +page.server.ts (local fallback when it's down).
	let { data } = $props();
	const lang = $derived(langOf(page.url.pathname));
	let sketchWorks = $derived(data.works);
	// No fallback copy on purpose: the note shows only once a `sketch.note` row exists
	// with the artist's own words — the site never invents his text.
	const note = $derived(bi(data.blocks['sketch.note'], { zh: '', en: '' }));
	const hasNote = $derived(Boolean(note.zh || note.en));

	// Minimal-canvas mode — same opt-in as /gallery (see portfolio.css
	// MINIMAL CANVAS MODE section): pure white, no chrome while mounted.
	onMount(() => {
		document.body.classList.add('minimal-canvas');
		return () => document.body.classList.remove('minimal-canvas');
	});
</script>

<svelte:head>
	<title>{t(ui.sketches, lang)} — {t(ui.site, lang)}</title>
</svelte:head>

<!-- Same reading order as /gallery (portfolio.css › ART ROUTES): works → note → title and filters last. -->
<section class="band art-band">
	{#if sketchWorks.length === 0}
		<p class="art-empty">{t(ui.noWorks, lang)}</p>
	{:else}
		<WorksGrid works={sketchWorks} />
	{/if}

	{#if hasNote}
		<div class="art-note">
			<BiText text={note} />
		</div>
	{/if}

	<WorksFoot active="sketch" counts={data.counts} />
</section>
