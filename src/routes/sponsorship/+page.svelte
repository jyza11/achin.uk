<script lang="ts">
	import { onMount } from 'svelte';
	import DemoNote from '$lib/components/DemoNote.svelte';

	// PREVIEW ONLY — no payment is taken. Two ways in: support the artist, or (from a work's
	// page, `?work=<id>`) support one painting. The QR code and the amount field are drawn but
	// switched off until a real payment link exists.
	let { data } = $props();
	let workId = $state<string | null>(null);
	const work = $derived(data.works.find((w) => w.id === workId) ?? null);

	onMount(() => {
		workId = new URLSearchParams(location.search).get('work');
	});
</script>

<svelte:head>
	<title>贊助 · Sponsorship — 阿晉 Achin</title>
</svelte:head>

<section class="band">
	<header class="page-head">
		<h1 class="section-title">贊助<span class="title-en" lang="en">Sponsorship</span></h1>
		<DemoNote zh="贊助即將開放 · 目前為展示" en="Opening soon · Preview only" />
	</header>

	<div class="grid">
		<div class="words">
			{#if work}
				<p class="lead">
					贊助這件作品<span lang="en">Sponsor this work</span>
				</p>
				<a class="chosen" href={`/works/${work.id}`}>
					<img src={work.src} alt={work.alt} />
					<span>{work.title}</span>
				</a>
				<a class="other" href="/sponsorship"
					>改為贊助藝術家 <span lang="en">Sponsor the artist instead</span></a
				>
			{:else}
				<p class="lead">
					贊助阿晉的創作<span lang="en">Support Achin’s work</span>
				</p>
				<p class="body">
					也可以贊助某一件作品：在作品頁選「贊助」。
					<span lang="en">You can also sponsor one painting: choose “Sponsor” on its page.</span>
				</p>
				<a class="other" href="/gallery">看作品 <span lang="en">View works</span> →</a>
			{/if}
		</div>

		<div class="pay" aria-label="贊助方式 How to sponsor">
			<div
				class="qr"
				role="img"
				aria-label="QR Code 位置，尚未開放 · QR code placeholder, not active yet"
			>
				<span></span><span></span><span></span>
				<em>QR Code</em>
			</div>
			<p class="hint">
				掃描後輸入金額即可贊助。<span lang="en">Scan, enter an amount, and pay.</span>
			</p>
			<label class="amount">
				<span>金額 <span lang="en">Amount</span> · NT$</span>
				<input type="number" inputmode="numeric" min="0" placeholder="—" disabled />
			</label>
			<button type="button" class="btn" disabled>贊助 · Sponsor</button>
		</div>
	</div>
</section>

<style>
	.page-head {
		margin-bottom: clamp(40px, 6vw, 72px);
	}
	.grid {
		display: grid;
		grid-template-columns: minmax(0, 1.2fr) minmax(0, 1fr);
		gap: clamp(40px, 8vw, 120px);
		align-items: start;
	}
	.lead {
		font-family: var(--serif);
		font-weight: 300;
		font-size: clamp(24px, 2.8vw, 36px);
		line-height: 1.3;
		margin: 0 0 24px;
	}
	.body {
		font-family: var(--serif);
		font-size: 18px;
		line-height: 1.7;
		color: var(--ink-2);
		max-width: 30em;
		margin: 0 0 28px;
	}
	.lead [lang='en'],
	.body [lang='en'],
	.hint [lang='en'] {
		display: block;
		font-style: italic;
		font-size: 0.8em;
		color: var(--ink-3);
		margin-top: 4px;
	}
	.lead [lang='en'] {
		font-size: 0.6em;
	}
	.chosen {
		display: block;
		max-width: 320px;
		text-decoration: none;
		font-family: var(--serif);
		font-size: 16px;
		color: var(--ink-2);
		margin-bottom: 24px;
	}
	.chosen img {
		display: block;
		width: 100%;
		height: auto;
		margin-bottom: 12px;
	}
	.other {
		display: inline-block;
		padding: 8px 0 2px;
		font-family: var(--sans);
		font-size: 14px;
		color: var(--oxblood);
		border-bottom: 1px solid currentColor;
		text-decoration: none;
	}
	.other [lang='en'] {
		font-family: var(--mono);
		font-size: 10px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		margin-left: 4px;
	}
	.pay {
		display: grid;
		gap: 22px;
		justify-items: start;
	}
	/* A drawn stand-in for the code: three corner marks, no fake pattern that could be scanned. */
	.qr {
		position: relative;
		width: min(100%, 220px);
		aspect-ratio: 1;
		border: 1px solid var(--rule);
		display: grid;
		place-content: center;
	}
	.qr span {
		position: absolute;
		width: 22%;
		aspect-ratio: 1;
		border: 5px solid var(--ink);
		box-shadow:
			inset 0 0 0 5px var(--paper),
			inset 0 0 0 99px var(--ink);
	}
	.qr span:nth-child(1) {
		top: 8%;
		left: 8%;
	}
	.qr span:nth-child(2) {
		top: 8%;
		right: 8%;
	}
	.qr span:nth-child(3) {
		bottom: 8%;
		left: 8%;
	}
	.qr em {
		font-family: var(--mono);
		font-style: normal;
		font-size: 11px;
		letter-spacing: 0.16em;
		text-transform: uppercase;
		color: var(--ink-3);
	}
	.hint {
		font-family: var(--serif);
		font-size: 17px;
		color: var(--ink-2);
		margin: 0;
	}
	.amount {
		display: grid;
		gap: 8px;
		width: min(100%, 220px);
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--ink-3);
	}
	.amount input {
		width: 100%;
		border: 0;
		border-bottom: 1px solid var(--ink);
		border-radius: 0;
		background: none;
		padding: 8px 0;
		font-family: var(--serif);
		font-size: 22px;
		color: var(--ink);
	}
	.amount input:disabled,
	.btn:disabled {
		opacity: 0.45;
		cursor: not-allowed;
	}
	.btn:disabled:hover {
		background: transparent;
		color: var(--ink);
	}
	@media (max-width: 800px) {
		.grid {
			grid-template-columns: 1fr;
		}
	}
</style>
