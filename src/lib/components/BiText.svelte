<script lang="ts">
	import { page } from '$app/state';
	import { langAttr, langOf, pick } from '$lib/i18n';
	import { paragraphs, type Bi } from '$lib/text';

	// A bilingual prose block, shown in the page's language (one language per page, 2026-11-28).
	// While that side is empty it shows the other side, marked with its own `lang`.
	// `headings`: a paragraph with several lines renders its first line as a small heading
	// and each further line as its own paragraph — lets an editor write a titled list in a
	// plain textarea (e.g. the style section on /about). Off by default.
	let {
		text,
		class: cls = '',
		headings = false
	}: { text: Bi; class?: string; headings?: boolean } = $props();

	const lang = $derived(langOf(page.url.pathname));
	const shown = $derived(pick(text, lang));
	const attr = $derived(langAttr(shown.lang, lang));

	const lines = (para: string) =>
		para
			.split('\n')
			.map((l) => l.trim())
			.filter(Boolean);
</script>

{#each paragraphs(shown.text) as para}
	{@const ls = headings ? lines(para) : [para]}
	{#if ls.length > 1}
		<h3 class="bi-h" lang={attr}>{ls[0]}</h3>
		{#each ls.slice(1) as l}
			<p class={cls} lang={attr}>{l}</p>
		{/each}
	{:else}
		<p class={cls} lang={attr}>{ls[0]}</p>
	{/if}
{/each}
