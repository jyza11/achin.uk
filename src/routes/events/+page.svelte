<script lang="ts">
	import { page } from '$app/state';
	import BiText from '$lib/components/BiText.svelte';
	import Tx from '$lib/components/Tx.svelte';
	import { langOf, t, ui } from '$lib/i18n';
	import { bi } from '$lib/text';

	// Exhibitions only — no shop, address, hours or drinks on this page (artist's brief).
	// Photographs of the rooms are still to come.
	let { data } = $props();
	const lang = $derived(langOf(page.url.pathname));
	const title = $derived(
		bi(data.blocks['events.current_title'], {
			zh: '黑客茶舖常設展',
			en: 'Hacha permanent exhibition'
		})
	);
	const note = $derived(bi(data.blocks['events.current_note'], { zh: '', en: '' }));
	const facts = [
		{ label: { zh: '展期', en: 'Dates' }, value: { zh: '2024 – 至今', en: '2024 – Present' } },
		{ label: { zh: '作品', en: 'Works' }, value: { zh: '50+ 件', en: '50+' } },
		{ label: { zh: '展區', en: 'Rooms' }, value: { zh: '8 個', en: '8' } }
	];
</script>

<svelte:head>
	<title>{t(ui.nav.exhibitions, lang)} — {t(ui.site, lang)}</title>
</svelte:head>

<section class="band">
	<header class="section-head">
		<div>
			<span class="section-num">{t(ui.nav.exhibitions, lang)}</span>
			<h1 class="section-title"><Tx text={title} /></h1>
		</div>
	</header>

	<dl class="facts">
		{#each facts as f}
			<div>
				<dt>{t(f.label, lang)}</dt>
				<dd>{t(f.value, lang)}</dd>
			</div>
		{/each}
	</dl>

	{#if note.zh || note.en}
		<div class="note"><BiText text={note} /></div>
	{/if}
</section>

<style>
	.facts {
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(24px, 5vw, 72px);
		margin: 0;
	}
	dt {
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--ink-3);
		margin-bottom: 14px;
	}
	dd {
		margin: 0;
		font-family: var(--serif);
		font-weight: 300;
		font-size: clamp(26px, 3.4vw, 44px);
		line-height: 1.1;
		color: var(--ink);
	}
	.note {
		margin-top: 56px;
		max-width: 56ch;
		font-family: var(--serif);
		font-size: 18px;
		line-height: 1.7;
		color: var(--ink-2);
	}
	@media (max-width: 600px) {
		.facts {
			grid-template-columns: 1fr;
		}
	}
</style>
