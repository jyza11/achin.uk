<script lang="ts">
	import BiText from '$lib/components/BiText.svelte';
	import { bi } from '$lib/text';

	// Exhibitions only — no shop, address, hours or drinks on this page (artist's brief).
	// The English lines carry no 中文. Photographs of the rooms are still to come.
	let { data } = $props();
	const title = $derived(
		bi(data.blocks['events.current_title'], {
			zh: '黑客茶舖常設展',
			en: 'Hacha permanent exhibition'
		})
	);
	const note = $derived(bi(data.blocks['events.current_note'], { zh: '', en: '' }));
	const facts = [
		{ zh: '展期', en: 'Dates', vzh: '2024 – 至今', ven: '2024 – Present' },
		{ zh: '作品', en: 'Works', vzh: '50+ 件', ven: '50+' },
		{ zh: '展區', en: 'Rooms', vzh: '8 個', ven: '8' }
	];
</script>

<svelte:head>
	<title>展覽 · Exhibitions — 阿晉 Achin</title>
</svelte:head>

<section class="band">
	<header class="section-head">
		<div>
			<span class="section-num">展覽 · Exhibitions</span>
			<h1 class="section-title">{title.zh}<span class="title-en" lang="en">{title.en}</span></h1>
		</div>
	</header>

	<dl class="facts">
		{#each facts as f}
			<div>
				<dt>{f.zh} <span lang="en">{f.en}</span></dt>
				<dd>{f.vzh}<span lang="en">{f.ven}</span></dd>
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
	dd [lang='en'] {
		display: block;
		font-style: italic;
		font-size: 0.5em;
		color: var(--ink-3);
		margin-top: 8px;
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
