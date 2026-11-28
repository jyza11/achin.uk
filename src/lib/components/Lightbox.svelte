<script lang="ts">
	import { onMount, tick } from 'svelte';
	import { get } from 'svelte/store';
	import { browser } from '$app/environment';
	import { beforeNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import { labelled, langAttr, langOf, localize, t, ui, workTitle } from '$lib/i18n';
	import { lightboxStore } from '$lib/stores/lightbox';

	// Zoom viewer: the whole painting, never cropped, on a white wall. 100 % = fitted to the
	// screen; up to 800 %. Zoom with the + / − buttons, the wheel, a pinch, or a double
	// click / double tap that cycles 100 → 400 → 800 → 100. Drag to move when zoomed in.
	const MIN = 1;
	const MAX = 8;
	const STEPS = [1, 1.5, 2, 3, 4, 6, 8];

	let closeButton: HTMLButtonElement | undefined = $state();
	let stage: HTMLDivElement | undefined = $state();
	let imageError = $state(false);
	let scale = $state(1);
	let tx = $state(0);
	let ty = $state(0);
	let dragging = $state(false);

	// Open/close lifecycle bookkeeping — captured on the closed→open edge, restored
	// on open→closed. Deliberately plain variables, not $state: the effect below
	// writes them, and reactive bookkeeping would make its own writes dependencies.
	let prevOpen = false;
	let previouslyFocused: HTMLElement | null = null;
	let savedOverflow = '';

	// Pointer bookkeeping (plain on purpose — read and written only inside handlers).
	const pointers = new Map<number, { x: number; y: number }>();
	let lastTap = { time: 0, x: 0, y: 0 };
	let moved = false;

	beforeNavigate(() => lightboxStore.close());

	let current = $derived($lightboxStore.works[$lightboxStore.index]);
	const lang = $derived(langOf(page.url.pathname));
	const title = $derived(current ? workTitle(current, lang) : { text: '', lang });
	let percent = $derived(Math.round(scale * 100));

	function reset() {
		scale = 1;
		tx = 0;
		ty = 0;
	}

	// A new work always starts fitted to the screen.
	$effect(() => {
		if (current) {
			imageError = false;
			reset();
		}
	});

	$effect(() => {
		const isOpen = $lightboxStore.isOpen;
		if (!browser) return;
		if (isOpen && !prevOpen) {
			previouslyFocused = document.activeElement as HTMLElement | null;
			savedOverflow = document.body.style.overflow;
			document.body.style.overflow = 'hidden';
			tick().then(() => closeButton?.focus());
		} else if (!isOpen && prevOpen) {
			document.body.style.overflow = savedOverflow;
			previouslyFocused?.focus?.();
			previouslyFocused = null;
			pointers.clear();
		}
		prevOpen = isOpen;
	});

	/** Point relative to the stage centre — the transform's origin. */
	function fromCentre(clientX: number, clientY: number) {
		const r = stage?.getBoundingClientRect();
		if (!r) return { x: 0, y: 0 };
		return { x: clientX - r.left - r.width / 2, y: clientY - r.top - r.height / 2 };
	}

	/** Keep the picture from being dragged off the stage. */
	function clampPan() {
		const r = stage?.getBoundingClientRect();
		if (!r) return;
		const mx = (r.width * (scale - 1)) / 2;
		const my = (r.height * (scale - 1)) / 2;
		tx = Math.min(mx, Math.max(-mx, tx));
		ty = Math.min(my, Math.max(-my, ty));
	}

	/** Zoom to `next`, keeping the point (cx, cy) — relative to the centre — where it is. */
	function zoomTo(next: number, cx = 0, cy = 0) {
		next = Math.min(MAX, Math.max(MIN, next));
		const k = next / scale;
		tx = cx - (cx - tx) * k;
		ty = cy - (cy - ty) * k;
		scale = next;
		clampPan();
	}

	function step(direction: 1 | -1) {
		const next =
			direction === 1
				? (STEPS.find((s) => s > scale + 0.001) ?? MAX)
				: ([...STEPS].reverse().find((s) => s < scale - 0.001) ?? MIN);
		zoomTo(next);
	}

	function cycle(cx: number, cy: number) {
		if (scale < 4) zoomTo(4, cx, cy);
		else if (scale < 8) zoomTo(8, cx, cy);
		else reset();
	}

	function onPointerDown(event: PointerEvent) {
		(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
		pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
		moved = false;
		dragging = true;
	}

	function onPointerMove(event: PointerEvent) {
		const prev = pointers.get(event.pointerId);
		if (!prev) return;
		const before = [...pointers.values()];
		pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
		const after = [...pointers.values()];

		if (after.length === 2) {
			// Pinch: the change in finger distance is the change in zoom, around the midpoint.
			const dist = (p: { x: number; y: number }[]) => Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
			const d0 = dist(before);
			const d1 = dist(after);
			if (d0 > 0) {
				const mid = fromCentre((after[0].x + after[1].x) / 2, (after[0].y + after[1].y) / 2);
				zoomTo(scale * (d1 / d0), mid.x, mid.y);
			}
			moved = true;
			return;
		}
		const dx = event.clientX - prev.x;
		const dy = event.clientY - prev.y;
		if (Math.abs(dx) + Math.abs(dy) > 3) moved = true;
		if (scale > 1) {
			tx += dx;
			ty += dy;
			clampPan();
		}
	}

	function onPointerUp(event: PointerEvent) {
		pointers.delete(event.pointerId);
		if (pointers.size === 0) dragging = false;
		if (moved || pointers.size > 0) return;
		// Two quick taps on the same spot = double click / double tap.
		const now = performance.now();
		const near = Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) < 30;
		if (now - lastTap.time < 320 && near) {
			const p = fromCentre(event.clientX, event.clientY);
			cycle(p.x, p.y);
			lastTap = { time: 0, x: 0, y: 0 };
		} else {
			lastTap = { time: now, x: event.clientX, y: event.clientY };
		}
	}

	// The wheel must be a non-passive listener to stop the page behind from scrolling.
	$effect(() => {
		const el = stage;
		if (!el) return;
		function onWheel(event: WheelEvent) {
			event.preventDefault();
			const p = fromCentre(event.clientX, event.clientY);
			zoomTo(scale * Math.exp(-event.deltaY * 0.0015), p.x, p.y);
		}
		el.addEventListener('wheel', onWheel, { passive: false });
		return () => el.removeEventListener('wheel', onWheel);
	});

	onMount(() => {
		function handleKey(event: KeyboardEvent) {
			const state = get(lightboxStore);
			if (!state.isOpen) return;
			const actions: Record<string, () => void> = {
				Escape: () => lightboxStore.close(),
				ArrowRight: () => lightboxStore.next(),
				ArrowLeft: () => lightboxStore.prev(),
				'+': () => step(1),
				'=': () => step(1),
				'-': () => step(-1),
				'0': reset
			};
			const action = actions[event.key];
			if (!action) return;
			// stopImmediatePropagation so the layout-level Escape (mobile menu) doesn't also
			// fire — one keypress closes one layer.
			event.stopImmediatePropagation();
			action();
		}
		// capture phase = true so we run BEFORE the layout's handler
		document.addEventListener('keydown', handleKey, true);
		return () => {
			document.removeEventListener('keydown', handleKey, true);
			if (browser) document.body.style.overflow = savedOverflow;
		};
	});
</script>

{#if $lightboxStore.isOpen && current}
	<div
		class="zv"
		role="dialog"
		aria-modal="true"
		aria-label={labelled(t(ui.viewer.label, lang), title.text, lang)}
	>
		<header class="zv-top">
			<div class="zv-title">
				<span class="zv-name" lang={langAttr(title.lang, lang)}>{title.text}</span>
				<a class="zv-link" href={localize(`/works/${current.id}`, lang)}>{t(ui.details, lang)} →</a>
			</div>
			<button
				class="zv-close"
				type="button"
				bind:this={closeButton}
				onclick={() => lightboxStore.close()}
				aria-label={t(ui.viewer.close, lang)}
			>
				✕
			</button>
		</header>

		<div
			class="zv-stage"
			class:zoomed={scale > 1}
			class:dragging
			bind:this={stage}
			onpointerdown={onPointerDown}
			onpointermove={onPointerMove}
			onpointerup={onPointerUp}
			onpointercancel={onPointerUp}
			role="presentation"
		>
			{#if imageError}
				<div class="zv-error">
					<p>{t(ui.viewer.failed, lang)}</p>
					<button type="button" onclick={() => (imageError = false)}
						>{t(ui.viewer.retry, lang)}</button
					>
				</div>
			{:else}
				<img
					src={current.hires ?? current.src}
					alt={title.text}
					draggable="false"
					style:transform={`translate(${tx}px, ${ty}px) scale(${scale})`}
					onerror={() => (imageError = true)}
				/>
			{/if}
		</div>

		<footer class="zv-bar">
			{#if $lightboxStore.works.length > 1}
				<button type="button" class="zv-step" onclick={() => lightboxStore.prev()}>
					← <span>{t(ui.viewer.prev, lang)}</span>
				</button>
			{/if}
			<div class="zv-zoom">
				<button
					type="button"
					onclick={() => step(-1)}
					disabled={scale <= MIN}
					aria-label={t(ui.viewer.zoomOut, lang)}>−</button
				>
				<output aria-live="polite" aria-label={t(ui.viewer.level, lang)}>{percent}%</output>
				<button
					type="button"
					onclick={() => step(1)}
					disabled={scale >= MAX}
					aria-label={t(ui.viewer.zoomIn, lang)}>+</button
				>
			</div>
			{#if $lightboxStore.works.length > 1}
				<button type="button" class="zv-step" onclick={() => lightboxStore.next()}>
					<span>{t(ui.viewer.next, lang)}</span> →
				</button>
			{/if}
		</footer>
	</div>
{/if}

<style>
	.zv {
		position: fixed;
		inset: 0;
		z-index: 10001;
		background: var(--paper);
		display: grid;
		grid-template-rows: auto 1fr auto;
		animation: zv-in 0.25s ease both;
	}
	@keyframes zv-in {
		from {
			opacity: 0;
		}
	}
	.zv-top,
	.zv-bar {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 16px;
		padding: 14px 20px;
	}
	.zv-title {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 18px;
		min-width: 0;
	}
	.zv-name {
		font-family: var(--serif);
		font-style: italic;
		font-size: 18px;
		color: var(--ink);
	}
	.zv-link {
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--oxblood);
		border-bottom: 1px solid currentColor;
		padding-bottom: 1px;
		white-space: nowrap;
	}
	.zv-close {
		width: 44px;
		height: 44px;
		flex: none;
		border: 1px solid var(--rule);
		border-radius: 50%;
		background: var(--paper);
		color: var(--ink);
		font-size: 15px;
		cursor: pointer;
	}
	.zv-close:hover {
		border-color: var(--ink);
	}

	.zv-stage {
		position: relative;
		overflow: hidden;
		touch-action: none; /* we handle pan and pinch ourselves */
		user-select: none;
		cursor: zoom-in;
		margin: 0 20px;
	}
	.zv-stage.zoomed {
		cursor: grab;
	}
	.zv-stage.zoomed.dragging {
		cursor: grabbing;
	}
	.zv-stage img {
		position: absolute;
		inset: 0;
		width: 100%;
		height: 100%;
		object-fit: contain; /* the whole painting, never cropped */
		transform-origin: center;
		will-change: transform;
		-webkit-user-drag: none;
	}
	.zv-error {
		position: absolute;
		inset: 0;
		display: grid;
		place-content: center;
		gap: 12px;
		text-align: center;
		font-family: var(--serif);
		color: var(--ink-3);
	}
	.zv-error button {
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.14em;
		color: var(--oxblood);
		background: none;
		border: 0;
		border-bottom: 1px solid currentColor;
		cursor: pointer;
		justify-self: center;
	}

	.zv-bar {
		justify-content: center;
		gap: 28px;
	}
	.zv-zoom {
		display: flex;
		align-items: center;
		border: 1px solid var(--rule);
		border-radius: 999px;
	}
	.zv-zoom button {
		width: 44px;
		height: 44px;
		background: none;
		border: 0;
		font-size: 20px;
		line-height: 1;
		color: var(--ink);
		cursor: pointer;
	}
	.zv-zoom button:disabled {
		color: var(--rule);
		cursor: default;
	}
	.zv-zoom output {
		min-width: 5ch;
		text-align: center;
		font-family: var(--mono);
		font-size: 12px;
		letter-spacing: 0.08em;
		color: var(--ink-2);
	}
	.zv-step {
		display: inline-flex;
		align-items: center;
		gap: 8px;
		min-height: 44px;
		background: none;
		border: 0;
		font-family: var(--mono);
		font-size: 11px;
		letter-spacing: 0.14em;
		text-transform: uppercase;
		color: var(--ink-3);
		cursor: pointer;
	}
	.zv-step:hover {
		color: var(--oxblood);
	}

	@media (max-width: 600px) {
		.zv-top,
		.zv-bar {
			padding: 10px 14px;
		}
		.zv-stage {
			margin: 0 8px;
		}
		.zv-bar {
			gap: 12px;
		}
		.zv-step > span {
			display: none; /* arrows only — the zoom control keeps the room */
		}
	}
	@media (prefers-reduced-motion: reduce) {
		.zv {
			animation: none;
		}
	}
</style>
