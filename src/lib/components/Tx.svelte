<script lang="ts">
	import { page } from '$app/state';
	import { langAttr, langOf, pick } from '$lib/i18n';
	import type { Bi } from '$lib/text';

	// One language of a bilingual text, inline (a heading, a quote, a caption). It takes the
	// page's language; while that side is empty it shows the other side, marked with its own
	// `lang` so screen readers switch voice.
	let { text }: { text: Bi } = $props();
	const lang = $derived(langOf(page.url.pathname));
	const shown = $derived(pick(text, lang));
	const attr = $derived(langAttr(shown.lang, lang));
</script>

{#if attr}<span lang={attr}>{shown.text}</span>{:else}{shown.text}{/if}
