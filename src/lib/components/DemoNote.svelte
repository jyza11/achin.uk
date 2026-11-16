<script lang="ts">
	// One quiet line that says a service is shown but not open yet (no real payment).
	let { zh, en }: { zh: string; en: string } = $props();
</script>

<p class="demo"><span class="dot" aria-hidden="true"></span>{zh} <span lang="en">{en}</span></p>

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
	[lang='en'] {
		color: var(--ink-3);
	}
</style>
