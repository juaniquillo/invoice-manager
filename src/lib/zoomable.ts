const MIN_SCALE = 1;
const MAX_ZOOM_SCALE = 4;
const CENTER_ZOOM_STEP = 1.5;
const WHEEL_ZOOM_SPEED = 0.002;
const DOUBLE_TAP_DELAY_MS = 340;
const DOUBLE_TAP_DISTANCE_PX = 32;
const TAP_DURATION_MS = 300;
const TAP_MOVE_TOLERANCE_PX = 12;
const TOUCH_DOUBLE_TAP_GUARD_MS = 500;
const SCALE_EPSILON = 0.001;

export interface ZoomState {
	scale: number;
	percent: number;
	maxScale: number;
	canZoomIn: boolean;
	canZoomOut: boolean;
	canReset: boolean;
	isZoomed: boolean;
}

export interface ZoomController {
	reset(): void;
	zoomIn(): void;
	zoomOut(): void;
	toggleFullSize(): void;
	panBy(deltaX: number, deltaY: number): void;
	refresh(): void;
	destroy(): void;
}

export interface ZoomOptions {
	onChange?: (state: ZoomState) => void;
}

interface ViewportGeometry {
	left: number;
	top: number;
	width: number;
	height: number;
}

interface ActivePointer {
	x: number;
	y: number;
	startX: number;
	startY: number;
	startTime: number;
	pointerType: string;
}

/**
 * Pointer-anchored pan/zoom for a single image inside a viewport element.
 * Adapted from the Resume Manager landing zoom controller.
 */
export function initZoomable(
	image: HTMLImageElement,
	viewport: HTMLElement,
	options: ZoomOptions = {}
): ZoomController {
	let scale = MIN_SCALE;
	let translateX = 0;
	let translateY = 0;
	const pointers = new Map<number, ActivePointer>();
	let pinchStart: { distance: number; scale: number } | null = null;
	let lastMidpoint: { x: number; y: number } | null = null;
	let lastTap: { x: number; y: number; time: number } | null = null;
	let lastTouchDoubleTapAt = 0;
	let dragging = false;
	let destroyed = false;
	const abortController = new AbortController();
	const signal = abortController.signal;

	image.style.transformOrigin = '50% 50%';

	const geometry = (): ViewportGeometry => {
		const box = viewport.getBoundingClientRect();
		const style = window.getComputedStyle(viewport);
		const padLeft = parseFloat(style.paddingLeft || '0');
		const padTop = parseFloat(style.paddingTop || '0');
		const padRight = parseFloat(style.paddingRight || '0');
		const padBottom = parseFloat(style.paddingBottom || '0');

		return {
			left: box.left + padLeft,
			top: box.top + padTop,
			width: Math.max(0, box.width - padLeft - padRight),
			height: Math.max(0, box.height - padTop - padBottom)
		};
	};

	const maxScale = (): number => {
		if (!image.naturalWidth || !image.clientWidth) {
			return MIN_SCALE;
		}

		const deviceScale = Math.max(1, window.devicePixelRatio || 1);
		return Math.max(
			MIN_SCALE,
			Math.min(MAX_ZOOM_SCALE, image.naturalWidth / (image.clientWidth * deviceScale))
		);
	};

	const notify = (): void => {
		if (destroyed) return;

		const limit = maxScale();
		const isZoomed = scale > MIN_SCALE + SCALE_EPSILON;
		options.onChange?.({
			scale,
			percent: Math.round(scale * 100),
			maxScale: limit,
			canZoomIn: scale < limit - SCALE_EPSILON,
			canZoomOut: isZoomed,
			canReset: isZoomed,
			isZoomed
		});
	};

	const apply = (): void => {
		if (destroyed) return;

		const view = geometry();
		const overflowX = Math.max(0, (image.clientWidth * scale - view.width) / 2);
		const overflowY = Math.max(0, (image.clientHeight * scale - view.height) / 2);

		translateX = Math.min(overflowX, Math.max(-overflowX, translateX));
		translateY = Math.min(overflowY, Math.max(-overflowY, translateY));

		if (scale <= MIN_SCALE) {
			translateX = 0;
			translateY = 0;
		}

		image.style.transform = `translate(${translateX}px, ${translateY}px) scale(${scale})`;
		image.style.cursor = scale > MIN_SCALE ? 'grab' : '';
		notify();
	};

	const zoomAt = (clientX: number, clientY: number, factor: number): void => {
		const box = image.getBoundingClientRect();

		if (box.width === 0) {
			return;
		}

		const next = Math.min(maxScale(), Math.max(MIN_SCALE, scale * factor));

		if (next === scale) {
			return;
		}

		const centerX = box.left + box.width / 2;
		const centerY = box.top + box.height / 2;
		const ratio = next / scale;
		translateX += (clientX - centerX) * (1 - ratio);
		translateY += (clientY - centerY) * (1 - ratio);
		scale = next;
		apply();
	};

	const zoomCentered = (factor: number): void => {
		const view = geometry();
		zoomAt(view.left + view.width / 2, view.top + view.height / 2, factor);
	};

	const reset = (): void => {
		scale = MIN_SCALE;
		translateX = 0;
		translateY = 0;
		pointers.clear();
		pinchStart = null;
		lastMidpoint = null;
		lastTap = null;
		dragging = false;
		apply();
	};

	const toggleZoomAt = (clientX: number, clientY: number): void => {
		if (scale > MIN_SCALE) {
			reset();
		} else {
			zoomAt(clientX, clientY, maxScale());
		}
	};

	viewport.addEventListener(
		'wheel',
		(event) => {
			event.preventDefault();
			zoomAt(event.clientX, event.clientY, Math.exp(-event.deltaY * WHEEL_ZOOM_SPEED));
		},
		{ passive: false, signal }
	);

	const midpoint = (): { x: number; y: number } | null => {
		if (pointers.size !== 2) {
			return null;
		}

		const [first, second] = [...pointers.values()];
		return { x: (first.x + second.x) / 2, y: (first.y + second.y) / 2 };
	};

	viewport.addEventListener(
		'pointerdown',
		(event) => {
			if (event.pointerType === 'mouse' && event.button !== 0) {
				return;
			}

			pointers.set(event.pointerId, {
				x: event.clientX,
				y: event.clientY,
				startX: event.clientX,
				startY: event.clientY,
				startTime: performance.now(),
				pointerType: event.pointerType
			});

			try {
				viewport.setPointerCapture(event.pointerId);
			} catch {
				// Pointer capture is best-effort.
			}

			if (pointers.size === 2) {
				const [first, second] = [...pointers.values()];
				pinchStart = {
					distance: Math.hypot(first.x - second.x, first.y - second.y),
					scale
				};
				lastMidpoint = midpoint();
				lastTap = null;
				dragging = false;
				image.style.cursor = '';
			} else if (pointers.size === 1 && scale > MIN_SCALE) {
				dragging = true;
				image.style.cursor = 'grabbing';
			}
		},
		{ signal }
	);

	viewport.addEventListener(
		'pointermove',
		(event) => {
			const previous = pointers.get(event.pointerId);

			if (!previous) {
				return;
			}

			pointers.set(event.pointerId, {
				...previous,
				x: event.clientX,
				y: event.clientY
			});

			if (pointers.size === 2 && pinchStart && pinchStart.distance > 0) {
				const [first, second] = [...pointers.values()];
				const distance = Math.hypot(first.x - second.x, first.y - second.y);
				const next = Math.min(
					maxScale(),
					Math.max(MIN_SCALE, (pinchStart.scale * distance) / pinchStart.distance)
				);
				const middle = midpoint();

				if (!middle) {
					return;
				}

				const anchor = lastMidpoint ?? middle;
				const box = image.getBoundingClientRect();
				const centerX = box.left + box.width / 2;
				const centerY = box.top + box.height / 2;
				const ratio = next / scale;
				translateX += (anchor.x - centerX) * (1 - ratio);
				translateY += (anchor.y - centerY) * (1 - ratio);
				scale = next;
				translateX += middle.x - anchor.x;
				translateY += middle.y - anchor.y;
				lastMidpoint = middle;
				apply();
			} else if (dragging) {
				translateX += event.clientX - previous.x;
				translateY += event.clientY - previous.y;
				apply();
			}
		},
		{ signal }
	);

	const release = (event: PointerEvent, cancelled: boolean): void => {
		const pointer = pointers.get(event.pointerId);
		pointers.delete(event.pointerId);
		pinchStart = null;
		lastMidpoint = null;
		dragging = false;

		try {
			if (viewport.hasPointerCapture(event.pointerId)) {
				viewport.releasePointerCapture(event.pointerId);
			}
		} catch {
			// Pointer capture may already be released.
		}

		if (!cancelled && pointer && pointer.pointerType !== 'mouse' && pointers.size === 0) {
			const now = performance.now();
			const moved = Math.hypot(event.clientX - pointer.startX, event.clientY - pointer.startY);
			const duration = now - pointer.startTime;

			if (duration <= TAP_DURATION_MS && moved <= TAP_MOVE_TOLERANCE_PX) {
				if (
					lastTap &&
					now - lastTap.time <= DOUBLE_TAP_DELAY_MS &&
					Math.hypot(event.clientX - lastTap.x, event.clientY - lastTap.y) <= DOUBLE_TAP_DISTANCE_PX
				) {
					lastTap = null;
					lastTouchDoubleTapAt = now;
					toggleZoomAt(event.clientX, event.clientY);
				} else {
					lastTap = { x: event.clientX, y: event.clientY, time: now };
				}
			} else {
				lastTap = null;
			}
		}

		if (scale > MIN_SCALE) {
			image.style.cursor = 'grab';
		}
	};

	viewport.addEventListener('pointerup', (event) => release(event, false), { signal });
	viewport.addEventListener('pointercancel', (event) => release(event, true), { signal });

	viewport.addEventListener(
		'dblclick',
		(event) => {
			if (performance.now() - lastTouchDoubleTapAt < TOUCH_DOUBLE_TAP_GUARD_MS) {
				return;
			}
			event.preventDefault();
			toggleZoomAt(event.clientX, event.clientY);
		},
		{ signal }
	);

	const resizeObserver =
		typeof ResizeObserver === 'undefined'
			? null
			: new ResizeObserver(() => {
					apply();
				});
	resizeObserver?.observe(viewport);

	const destroy = (): void => {
		if (destroyed) return;
		destroyed = true;
		reset();
		abortController.abort();
		resizeObserver?.disconnect();
		image.style.transform = '';
		image.style.transformOrigin = '';
		image.style.cursor = '';
	};

	apply();

	return {
		reset,
		zoomIn: () => zoomCentered(CENTER_ZOOM_STEP),
		zoomOut: () => zoomCentered(1 / CENTER_ZOOM_STEP),
		toggleFullSize: () => {
			if (scale > MIN_SCALE) {
				reset();
			} else {
				zoomCentered(maxScale());
			}
		},
		panBy: (deltaX: number, deltaY: number) => {
			if (scale <= MIN_SCALE + SCALE_EPSILON) return;
			translateX += deltaX;
			translateY += deltaY;
			apply();
		},
		refresh: () => {
			const limit = maxScale();
			scale = Math.max(MIN_SCALE, Math.min(scale, limit));
			apply();
		},
		destroy
	};
}
