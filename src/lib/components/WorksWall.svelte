<script lang="ts">
	import type { Work } from '$lib/data/works';
	import { lightboxStore } from '$lib/stores/lightbox';

	// A quiet wall of works: every picture whole (no crop), a lot of white around it.
	// Picture = open the zoom viewer. Title = go to the work's own page.
	let { works = [], columns = 3 }: { works?: Work[]; columns?: 2 | 3 } = $props();
</script>

<ul class="wall" class:two={columns === 2}>
	{#each works as work, i (work.id)}
		<li>
			<button
				type="button"
				class="pic"
				onclick={() => lightboxStore.open(works, i)}
				aria-label={`放大 Zoom: ${work.title}`}
			>
				<img src={work.src} alt={work.alt} loading="lazy" decoding="async" />
			</button>
			<a class="cap" href={`/works/${work.id}`}>
				<span class="t">{work.titleZh || work.titleEn}</span>
				{#if work.titleZh && work.titleEn}<span class="e" lang="en">{work.titleEn}</span>{/if}
			</a>
		</li>
	{/each}
</ul>

<style>
	/* Even rows of same-shaped boxes: the page keeps its shape while pictures load (only the
	   ones near the screen are fetched), and `contain` keeps every painting whole. */
	.wall {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		grid-template-columns: repeat(3, minmax(0, 1fr));
		gap: clamp(48px, 7vw, 96px) clamp(28px, 5vw, 72px);
	}
	.wall.two {
		grid-template-columns: repeat(2, minmax(0, 1fr));
	}
	.pic {
		display: block;
		width: 100%;
		aspect-ratio: 4 / 5;
		padding: 0;
		border: 0;
		background: none;
		cursor: zoom-in;
	}
	.pic img {
		display: block;
		width: 100%;
		height: 100%;
		object-fit: contain; /* never cropped */
		object-position: center bottom;
	}
	.pic:focus-visible {
		outline: 2px solid var(--oxblood);
		outline-offset: 6px;
	}
	.cap {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 2px 10px;
		margin-top: 14px;
		padding: 4px 0; /* taller touch target */
		font-family: var(--serif);
		font-size: 16px;
		color: var(--ink-2);
		text-decoration: none;
	}
	.cap .e {
		font-style: italic;
		font-size: 14px;
		color: var(--ink-3);
	}
	.cap:hover .t {
		color: var(--oxblood);
	}
	@media (max-width: 900px) {
		.wall {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}
	@media (max-width: 480px) {
		.wall {
			column-gap: 20px;
		}
		.cap {
			font-size: 14px;
		}
		.cap .e {
			font-size: 12px;
		}
	}
</style>
