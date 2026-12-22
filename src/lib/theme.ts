const THEME_STORAGE_KEY = 'invoice-manager-theme';
let activeMedia: MediaQueryList | null = null;

export type ThemeChoice = 'light' | 'dark';

function isThemeChoice(value: string | null): value is ThemeChoice {
	return value === 'light' || value === 'dark';
}

function getColorSchemeMeta(): HTMLMetaElement | null {
	return document.querySelector<HTMLMetaElement>('meta[name="color-scheme"]');
}

function getThemeColorMeta(): HTMLMetaElement | null {
	return document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
}

export function getStoredTheme(): ThemeChoice | null {
	try {
		const stored = localStorage.getItem(THEME_STORAGE_KEY);
		return isThemeChoice(stored) ? stored : null;
	} catch {
		return null;
	}
}

function getSystemTheme(): ThemeChoice {
	return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

function getResolvedTheme(): ThemeChoice {
	const content = getColorSchemeMeta()?.content;
	if (content === 'light' || content === 'dark') return content;
	return getSystemTheme();
}

function syncThemeColor(): void {
	const meta = getThemeColorMeta();
	if (!meta) return;
	meta.content = getResolvedTheme() === 'dark' ? '#0b1220' : '#14213d';
}

export function applyThemePreference(theme: ThemeChoice | null): void {
	const meta = getColorSchemeMeta();
	if (meta) {
		meta.content = theme ?? 'light dark';
	}
	syncThemeColor();
}

export function toggleTheme(): void {
	const current = getResolvedTheme();
	const target: ThemeChoice = current === 'dark' ? 'light' : 'dark';
	const system = getSystemTheme();
	let nextPreference: ThemeChoice | null = target;

	try {
		if (target === system) {
			localStorage.removeItem(THEME_STORAGE_KEY);
			nextPreference = null;
		} else {
			localStorage.setItem(THEME_STORAGE_KEY, target);
		}
	} catch {
		nextPreference = target === system ? null : target;
	}

	applyThemePreference(nextPreference);
}

export function initTheme(): () => void {
	applyThemePreference(getStoredTheme());

	const media = window.matchMedia('(prefers-color-scheme: dark)');
	activeMedia = media;
	const onSystemChange = () => {
		syncThemeColor();
	};
	const onStorage = (event: StorageEvent) => {
		if (event.key !== THEME_STORAGE_KEY && event.key !== null) return;
		applyThemePreference(getStoredTheme());
	};

	media.addEventListener('change', onSystemChange);
	window.addEventListener('storage', onStorage);

	return () => {
		media.removeEventListener('change', onSystemChange);
		window.removeEventListener('storage', onStorage);
		if (activeMedia === media) activeMedia = null;
	};
}
