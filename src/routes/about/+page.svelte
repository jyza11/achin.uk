<script lang="ts">
	import { page } from '$app/state';
	import profilePic from '$lib/assets/pro.jpg';
	import BiText from '$lib/components/BiText.svelte';
	import Tx from '$lib/components/Tx.svelte';
	import { langOf, localize, t, ui } from '$lib/i18n';
	import { bi } from '$lib/text';

	// Text comes from the CMS `content_blocks` (edited by the artist); each block falls back
	// to the copy below when the CMS has no row for it. Achin's own text, 2026-10-24.
	// Name rule: never the full Chinese name — 中文 uses 阿晉（Achin）, English Achin.
	let { data } = $props();
	const b = $derived(data.blocks);
	const lang = $derived(langOf(page.url.pathname));
	const title = $derived(
		bi(b['about.concept_title'], {
			zh: '物質人格',
			en: 'Material Persona'
		})
	);
	const quote = $derived(
		bi(b['about.quote'], {
			zh: '將自己放進畫布，讓參與的角色自己對話，直到它們安靜下來、找到平衡。',
			en: 'I put myself into the canvas and let the figures in it talk to each other, until they fall quiet and find their balance.'
		})
	);
	// Core idea (next-version spec, 2026-11-16) — replaces the life story on this page.
	const concept = $derived(
		bi(b['about.concept'], {
			zh: '阿晉的創作圍繞一個核心：面具與新陳代謝。他稱之為「物質人格」——整形和濃妝、名牌和豪車，都是面具的一種。\n\n畫面裡反覆出現的綠蝙蝠俠帽、假面面具、黑白斑馬線與黑彈簧，都是面具、防禦與慾望的象徵。\n\n影響他的畫家：米羅、畢卡索、George Condo、Philip Guston、Nicolas Party。',
			en: 'One idea runs through Achin’s work: the mask, and how it renews itself. He calls it the Material Persona — cosmetic surgery and heavy make-up, designer labels and expensive cars are all kinds of mask.\n\nThe green Batman cowl, the masquerade mask, the black-and-white zebra crossing and the black spring that keep returning in his pictures all stand for mask, defence and desire.\n\nPainters who shaped him: Miró, Picasso, George Condo, Philip Guston, Nicolas Party.'
		})
	);
	const practiceTitle = $derived(
		bi(b['about.practice_title'], {
			zh: '核心美學與風格語彙',
			en: 'Core aesthetics and visual vocabulary'
		})
	);
	const practice = $derived(
		bi(b['about.practice'], {
			zh: '阿晉的創作汲取了米羅、畢卡索與康丁斯基的養分，並結合他眼中「融合」的當代台灣味。',
			en: "Achin's work draws on Miró, Picasso and Kandinsky, combined with what he sees as the fusion of contemporary Taiwan."
		})
	);
</script>

<svelte:head>
	<title>{t(ui.nav.about, lang)} — {t(ui.site, lang)}</title>
</svelte:head>

<section class="band">
	<header class="section-head">
		<div>
			<span class="section-num">{t(ui.nav.about, lang)}</span>
			<h1 class="section-title"><Tx text={title} /></h1>
		</div>
	</header>

	<div class="statement">
		<div class="statement-portrait">
			<img src={profilePic} alt={t(ui.site, lang)} />
		</div>
		<div>
			<p class="pq"><Tx text={quote} /></p>
			<BiText text={concept} />

			<h2 class="practice-title"><Tx text={practiceTitle} /></h2>
			<BiText text={practice} headings />
		</div>
	</div>

	<div class="page-cta">
		<a href={localize('/gallery', lang)}>{t(ui.viewWorks, lang)} →</a>
	</div>
</section>
