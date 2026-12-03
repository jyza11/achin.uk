<script lang="ts">
	import { onMount } from 'svelte';
	import { page } from '$app/state';
	import DemoNote from '$lib/components/DemoNote.svelte';
	import { langAttr, langOf, localize, t, ui, workTitle } from '$lib/i18n';

	// PREVIEW ONLY — no payment is taken. Two ways in: support the artist, or (from a work's
	// page, `?work=<id>`) support one painting. The QR code and the amount field are drawn but
	// switched off until a real payment link exists.
	let { data } = $props();
	const lang = $derived(langOf(page.url.pathname));
	let workId = $state<string | null>(null);
	const work = $derived(data.works.find((w) => w.id === workId) ?? null);
	const text = {
		sponsorWork: { zh: '贊助這件作品', en: 'Sponsor this work' },
		instead: { zh: '改為贊助藝術家', en: 'Sponsor the artist instead' },
		sponsorArtist: { zh: '贊助阿晉的創作', en: 'Support Achin’s work' },
		body: {
			zh: '也可以贊助某一件作品：在作品頁選「贊助」。',
			en: 'You can also sponsor one painting: choose “Sponsor” on its page.'
		},
		how: { zh: '贊助方式', en: 'How to sponsor' },
		qr: { zh: 'QR Code 位置，尚未開放', en: 'QR code placeholder, not active yet' },
		hint: { zh: '掃描後輸入金額即可贊助。', en: 'Scan, enter an amount, and pay.' },
		amount: { zh: '金額', en: 'Amount' },
		sponsor: { zh: '贊助', en: 'Sponsor' }
	};

	onMount(() => {
		workId = new URLSearchParams(location.search).get('work');
	});
</script>

<svelte:head>
	<title>{t(ui.nav.sponsorship, lang)} — {t(ui.site, lang)}</title>
</svelte:head>

<section class="band">
	<header class="page-head">
		<h1 class="section-title">{t(ui.nav.sponsorship, lang)}</h1>
		<DemoNote text={ui.previewOnly} />
	</header>

	<div class="grid">
		<div class="words">
			{#if work}
				{@const title = workTitle(work, lang)}
				<p class="lead">{t(text.sponsorWork, lang)}</p>
				<a class="chosen" href={localize(`/works/${work.id}`, lang)}>
					<img src={work.src} alt={title.text} />
					<span lang={langAttr(title.lang, lang)}>{title.text}</span>
				</a>
				<a class="other" href={localize('/sponsorship', lang)}>{t(text.instead, lang)}</a>
			{:else}
				<p class="lead">{t(text.sponsorArtist, lang)}</p>
				<p class="body">{t(text.body, lang)}</p>
				<a class="other" href={localize('/gallery', lang)}>{t(ui.viewWorks, lang)} →</a>
			{/if}
		</div>

		<div class="pay" aria-label={t(text.how, lang)}>
			<div class="qr" role="img" aria-label={t(text.qr, lang)}>
				<span></span><span></span><span></span>
				<em>QR Code</em>
			</div>
			<p class="hint">{t(text.hint, lang)}</p>
			<label class="amount">
				<span>{t(text.amount, lang)} · NT$</span>
				<input type="number" inputmode="numeric" min="0" placeholder="—" disabled />
			</label>
			<button type="button" class="btn" disabled>{t(text.sponsor, lang)}</button>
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
