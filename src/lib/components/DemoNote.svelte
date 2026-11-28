<script lang="ts">
	import { page } from '$app/state';
	import { langOf, t } from '$lib/i18n';
	import type { Bi } from '$lib/text';

	// One quiet line that says a service is shown but not open yet (no real payment).
	let { text }: { text: Bi } = $props();
	const lang = $derived(langOf(page.url.pathname));
</script>

<p class="demo"><span class="dot" aria-hidden="true"></span>{t(text, lang)}</p>

<style>
	.demo {
		display: inline-flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 2px 10px;
		margin: 28px 0 0;
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--oxblood);
	}
	.dot {
		width: 6px;
		height: 6px;
		border-radius: 50%;
		background: currentColor;
		align-self: center;
	}
</style>
