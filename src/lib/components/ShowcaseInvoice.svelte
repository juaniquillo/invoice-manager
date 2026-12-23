<script lang="ts">
	import { onMount, tick } from 'svelte';
	import {
		INVOICE_LANGUAGES,
		INVOICE_TEMPLATES,
		getInvoiceLanguageMeta,
		getInvoiceTemplateMeta,
		type InvoiceLanguage,
		type InvoiceTemplateId
	} from '../invoices';
	import { initZoomable, type ZoomController, type ZoomState } from '../zoomable';

	const PREVIEW_WIDTH = 860;
	const PREVIEW_HEIGHT = 1113;
	const PAN_STEP_PX = 64;
	const ZOOM_ANNOUNCE_DELAY_MS = 180;
	const PRELOAD_IDLE_TIMEOUT_MS = 1200;
	const PRELOAD_FALLBACK_DELAY_MS = 180;

	const previews = INVOICE_TEMPLATES.flatMap((template) => {
		const templateMeta = getInvoiceTemplateMeta(template.id);
		return INVOICE_LANGUAGES.map((language) => {
			const languageMeta = getInvoiceLanguageMeta(language.id);
			return {
				key: `${template.id}-${language.id}`,
				template: template.id,
				language: language.id,
				templateName: templateMeta.name,
				languageName: languageMeta.name,
				src: `/showcase/${template.id}-${language.id}.webp`,
				zoomSrc: `/showcase/zoom/${template.id}-${language.id}.webp`,
				alt: `Sample invoice in the ${templateMeta.name} template with ${languageMeta.name} labels and dates.`
			};
		});
	});

	let template = $state<InvoiceTemplateId>('classic');
	let language = $state<InvoiceLanguage>('en');
	let dialog = $state<HTMLDialogElement>();
	let zoomImage = $state<HTMLImageElement>();
	let zoomViewport = $state<HTMLDivElement>();
	let zoomController: ZoomController | undefined;
	let announceTimer: ReturnType<typeof setTimeout> | undefined;
	let hdLoadedKey = $state<string | null>(null);
	let hdRequestKey: string | null = null;
	let hdLoader: HTMLImageElement | undefined;
	let loadedPreviewKeys = $state<string[]>([]);
	let preloadStarted = false;
	let preloadFinished = false;
	let preloadCursor = 0;
	let preloadIdleHandle: number | undefined;
	let preloadIdleType: 'idle' | 'timeout' | undefined;

	let zoomState = $state<ZoomState>({
		scale: 1,
		percent: 100,
		maxScale: 1,
		canZoomIn: false,
		canZoomOut: false,
		canReset: false,
		isZoomed: false
	});
	let announcedZoom = $state('100% zoom');

	const selectedPreview = $derived(
		previews.find((preview) => preview.template === template && preview.language === language) ??
			previews[0]
	);

	const zoomSrc = $derived(
		hdLoadedKey === selectedPreview.key ? selectedPreview.zoomSrc : selectedPreview.src
	);

	function handleZoomChange(next: ZoomState) {
		zoomState = next;
		if (announceTimer !== undefined) {
			clearTimeout(announceTimer);
			announceTimer = undefined;
		}
		const message = `${next.percent}% zoom`;
		if (message === announcedZoom) return;
		announceTimer = setTimeout(() => {
			announceTimer = undefined;
			announcedZoom = message;
		}, ZOOM_ANNOUNCE_DELAY_MS);
	}

	function markPreviewLoaded(key: string) {
		if (loadedPreviewKeys.includes(key)) return;
		loadedPreviewKeys = [...loadedPreviewKeys, key];
	}

	function cancelIdlePreload() {
		if (preloadIdleHandle === undefined) return;
		if (preloadIdleType === 'idle' && typeof window.cancelIdleCallback === 'function') {
			window.cancelIdleCallback(preloadIdleHandle);
		} else {
			clearTimeout(preloadIdleHandle);
		}
		preloadIdleHandle = undefined;
		preloadIdleType = undefined;
	}

	function preloadRemainingNow() {
		if (preloadFinished) return;
		preloadStarted = true;
		preloadFinished = true;
		cancelIdlePreload();
		for (const preview of previews) {
			markPreviewLoaded(preview.key);
		}
	}

	function scheduleIdlePreload() {
		if (preloadFinished) return;

		let next = previews[preloadCursor];
		while (next && (next.key === selectedPreview.key || loadedPreviewKeys.includes(next.key))) {
			preloadCursor += 1;
			next = previews[preloadCursor];
		}

		if (!next) {
			preloadFinished = true;
			preloadIdleHandle = undefined;
			return;
		}

		preloadCursor += 1;
		const key = next.key;
		const run = () => {
			preloadIdleHandle = undefined;
			preloadIdleType = undefined;
			if (preloadFinished) return;
			markPreviewLoaded(key);
			scheduleIdlePreload();
		};

		if (typeof window.requestIdleCallback === 'function') {
			preloadIdleType = 'idle';
			preloadIdleHandle = window.requestIdleCallback(run, {
				timeout: PRELOAD_IDLE_TIMEOUT_MS
			});
		} else {
			preloadIdleType = 'timeout';
			preloadIdleHandle = window.setTimeout(run, PRELOAD_FALLBACK_DELAY_MS);
		}
	}

	function startIdlePreload() {
		if (preloadStarted || preloadFinished) return;
		preloadStarted = true;
		scheduleIdlePreload();
	}

	onMount(() => {
		if (zoomImage && zoomViewport) {
			zoomController = initZoomable(zoomImage, zoomViewport, { onChange: handleZoomChange });
		}
		const handleWindowLoad = () => startIdlePreload();
		if (document.readyState === 'complete') {
			startIdlePreload();
		} else {
			window.addEventListener('load', handleWindowLoad, { once: true });
		}
		return () => {
			window.removeEventListener('load', handleWindowLoad);
			cancelIdlePreload();
			if (announceTimer !== undefined) {
				clearTimeout(announceTimer);
				announceTimer = undefined;
			}
			if (hdLoader) {
				hdLoader.onload = null;
				hdLoader.onerror = null;
				hdLoader = undefined;
			}
			hdRequestKey = null;
			zoomController?.destroy();
			zoomController = undefined;
		};
	});

	function selectTemplate(next: InvoiceTemplateId) {
		if (next === template) return;
		preloadRemainingNow();
		template = next;
	}

	function selectLanguage(next: InvoiceLanguage) {
		if (next === language) return;
		preloadRemainingNow();
		language = next;
	}

	function preloadZoomSource(preview: (typeof previews)[number]) {
		if (hdLoadedKey === preview.key || hdRequestKey === preview.key) return;

		const key = preview.key;
		const loader = new Image();
		hdRequestKey = key;
		hdLoader = loader;

		const finish = () => {
			if (hdLoader === loader) hdLoader = undefined;
			if (hdRequestKey === key) hdRequestKey = null;
		};

		loader.onload = () => {
			finish();
			if (selectedPreview.key === key) hdLoadedKey = key;
		};
		loader.onerror = finish;
		loader.fetchPriority = 'high';
		loader.src = preview.zoomSrc;
	}

	async function openLightbox() {
		if (!dialog || dialog.open) return;
		startIdlePreload();
		dialog.showModal();
		preloadZoomSource(selectedPreview);
		await tick();
		zoomController?.reset();
	}

	function closeLightbox() {
		if (dialog?.open) {
			dialog.close();
		}
	}

	function handleDialogClose() {
		zoomController?.reset();
	}

	function handleZoomImageLoad() {
		if (dialog?.open) {
			zoomController?.refresh();
		} else {
			zoomController?.reset();
		}
	}

	function zoomIn() {
		if (!zoomState.canZoomIn) return;
		zoomController?.zoomIn();
	}

	function zoomOut() {
		if (!zoomState.canZoomOut) return;
		zoomController?.zoomOut();
	}

	function resetZoom() {
		if (!zoomState.canReset) return;
		zoomController?.reset();
	}

	function handleDialogKeydown(event: KeyboardEvent) {
		if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;

		const target = event.target;
		if (
			target instanceof HTMLElement &&
			(target.isContentEditable || /^(?:INPUT|TEXTAREA|SELECT)$/.test(target.tagName))
		) {
			return;
		}

		switch (event.key) {
			case '+':
			case '=':
				event.preventDefault();
				zoomIn();
				break;
			case '-':
			case '_':
				event.preventDefault();
				zoomOut();
				break;
			case '0':
				event.preventDefault();
				resetZoom();
				break;
			case 'ArrowLeft':
				if (!zoomState.isZoomed) return;
				event.preventDefault();
				zoomController?.panBy(PAN_STEP_PX, 0);
				break;
			case 'ArrowRight':
				if (!zoomState.isZoomed) return;
				event.preventDefault();
				zoomController?.panBy(-PAN_STEP_PX, 0);
				break;
			case 'ArrowUp':
				if (!zoomState.isZoomed) return;
				event.preventDefault();
				zoomController?.panBy(0, PAN_STEP_PX);
				break;
			case 'ArrowDown':
				if (!zoomState.isZoomed) return;
				event.preventDefault();
				zoomController?.panBy(0, -PAN_STEP_PX);
				break;
		}
	}
</script>

<figure class="showcase">
	<div class="showcase-frame">
		<div class="controls">
			<fieldset class="control-group">
				<legend>Template</legend>
				<div class="chips">
					{#each INVOICE_TEMPLATES as option (option.id)}
						{@const inputId = `showcase-template-${option.id}`}
						<label class="chip" for={inputId}>
							<input
								id={inputId}
								type="radio"
								name="showcase-template"
								value={option.id}
								checked={template === option.id}
								onpointerdown={preloadRemainingNow}
								onfocus={preloadRemainingNow}
								onchange={() => selectTemplate(option.id)}
							/>
							<span class="chip-dot" aria-hidden="true"></span>
							<span>{option.name}</span>
						</label>
					{/each}
				</div>
			</fieldset>

			<fieldset class="control-group language-group">
				<legend>Document language</legend>
				<div class="chips">
					{#each INVOICE_LANGUAGES as option (option.id)}
						{@const inputId = `showcase-language-${option.id}`}
						<label class="chip" for={inputId}>
							<input
								id={inputId}
								type="radio"
								name="showcase-language"
								value={option.id}
								checked={language === option.id}
								onpointerdown={preloadRemainingNow}
								onfocus={preloadRemainingNow}
								onchange={() => selectLanguage(option.id)}
							/>
							<span class="chip-dot" aria-hidden="true"></span>
							<span>{option.name}</span>
						</label>
					{/each}
				</div>
			</fieldset>
		</div>

		<div class="sheet-stage">
			<button
				type="button"
				class="invoice-open"
				onclick={openLightbox}
				aria-label={`Open enlarged preview of the ${selectedPreview.templateName} template in ${selectedPreview.languageName}`}
			>
				<span class="invoice-stack">
					{#each previews as preview (preview.key)}
						{@const active = preview.template === template && preview.language === language}
						{@const shouldLoad = active || loadedPreviewKeys.includes(preview.key)}
						<img
							class="invoice-image"
							class:active
							src={shouldLoad ? preview.src : undefined}
							alt=""
							aria-hidden="true"
							width={PREVIEW_WIDTH}
							height={PREVIEW_HEIGHT}
							loading="eager"
							fetchpriority={active ? 'high' : 'low'}
							decoding="async"
							draggable="false"
						/>
					{/each}
				</span>
				<span class="open-hint" aria-hidden="true">
					<svg
						viewBox="0 0 24 24"
						width="16"
						height="16"
						fill="none"
						stroke="currentColor"
						stroke-width="2"
						stroke-linecap="round"
						stroke-linejoin="round"
					>
						<path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />
					</svg>
				</span>
			</button>
		</div>
	</div>

	<figcaption>
		<span class="live-dot" aria-hidden="true"></span>
		<strong>Sample preview</strong> — rendered from the actual invoice HTML. Labels and dates follow the
		selected language. Click the preview to enlarge and zoom.
	</figcaption>
</figure>

<dialog
	class="lightbox"
	bind:this={dialog}
	aria-labelledby="lightbox-title"
	aria-describedby="lightbox-hint"
	onclose={handleDialogClose}
	onkeydown={handleDialogKeydown}
>
	<div class="lightbox-shell">
		<header class="lightbox-toolbar">
			<h1 id="lightbox-title" class="lightbox-title">
				<span class="lightbox-kicker">Invoice preview</span>
				<span class="lightbox-meta">
					{selectedPreview.templateName} · {selectedPreview.languageName}
				</span>
			</h1>

			<div class="lightbox-actions" role="group" aria-label="Zoom controls">
				<button
					type="button"
					class="lightbox-button"
					onclick={zoomOut}
					aria-label="Zoom out"
					title="Zoom out (−)"
					aria-keyshortcuts="-"
					aria-disabled={!zoomState.canZoomOut}
				>
					&minus;
				</button>
				<output class="zoom-status" aria-label="Zoom level">{zoomState.percent}%</output>
				<button
					type="button"
					class="lightbox-button"
					onclick={zoomIn}
					aria-label="Zoom in"
					title="Zoom in (+)"
					aria-keyshortcuts="+ ="
					aria-disabled={!zoomState.canZoomIn}
				>
					+
				</button>
				<button
					type="button"
					class="lightbox-button"
					onclick={resetZoom}
					aria-label="Reset zoom"
					title="Reset zoom (0)"
					aria-keyshortcuts="0"
					aria-disabled={!zoomState.canReset}
				>
					Reset
				</button>
			</div>

			<button
				type="button"
				class="lightbox-button close-button"
				onclick={closeLightbox}
				aria-label="Close enlarged preview"
				title="Close"
			>
				<svg
					aria-hidden="true"
					viewBox="0 0 24 24"
					width="16"
					height="16"
					fill="none"
					stroke="currentColor"
					stroke-width="2.2"
					stroke-linecap="round"
					stroke-linejoin="round"
				>
					<path d="m6 6 12 12M18 6 6 18" />
				</svg>
				<span class="close-label">Close</span>
			</button>
		</header>

		<p id="lightbox-hint" class="visually-hidden">
			Use the zoom buttons, plus or minus keys, mouse wheel, pinch, or double-click or double-tap to
			zoom. Press 0 to reset. Drag or use the arrow keys to pan when zoomed in.
		</p>
		<span class="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
			{announcedZoom}
		</span>

		<div class="zoom-viewport" class:zoomed={zoomState.isZoomed} bind:this={zoomViewport}>
			<img
				class="zoom-image"
				bind:this={zoomImage}
				src={zoomSrc}
				alt={selectedPreview.alt}
				width={PREVIEW_WIDTH}
				height={PREVIEW_HEIGHT}
				draggable="false"
				onload={handleZoomImageLoad}
			/>
		</div>
	</div>
</dialog>

<style>
	.showcase {
		min-inline-size: 0;
		margin: 0;
	}

	.showcase-frame {
		container: showcase / inline-size;
		padding: 14px;
		border: 1px solid var(--app-border);
		border-radius: 28px;
		background: color-mix(in oklab, var(--app-surface) 82%, transparent);
		box-shadow:
			var(--app-shadow-lg),
			inset 0 1px 0 rgb(255 255 255 / 18%);
		backdrop-filter: blur(18px);
	}

	.controls {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		align-items: start;
		gap: 12px 18px;
		padding: 4px 6px 14px;
	}

	.control-group {
		min-inline-size: 0;
		margin: 0;
		padding: 0;
		border: 0;
	}

	.control-group legend {
		margin-block-end: 7px;
		padding: 0;
		color: var(--app-muted);
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	.chips {
		display: flex;
		flex-wrap: wrap;
		flex-wrap: balance;
		gap: 6px;
	}

	.chip {
		position: relative;
		display: inline-flex;
		align-items: center;
		gap: 6px;
		min-block-size: 36px;
		padding: 6px 10px;
		border: 1px solid var(--app-border);
		border-radius: 999px;
		background: var(--app-surface-soft);
		color: var(--app-muted-strong);
		font-size: 12px;
		font-weight: 600;
		line-height: 1;
		white-space: nowrap;
		cursor: pointer;
		user-select: none;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease,
			color 0.15s ease,
			box-shadow 0.15s ease;
	}

	.chip:hover {
		border-color: var(--app-border-hover);
		color: var(--app-text);
	}

	.chip:has(input:checked) {
		border-color: var(--app-primary);
		background: var(--app-primary);
		box-shadow: var(--app-shadow-sm);
		color: var(--app-primary-text);
	}

	.chip:has(input:focus-visible) {
		outline: 3px solid var(--app-focus);
		outline-offset: 2px;
	}

	.chip input {
		position: absolute;
		inline-size: 1px;
		block-size: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		border: 0;
		white-space: nowrap;
	}

	.chip-dot {
		flex: none;
		inline-size: 6px;
		block-size: 6px;
		border-radius: 50%;
		background: currentColor;
		opacity: 0.35;
		transition:
			opacity 0.15s ease,
			background-color 0.15s ease;
	}

	.chip:has(input:checked) .chip-dot {
		background: light-dark(var(--gold), var(--navy));
		box-shadow: 0 0 0 2px rgb(200 162 74 / 25%);
		opacity: 1;
	}

	.sheet-stage {
		color-scheme: only light;
		overflow: clip;
		padding: clamp(14px, 2.8cqi, 26px);
		border-radius: 20px;
		background:
			radial-gradient(42rem 24rem at 100% 0%, rgb(200 162 74 / 28%), transparent 60%),
			linear-gradient(145deg, #172747 0%, var(--navy) 58%, #0d172b 100%);
	}

	.invoice-open {
		position: relative;
		display: block;
		inline-size: 100%;
		padding: 0;
		border: 0;
		border-radius: 8px;
		background: none;
		color: inherit;
		font: inherit;
		text-align: inherit;
		cursor: zoom-in;
	}

	.invoice-open:focus-visible {
		outline: 3px solid var(--app-focus);
		outline-offset: 4px;
	}

	.invoice-stack {
		position: relative;
		display: block;
		inline-size: 100%;
		aspect-ratio: 860 / 1113;
	}

	.invoice-image {
		position: absolute;
		inset: 0;
		display: block;
		inline-size: 100%;
		block-size: 100%;
		border-radius: 8px;
		object-fit: contain;
		opacity: 0;
		filter: drop-shadow(0 24px 28px rgb(4 10 22 / 34%));
		pointer-events: none;
		transition: opacity 0.18s ease;
	}

	.invoice-image.active {
		opacity: 1;
	}

	.open-hint {
		position: absolute;
		inset-block-end: 12px;
		inset-inline-end: 12px;
		display: grid;
		place-items: center;
		inline-size: 34px;
		block-size: 34px;
		border: 1px solid rgb(255 255 255 / 24%);
		border-radius: 10px;
		background: rgb(11 18 32 / 64%);
		color: #ffffff;
		opacity: 0.82;
		backdrop-filter: blur(8px);
		pointer-events: none;
		transition:
			opacity 0.15s ease,
			background-color 0.15s ease;
	}

	.invoice-open:hover .open-hint,
	.invoice-open:focus-visible .open-hint {
		background: rgb(11 18 32 / 80%);
		opacity: 1;
	}

	figcaption {
		display: flex;
		flex-wrap: wrap;
		align-items: baseline;
		gap: 4px 7px;
		margin-block-start: 14px;
		padding-inline: 6px;
		color: var(--app-muted-strong);
		font-size: 12px;
		line-height: 1.55;
		text-wrap: pretty;
	}

	figcaption strong {
		color: var(--app-text);
		font-weight: 700;
	}

	.live-dot {
		flex: none;
		inline-size: 7px;
		block-size: 7px;
		margin-block-start: 2px;
		border-radius: 50%;
		background: var(--app-gold);
		box-shadow: 0 0 0 3px rgb(200 162 74 / 22%);
	}

	.visually-hidden {
		position: absolute;
		width: 1px;
		height: 1px;
		margin: -1px;
		padding: 0;
		overflow: hidden;
		clip-path: inset(50%);
		border: 0;
		white-space: nowrap;
	}

	.lightbox {
		position: fixed;
		inset: 0;
		inline-size: 100dvw;
		block-size: 100dvh;
		max-inline-size: none;
		max-block-size: none;
		margin: 0;
		padding: 0;
		overflow: hidden;
		overscroll-behavior: contain;
		border: 0;
		background: transparent;
		color: var(--app-text);
	}

	.lightbox[open] {
		display: block;
	}

	.lightbox:modal {
		overscroll-behavior: contain;
	}

	.lightbox::backdrop {
		overflow: hidden;
		overscroll-behavior: contain;
		background: rgb(5 10 22 / 84%);
		backdrop-filter: blur(6px);
	}

	.lightbox-shell {
		display: flex;
		flex-direction: column;
		inline-size: 100%;
		block-size: 100%;
		min-block-size: 0;
	}

	.lightbox-toolbar {
		position: relative;
		z-index: 2;
		flex: none;
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto auto;
		align-items: center;
		gap: 10px 14px;
		padding: max(12px, env(safe-area-inset-top)) max(16px, env(safe-area-inset-right)) 12px
			max(16px, env(safe-area-inset-left));
		border-block-end: 1px solid var(--app-border);
		background: color-mix(in oklab, var(--app-surface) 92%, transparent);
		color: var(--app-text);
		backdrop-filter: blur(18px);
	}

	.lightbox-title {
		display: grid;
		gap: 2px;
		min-inline-size: 0;
		margin: 0;
	}

	.lightbox-kicker {
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: clamp(1rem, 2.5vw, 1.2rem);
		font-weight: 700;
		letter-spacing: -0.015em;
		line-height: 1.15;
	}

	.lightbox-meta {
		color: var(--app-muted-strong);
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.lightbox-actions {
		display: flex;
		align-items: center;
		gap: 6px;
	}

	.zoom-status {
		min-inline-size: 4.75ch;
		color: var(--app-muted-strong);
		font: inherit;
		font-size: 12px;
		font-weight: 700;
		font-variant-numeric: tabular-nums;
		line-height: 1;
		text-align: center;
		user-select: none;
	}

	.lightbox-button {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		gap: 6px;
		min-block-size: 40px;
		min-inline-size: 40px;
		padding: 0 12px;
		border: 1px solid var(--app-border-strong);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-text);
		font: inherit;
		font-size: 13px;
		font-weight: 700;
		line-height: 1;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.lightbox-button:hover {
		border-color: var(--app-border-hover);
		background: var(--app-secondary-hover);
	}

	.lightbox-button[aria-disabled='true'] {
		border-color: var(--app-border);
		background: transparent;
		color: var(--app-muted);
		cursor: not-allowed;
		opacity: 0.5;
	}

	.lightbox-button[aria-disabled='true']:hover {
		border-color: var(--app-border);
		background: transparent;
	}

	.lightbox-button:focus-visible {
		outline: 3px solid var(--app-focus);
		outline-offset: 2px;
	}

	.close-button svg {
		flex: none;
	}

	.zoom-viewport {
		position: relative;
		display: flex;
		flex: 1 1 auto;
		align-items: center;
		justify-content: center;
		inline-size: 100%;
		min-block-size: 0;
		overflow: clip;
		overscroll-behavior: contain;
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		padding: clamp(14px, 3vw, 30px);
		cursor: zoom-in;
	}

	.zoom-viewport.zoomed {
		cursor: grab;
	}

	.zoom-image {
		flex: none;
		display: block;
		inline-size: auto;
		block-size: auto;
		max-inline-size: 100%;
		max-block-size: 100%;
		border-radius: 10px;
		box-shadow: 0 24px 60px rgb(0 0 0 / 48%);
		touch-action: none;
		user-select: none;
		-webkit-user-select: none;
		will-change: transform;
	}

	@container showcase (inline-size < 570px) {
		.controls {
			grid-template-columns: minmax(0, 1fr);
		}
	}

	@media (pointer: coarse) {
		.chip {
			min-block-size: 44px;
			padding-inline: 13px;
		}

		.lightbox-button {
			min-block-size: 44px;
			min-inline-size: 44px;
		}
	}

	@media (max-width: 640px) {
		.lightbox-toolbar {
			grid-template-columns: minmax(0, 1fr) auto;
			grid-template-areas:
				'title close'
				'actions actions';
			gap: 8px 10px;
			padding: max(10px, env(safe-area-inset-top)) max(14px, env(safe-area-inset-right)) 10px
				max(14px, env(safe-area-inset-left));
		}

		.lightbox-title {
			grid-area: title;
		}

		.close-button {
			grid-area: close;
		}

		.lightbox-actions {
			grid-area: actions;
			justify-content: center;
		}

		.close-label {
			display: none;
		}

		.zoom-viewport {
			padding: 12px;
		}
	}

	@media (prefers-reduced-motion: reduce) {
		.invoice-image,
		.open-hint,
		.chip,
		.lightbox-button {
			transition: none;
		}
	}

	@media (forced-colors: active) {
		.chip:has(input:checked) {
			outline: 2px solid Highlight;
			outline-offset: -2px;
		}

		.lightbox-button[aria-disabled='true'] {
			border-color: GrayText;
			color: GrayText;
		}
	}
</style>
