<script lang="ts">
	import { page } from '$app/state';
	import BiText from '$lib/components/BiText.svelte';
	import Tx from '$lib/components/Tx.svelte';
	import { langAttr, langOf, pick, t, ui } from '$lib/i18n';
	import { bi } from '$lib/text';

	// Contact copy + details come from CMS content_blocks (fallback: the 2026-10-24 text below).
	// The paintings hang at Hacha, Achin's restaurant in Tamsui — there is no studio.
	// `contact.hours` is one line per row, "label | value", in each language.
	// Email and Instagram rows render only when the block has a value — no placeholders on a
	// live site. The fake contact form was removed 2026-10-24 (it dropped every message);
	// a real form (Netlify Forms) is a later slice.
	let { data } = $props();
	const b = $derived(data.blocks);
	const lang = $derived(langOf(page.url.pathname));
	const title = $derived(bi(b['contact.title'], { zh: '拜訪預約', en: 'Book a visit' }));
	const headline = $derived(
		bi(b['contact.headline'], {
			zh: '來淡水，感受原作。',
			en: 'Come to Tamsui and experience the originals.'
		})
	);
	const intro = $derived(
		bi(b['contact.intro'], {
			zh: '阿晉（Achin）的原作展示於他在淡水經營的餐廳黑客茶舖。營業時間內歡迎來看畫。拜訪阿晉本人，聊聊他創作背後的意義，收藏、委託或合作，歡迎洽詢（價格另議）。',
			en: "Achin's original paintings hang at Hacha, the restaurant he runs in Tamsui, and you are welcome to see them during opening hours. Visit Achin in person and talk with him about the meaning behind his work. For collecting, commissions or collaborations, please get in touch. Prices on request."
		})
	);
	const hoursText = $derived(
		bi(b['contact.hours'], { zh: '黑客茶舖 每日 | 12:30–21:00', en: 'Hacha, daily | 12:30–21:00' })
	);
	const address = $derived(
		bi(b['contact.address'], {
			zh: '黑客茶舖\n新北市淡水區北新路117-2號',
			en: 'Hacha\nNo. 117-2, Beixin Rd, Tamsui, New Taipei'
		})
	);
	const contactEmail = $derived((b['contact.email']?.en || b['contact.email']?.zh || '').trim());
	const instagram = $derived(
		(b['contact.instagram']?.en || b['contact.instagram']?.zh || '').trim()
	);
	const text = {
		email: { zh: '電子郵件', en: 'Email' },
		address: { zh: '地址', en: 'Address' }
	};

	const hoursShown = $derived(pick(hoursText, lang));
	const hours = $derived(
		hoursShown.text
			.split('\n')
			.map((l) => l.split('|').map((s) => s.trim()))
			.filter((r) => r.length === 2 && r[0])
	);
	const addressShown = $derived(pick(address, lang));
	const lines = (value: string) => value.split('\n').filter((l) => l.trim());
</script>

<svelte:head>
	<title>{t(ui.nav.contact, lang)} — {t(ui.site, lang)}</title>
</svelte:head>

<section class="band">
	<header class="section-head">
		<div>
			<span class="section-num">{t(ui.nav.contact, lang)}</span>
			<h1 class="section-title"><Tx text={title} /></h1>
		</div>
		<div class="section-aside">{t(ui.place, lang)}</div>
	</header>

	<div class="visit">
		<div class="visit-text">
			<h2><Tx text={headline} /></h2>
			<BiText text={intro} />
			<div class="hours" lang={langAttr(hoursShown.lang, lang)}>
				{#each hours as [label, value]}
					<div class="hours-row" class:closed={/request|closed|休/i.test(value)}>
						<span>{label}</span>
						<span>{value}</span>
					</div>
				{/each}
			</div>
		</div>

		<div class="visit-card">
			<h3>{t(ui.nav.contact, lang)}</h3>
			{#if contactEmail}
				<div class="row">
					<span class="k">{t(text.email, lang)}</span>
					<span class="v"><a href="mailto:{contactEmail}">{contactEmail}</a></span>
				</div>
			{/if}
			{#if instagram}
				<div class="row">
					<span class="k">Instagram</span>
					<span class="v">
						<a href="https://www.instagram.com/{instagram.replace(/^@/, '')}/" rel="noopener"
							>{instagram}</a
						>
					</span>
				</div>
			{/if}
			<h3 class="addr-head">{t(text.address, lang)}</h3>
			<div class="addr" lang={langAttr(addressShown.lang, lang)}>
				{#each lines(addressShown.text) as l}{l}<br />{/each}
			</div>
		</div>
	</div>
</section>

<style>
	/* Second heading in the card: the address follows the contact rows. */
	.addr-head {
		margin-top: 28px;
	}
</style>
