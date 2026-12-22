<script lang="ts">
	import { resolve } from '$app/paths';
	import { page } from '$app/state';
	import type { Snippet } from 'svelte';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import type { LayoutData } from './$types';

	let { data, children }: { data: LayoutData; children: Snippet } = $props();

	const overviewHref = resolve('/admin');
	const invoicesHref = resolve('/admin/invoices');
	const clientsHref = resolve('/admin/clients');
	const settingsHref = resolve('/admin/settings');
	const logoutHref = `${overviewHref}?/logout`;

	// resolve() returns page-relative URLs during SSR, so use route IDs for active state.
	const routeId = $derived(page.route.id);
	const onOverview = $derived(routeId === '/admin');
	const onInvoices = $derived(
		routeId === '/admin/invoices' || Boolean(routeId?.startsWith('/admin/invoices/'))
	);
	const onClients = $derived(
		routeId === '/admin/clients' || Boolean(routeId?.startsWith('/admin/clients/'))
	);
	const onSettings = $derived(routeId === '/admin/settings');
</script>

<svelte:head>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="admin-shell">
	<aside class="sidebar">
		<a class="brand" href={overviewHref}>
			<span class="brand-mark" aria-hidden="true">F</span>
			<span class="brand-text">
				<span class="brand-name">Invoice Manager</span>
				<span class="brand-tagline">Admin workspace</span>
			</span>
		</a>

		<nav class="admin-nav" aria-label="Admin">
			<ul role="list">
				<li>
					<a class="nav-link" href={overviewHref} aria-current={onOverview ? 'page' : undefined}>
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							width="18"
							height="18"
							fill="none"
							stroke="currentColor"
							stroke-width="1.8"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<rect x="3" y="3" width="7" height="7" rx="1.5" />
							<rect x="14" y="3" width="7" height="7" rx="1.5" />
							<rect x="3" y="14" width="7" height="7" rx="1.5" />
							<rect x="14" y="14" width="7" height="7" rx="1.5" />
						</svg>
						<span>Overview</span>
					</a>
				</li>
				<li>
					<a class="nav-link" href={invoicesHref} aria-current={onInvoices ? 'page' : undefined}>
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							width="18"
							height="18"
							fill="none"
							stroke="currentColor"
							stroke-width="1.8"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<path d="M7 3h7l4 4v14H7a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z" />
							<path d="M14 3v4h4" />
							<path d="M9 12h6M9 16h5" />
						</svg>
						<span>Invoices</span>
					</a>
				</li>
				<li>
					<a class="nav-link" href={clientsHref} aria-current={onClients ? 'page' : undefined}>
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							width="18"
							height="18"
							fill="none"
							stroke="currentColor"
							stroke-width="1.8"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<path d="M16 19v-1.5a3.5 3.5 0 0 0-3.5-3.5h-5A3.5 3.5 0 0 0 4 17.5V19" />
							<circle cx="10" cy="8" r="3.2" />
							<path d="M20 19v-1.2a3 3 0 0 0-2.2-2.9" />
							<path d="M15.5 5.3a3.2 3.2 0 0 1 0 6.2" />
						</svg>
						<span>Clients</span>
					</a>
				</li>
				<li>
					<a class="nav-link" href={settingsHref} aria-current={onSettings ? 'page' : undefined}>
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							width="18"
							height="18"
							fill="none"
							stroke="currentColor"
							stroke-width="1.8"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h7M15 18h5" />
							<circle cx="15" cy="6" r="2" />
							<circle cx="9" cy="12" r="2" />
							<circle cx="13" cy="18" r="2" />
						</svg>
						<span>Settings</span>
					</a>
				</li>
			</ul>
		</nav>

		<div class="sidebar-bottom">
			<div class="admin-identity">
				<p class="identity-label">Signed in as</p>
				<p class="identity-email">{data.adminEmail}</p>
			</div>

			<div class="sidebar-actions">
				<ThemeToggle />
				<form method="POST" action={logoutHref}>
					<button type="submit" class="signout">
						<svg
							aria-hidden="true"
							viewBox="0 0 24 24"
							width="17"
							height="17"
							fill="none"
							stroke="currentColor"
							stroke-width="1.8"
							stroke-linecap="round"
							stroke-linejoin="round"
						>
							<path d="M10 4H6a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2h4" />
							<path d="m15 8 4 4-4 4" />
							<path d="M19 12H9" />
						</svg>
						<span>Sign out</span>
					</button>
				</form>
			</div>
		</div>
	</aside>

	<main class="admin-main">
		<div class="admin-content">
			{@render children()}
		</div>
	</main>
</div>

<style>
	:global(html:has(.admin-shell)) {
		scrollbar-gutter: stable;
	}

	.admin-shell {
		display: grid;
		grid-template-columns: 264px minmax(0, 1fr);
		min-height: 100dvh;
		background: linear-gradient(90deg, #0f1a31 0 264px, transparent 264px);
	}

	.sidebar {
		position: sticky;
		top: 0;
		display: flex;
		flex-direction: column;
		height: 100dvh;
		padding: 28px 20px 22px;
		overflow-y: auto;
		border-right: 1px solid rgb(255 255 255 / 6%);
		color: var(--white);
		background:
			radial-gradient(26rem 22rem at 100% 100%, rgb(200 162 74 / 22%), transparent 62%),
			linear-gradient(165deg, #162547 0%, var(--navy) 58%, #0f1a31 100%);
	}

	.sidebar :where(a, button):focus-visible {
		outline-color: #f0d58a;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 12px;
		padding: 4px 8px 0;
		border-radius: 10px;
		color: inherit;
		text-decoration: none;
	}

	.brand-mark {
		display: grid;
		flex: none;
		place-items: center;
		width: 40px;
		height: 40px;
		border: 1px solid rgb(255 255 255 / 16%);
		border-radius: 11px;
		background: rgb(255 255 255 / 8%);
		box-shadow: inset 0 -3px 0 rgb(200 162 74 / 75%);
		color: var(--white);
		font-family: var(--font-serif);
		font-size: 19px;
		font-weight: 700;
	}

	.brand-text {
		display: grid;
		gap: 2px;
		min-width: 0;
	}

	.brand-name {
		color: var(--white);
		font-size: 14.5px;
		font-weight: 700;
		letter-spacing: -0.01em;
		line-height: 1.3;
	}

	.brand-tagline {
		color: #cbd5e1;
		font-size: 11.5px;
		line-height: 1.3;
	}

	.admin-nav {
		margin-top: 34px;
	}

	.admin-nav ul {
		display: grid;
		gap: 6px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.nav-link {
		display: flex;
		align-items: center;
		gap: 11px;
		min-height: 44px;
		padding: 10px 12px;
		border-radius: 10px;
		color: #d5deed;
		font-size: 13.5px;
		font-weight: 600;
		text-decoration: none;
		transition:
			background-color 0.15s ease,
			color 0.15s ease;
	}

	.nav-link svg {
		flex: none;
		color: #aebcd4;
		transition: color 0.15s ease;
	}

	.nav-link:hover {
		background: rgb(255 255 255 / 8%);
		color: var(--white);
	}

	.nav-link:hover svg {
		color: var(--white);
	}

	.nav-link[aria-current='page'] {
		background: rgb(255 255 255 / 11%);
		box-shadow: inset 3px 0 0 var(--gold);
		color: var(--white);
	}

	.nav-link[aria-current='page'] svg {
		color: #e5c579;
	}

	.sidebar-bottom {
		display: grid;
		gap: 14px;
		margin-top: auto;
		padding: 18px 8px 0;
		border-top: 1px solid rgb(255 255 255 / 12%);
	}

	.identity-label {
		margin: 0 0 3px;
		color: #aebcd4;
		font-size: 10.5px;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.identity-email {
		margin: 0;
		color: #eef2f8;
		font-size: 12.5px;
		line-height: 1.4;
		overflow-wrap: anywhere;
	}

	.sidebar-actions {
		display: flex;
		align-items: center;
		gap: 8px;
		min-inline-size: 0;
	}

	.sidebar-bottom form {
		display: flex;
		flex: 1;
		min-inline-size: 0;
		margin: 0;
	}

	.signout {
		display: flex;
		align-items: center;
		justify-content: center;
		gap: 9px;
		width: 100%;
		min-height: 42px;
		padding: 9px 14px;
		border: 1px solid rgb(255 255 255 / 22%);
		border-radius: 10px;
		background: rgb(255 255 255 / 5%);
		color: var(--white);
		font: inherit;
		font-size: 12.5px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.signout svg {
		flex: none;
	}

	.signout:hover {
		border-color: rgb(255 255 255 / 36%);
		background: rgb(255 255 255 / 12%);
	}

	.admin-main {
		min-width: 0;
		padding: clamp(26px, 4vw, 48px) clamp(20px, 4vw, 52px) 48px;
	}

	.admin-content {
		width: 100%;
		max-width: 1000px;
		margin: 0 auto;
	}

	@media (max-width: 900px) {
		.admin-shell {
			grid-template-columns: 1fr;
			grid-template-rows: auto 1fr;
			background: none;
		}

		.sidebar {
			position: static;
			display: grid;
			grid-template-columns: minmax(0, 1fr) auto;
			align-content: start;
			align-items: center;
			gap: 12px 16px;
			height: auto;
			padding: 16px 20px 14px;
			overflow: visible;
			border-right: 0;
			border-bottom: 1px solid rgb(255 255 255 / 8%);
		}

		.brand {
			grid-column: 1;
			grid-row: 1;
			padding: 0;
		}

		.admin-nav {
			grid-column: 1 / -1;
			grid-row: 2;
			width: 100%;
			margin-top: 0;
		}

		.admin-nav ul {
			display: grid;
			grid-template-columns: repeat(4, minmax(0, 1fr));
			gap: 8px;
		}

		.nav-link {
			justify-content: center;
			min-height: 40px;
			padding: 8px 10px;
		}

		.nav-link[aria-current='page'] {
			box-shadow: inset 0 -2px 0 var(--gold);
		}

		.sidebar-bottom {
			display: flex;
			grid-column: 2;
			grid-row: 1;
			align-items: center;
			justify-self: end;
			gap: 12px;
			margin-top: 0;
			padding: 0;
			border-top: 0;
		}

		.admin-identity {
			display: none;
		}

		.signout {
			width: auto;
			min-height: 40px;
			padding: 8px 12px;
		}

		.admin-main {
			padding: 24px 18px 36px;
		}
	}

	@media (max-width: 600px) {
		.admin-nav ul {
			grid-template-columns: repeat(2, minmax(0, 1fr));
		}
	}

	@media (max-width: 420px) {
		.sidebar {
			gap: 10px;
			padding: 14px 12px 12px;
		}

		.brand {
			gap: 9px;
		}

		.brand-mark {
			width: 36px;
			height: 36px;
			font-size: 17px;
		}

		.brand-name {
			font-size: 13.5px;
		}

		.sidebar-actions {
			gap: 6px;
		}

		.signout {
			padding-inline: 10px;
		}

		.admin-main {
			padding: 22px 14px 32px;
		}
	}

	@media (max-width: 370px) {
		.brand-text {
			display: none;
		}
	}

	@media (forced-colors: active) {
		.nav-link[aria-current='page'] {
			outline: 2px solid Highlight;
			outline-offset: -2px;
		}
	}
</style>
