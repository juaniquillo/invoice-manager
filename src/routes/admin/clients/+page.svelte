<script lang="ts">
	import { resolve } from '$app/paths';
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();

	const clientsBase = resolve('/admin/clients');
	const newClientHref = resolve('/admin/clients/new');
	const statusFilters = [
		{ value: 'active', label: 'Active' },
		{ value: 'archived', label: 'Archived' },
		{ value: 'all', label: 'All' }
	] as const;

	function filterQuery(status: 'active' | 'archived' | 'all'): '' | `?${string}` {
		const parts: string[] = [];
		if (data.q) parts.push(`q=${encodeURIComponent(data.q)}`);
		if (status !== 'active') parts.push(`status=${status}`);
		return parts.length > 0 ? `?${parts.join('&')}` : '';
	}

	function listHeading(): string {
		if (data.q) return 'Search results';
		if (data.status === 'archived') return 'Archived clients';
		if (data.status === 'all') return 'All clients';
		return 'Active clients';
	}

	const countLabel = $derived(
		data.clients.length === 1 ? '1 client' : `${data.clients.length} clients`
	);
</script>

<svelte:head>
	<title>Clients · Invoice Manager</title>
</svelte:head>

<div class="page">
	<header class="page-head">
		<div>
			<p class="kicker">Clients</p>
			<h1>Clients</h1>
			<p class="lede">
				Manage the people and businesses you invoice. Archive clients you no longer work with while
				keeping their invoice history intact.
			</p>
		</div>

		<a class="primary-button" href={newClientHref}>
			<svg
				aria-hidden="true"
				viewBox="0 0 24 24"
				width="17"
				height="17"
				fill="none"
				stroke="currentColor"
				stroke-width="2"
				stroke-linecap="round"
			>
				<path d="M12 5v14M5 12h14" />
			</svg>
			New client
		</a>
	</header>

	{#if data.notice}
		<p class="notice" role="status">{data.notice}</p>
	{/if}

	<section class="list-panel" aria-labelledby="client-list-title">
		<div class="panel-toolbar">
			<search class="search">
				<form method="GET" action={clientsBase}>
					{#if data.status !== 'active'}
						<input type="hidden" name="status" value={data.status} />
					{/if}
					<label class="visually-hidden" for="client-search">Search clients</label>
					<input
						id="client-search"
						class="search-input"
						type="search"
						name="q"
						value={data.q}
						placeholder="Name, company, or email"
						spellcheck="false"
						enterkeyhint="search"
					/>
					<button type="submit" class="search-button">Search</button>
					{#if data.q}
						<a class="clear-link" href={resolve(`/admin/clients${filterQuery(data.status)}`)}>
							Clear
						</a>
					{/if}
				</form>
			</search>

			<nav class="status-tabs" aria-label="Filter clients by status">
				{#each statusFilters as filter (filter.value)}
					<a
						href={resolve(`/admin/clients${filterQuery(filter.value)}`)}
						aria-current={data.status === filter.value ? 'page' : undefined}
					>
						{filter.label}
					</a>
				{/each}
			</nav>
		</div>

		<div class="list-head">
			<h2 id="client-list-title">{listHeading()}</h2>
			<p class="result-count">{countLabel}</p>
		</div>

		{#if data.clients.length === 0}
			<div class="empty-state">
				{#if data.q}
					<p class="empty-title">No clients match “{data.q}”.</p>
					<p>Try a different name, company, or email.</p>
					<a class="secondary-link" href={resolve(`/admin/clients${filterQuery(data.status)}`)}>
						Clear search
					</a>
				{:else if data.status === 'archived'}
					<p class="empty-title">No archived clients.</p>
					<p>Clients you archive will appear here, with their invoice history intact.</p>
				{:else}
					<p class="empty-title">No clients yet.</p>
					<p>Add your first client to start preparing invoices.</p>
					<a class="secondary-link" href={newClientHref}>Add a client</a>
				{/if}
			</div>
		{:else}
			<ul class="client-list" role="list">
				{#each data.clients as client (client.id)}
					<li>
						<a
							class="client-row"
							href={resolve('/admin/clients/[id]/edit', { id: String(client.id) })}
						>
							<span class="avatar" aria-hidden="true">{client.initial}</span>
							<span class="identity">
								<span class="client-name">{client.name}</span>
								{#if client.company}
									<span class="company">{client.company}</span>
								{/if}
							</span>
							<span class="contact">
								{#if client.email}
									{client.email}
								{:else}
									<span class="muted">No email</span>
								{/if}
							</span>
							<span class="row-meta">
								<span class="status-badge" class:archived={client.archived}>
									{client.archived ? 'Archived' : 'Active'}
								</span>
								<span class="edit-label">Edit</span>
							</span>
						</a>
					</li>
				{/each}
			</ul>
		{/if}
	</section>
</div>

<style>
	.page {
		display: grid;
		gap: 26px;
	}

	.page-head {
		display: flex;
		flex-wrap: wrap;
		align-items: flex-end;
		justify-content: space-between;
		gap: 18px 24px;
	}

	.page-head > div {
		max-width: 46rem;
	}

	.kicker {
		margin: 0 0 10px;
		color: var(--app-gold-ink);
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}

	h1 {
		margin: 0;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: clamp(2.2rem, 4vw, 2.9rem);
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.08;
	}

	.lede {
		margin: 14px 0 0;
		color: var(--app-muted-strong);
		font-size: 15px;
		line-height: 1.65;
		text-wrap: pretty;
	}

	.primary-button {
		display: inline-flex;
		flex: none;
		align-items: center;
		justify-content: center;
		gap: 8px;
		min-height: 44px;
		padding: 10px 16px;
		border: 1px solid var(--app-primary-border);
		border-radius: 10px;
		background: var(--app-primary);
		box-shadow: var(--app-shadow-sm);
		color: var(--app-primary-text);
		font-size: 13px;
		font-weight: 700;
		text-decoration: none;
		white-space: nowrap;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.primary-button:hover {
		border-color: var(--app-primary-hover);
		background: var(--app-primary-hover);
	}

	.notice {
		margin: 0;
		padding: 11px 14px;
		border: 1px solid var(--app-success-border);
		border-radius: 10px;
		background: var(--app-success-bg);
		color: var(--app-success-text);
		font-size: 13.5px;
		font-weight: 600;
		line-height: 1.5;
	}

	.list-panel {
		overflow: hidden;
		border: 1px solid var(--app-border);
		border-radius: 18px;
		background: var(--app-surface);
		box-shadow: var(--app-shadow-md);
	}

	.panel-toolbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 14px 18px;
		padding: 18px 20px;
		border-bottom: 1px solid var(--app-border);
		background: var(--app-surface-soft);
	}

	.search {
		flex: 1 1 320px;
		min-width: 0;
	}

	.search form {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 8px;
	}

	.search-input {
		flex: 1 1 200px;
		min-width: 0;
		min-height: 44px;
		padding: 9px 13px;
		border: 1px solid var(--app-border-strong);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-ink);
		font: inherit;
		font-size: 1rem;
		line-height: 1.4;
	}

	.search-input:hover {
		border-color: var(--app-border-hover);
	}

	.search-input:focus {
		border-color: var(--app-primary);
	}

	.search-button {
		min-height: 44px;
		padding: 9px 15px;
		border: 1px solid var(--app-border-strong);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-text);
		font: inherit;
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background-color 0.15s ease,
			border-color 0.15s ease;
	}

	.search-button:hover {
		border-color: var(--app-primary);
		background: var(--app-surface-soft);
	}

	.clear-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		padding: 4px 2px;
		color: var(--app-link);
		font-size: 12.5px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.status-tabs {
		display: inline-flex;
		gap: 4px;
		padding: 4px;
		border: 1px solid var(--app-border);
		border-radius: 11px;
		background: var(--app-surface-soft);
	}

	.status-tabs a {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		min-height: 36px;
		padding: 6px 13px;
		border-radius: 8px;
		color: var(--app-muted-strong);
		font-size: 12.5px;
		font-weight: 600;
		text-decoration: none;
	}

	.status-tabs a:hover {
		background: var(--app-hover);
		color: var(--app-text);
	}

	.status-tabs a[aria-current='page'] {
		background: var(--app-primary);
		box-shadow: var(--app-shadow-sm);
		color: var(--app-primary-text);
		font-weight: 700;
	}

	.list-head {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 12px;
		padding: 16px 22px 8px;
	}

	.list-head h2 {
		margin: 0;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: 1.35rem;
		font-weight: 700;
		letter-spacing: -0.01em;
		line-height: 1.25;
	}

	.result-count {
		margin: 0;
		color: var(--app-muted-strong);
		font-size: 12.5px;
		white-space: nowrap;
	}

	.client-list {
		margin: 0;
		padding: 4px 10px 12px;
		list-style: none;
	}

	.client-list li + li {
		border-top: 1px solid var(--app-border);
	}

	.client-row {
		display: grid;
		grid-template-columns: 38px minmax(0, 1.5fr) minmax(0, 1.2fr) auto;
		align-items: center;
		gap: 14px;
		padding: 13px 12px;
		border-radius: 12px;
		color: inherit;
		text-decoration: none;
		transition: background-color 0.15s ease;
	}

	.client-row:hover {
		background: var(--app-surface-soft);
	}

	.client-row:hover .client-name {
		text-decoration: underline;
		text-underline-offset: 3px;
	}

	.avatar {
		display: grid;
		place-items: center;
		width: 38px;
		height: 38px;
		border-radius: 11px;
		background: var(--app-gold-soft);
		color: var(--app-gold-ink);
		font-family: var(--font-serif);
		font-size: 17px;
		font-weight: 700;
	}

	.identity {
		display: grid;
		gap: 2px;
		min-width: 0;
	}

	.client-name {
		color: var(--app-text);
		font-size: 14px;
		font-weight: 700;
		line-height: 1.35;
		overflow-wrap: anywhere;
	}

	.company {
		color: var(--app-muted-strong);
		font-size: 12px;
		line-height: 1.45;
		overflow-wrap: anywhere;
	}

	.contact {
		color: var(--app-muted-strong);
		font-size: 12.5px;
		line-height: 1.45;
		overflow-wrap: anywhere;
	}

	.muted {
		color: var(--app-muted);
		font-style: italic;
	}

	.row-meta {
		display: flex;
		align-items: center;
		justify-content: flex-end;
		gap: 12px;
	}

	.status-badge {
		display: inline-flex;
		align-items: center;
		padding: 4px 9px;
		border: 1px solid var(--app-success-border);
		border-radius: 999px;
		background: var(--app-success-bg);
		color: var(--app-success-text);
		font-size: 11px;
		font-weight: 700;
		white-space: nowrap;
	}

	.status-badge.archived {
		border-color: var(--app-border-strong);
		background: var(--app-surface-soft);
		color: var(--app-muted-strong);
	}

	.edit-label {
		color: var(--app-link);
		font-size: 12.5px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
		white-space: nowrap;
	}

	.empty-state {
		padding: 34px 24px 42px;
		text-align: center;
	}

	.empty-title {
		margin: 0 auto 6px;
		color: var(--app-text);
		font-family: var(--font-serif);
		font-size: 1.4rem;
		font-weight: 700;
		line-height: 1.25;
	}

	.empty-state p {
		max-width: 44ch;
		margin: 0 auto;
		color: var(--app-muted-strong);
		font-size: 13.5px;
		line-height: 1.6;
	}

	.empty-state .secondary-link {
		display: inline-flex;
		align-items: center;
		min-height: 44px;
		margin-top: 16px;
		padding: 4px 2px;
		color: var(--app-link);
		font-size: 13px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 3px;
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

	@media (max-width: 780px) {
		.page-head {
			align-items: flex-start;
		}

		.client-row {
			grid-template-columns: 38px minmax(0, 1fr) auto;
			align-items: start;
			row-gap: 8px;
		}

		.contact {
			grid-column: 2 / -1;
			grid-row: 2;
			margin-top: -2px;
		}

		.row-meta {
			grid-column: 3;
			grid-row: 1;
			align-self: center;
		}
	}

	@media (max-width: 560px) {
		.panel-toolbar {
			padding: 16px;
		}

		.search {
			flex-basis: 100%;
		}

		.status-tabs {
			width: 100%;
		}

		.status-tabs a {
			flex: 1;
		}

		.list-head {
			padding: 14px 16px 6px;
		}

		.client-list {
			padding: 4px 6px 10px;
		}

		.client-row {
			gap: 8px 12px;
			padding: 12px 10px;
		}
	}
</style>
