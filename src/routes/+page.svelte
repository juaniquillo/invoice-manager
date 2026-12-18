<script lang="ts">
	const upcoming = [
		'Clientes organizados en un solo lugar.',
		'Borradores con líneas, impuestos y totales calculados.',
		'Facturas emitidas y listas para guardar como PDF.'
	];

	const year = new Date().getFullYear();
</script>

<svelte:head>
	<title>Inicio · Gestor de facturas</title>
	<meta
		name="description"
		content="Un espacio privado para organizar clientes, preparar borradores y emitir facturas listas para imprimir."
	/>
</svelte:head>

<div class="page">
	<header class="site-header">
		<div class="brand">
			<span class="brand-mark" aria-hidden="true">F</span>
			<div>
				<p class="brand-name">Gestor de facturas</p>
				<p class="brand-tagline">Facturación independiente</p>
			</div>
		</div>
		<p class="status-pill">Base en construcción</p>
	</header>

	<main class="hero">
		<section class="intro" aria-labelledby="hero-title">
			<p class="eyebrow">SvelteKit · SQLite · Desde tu equipo</p>
			<h1 id="hero-title">Facturas claras, sin hojas de cálculo.</h1>
			<p class="lede">
				Un espacio privado para organizar clientes, preparar borradores y emitir facturas listas
				para imprimir.
			</p>

			<div class="next-card">
				<h2>Lo que viene</h2>
				<ul role="list">
					{#each upcoming as item (item)}
						<li>{item}</li>
					{/each}
				</ul>
			</div>
		</section>

		<figure class="preview">
			<div class="sheet" aria-hidden="true">
				<div class="sheet-head">
					<div>
						<p class="sheet-kicker">Factura</p>
						<p class="sheet-issuer">Servicios de desarrollo web</p>
					</div>
					<div class="sheet-doc">
						<p class="sheet-label">Número</p>
						<p class="sheet-number">HDLC-2026-001</p>
						<p class="sheet-badge">Depósito · 50%</p>
					</div>
				</div>

				<dl class="sheet-meta">
					<div>
						<dt>Cliente</dt>
						<dd>Interactive Shore, PSC</dd>
					</div>
					<div>
						<dt>Fecha</dt>
						<dd>9 de diciembre de 2026</dd>
					</div>
					<div>
						<dt>Moneda</dt>
						<dd>USD</dd>
					</div>
				</dl>

				<div class="sheet-table">
					<div class="sheet-row sheet-row-head">
						<span>Descripción</span>
						<span>Importe</span>
					</div>
					<div class="sheet-row">
						<span>
							<strong>Fase A — Montaje, validación y QA</strong>
							<small>Depósito del 50% contra la tarifa fija de la Fase A.</small>
						</span>
						<span class="num">USD 2,000.00</span>
					</div>
				</div>

				<p class="sheet-total">
					<span>Total a pagar</span>
					<strong>USD 2,000.00</strong>
				</p>
				<p class="sheet-foot">Vista de referencia · Diseño Classic</p>
			</div>
			<figcaption>
				Tu documento conserva la línea visual de la factura actual y se imprime desde el navegador.
			</figcaption>
		</figure>
	</main>

	<footer class="site-footer">
		<p>Gestor de facturas · {year}</p>
		<p>Proyecto local sobre SvelteKit y SQLite.</p>
	</footer>
</div>

<style>
	.page {
		display: flex;
		flex-direction: column;
		width: min(100% - 40px, 1120px);
		min-height: 100vh;
		margin: 0 auto;
	}

	.site-header {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 14px 24px;
		padding: 28px 0 20px;
	}

	.brand {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.brand-mark {
		display: grid;
		place-items: center;
		width: 42px;
		height: 42px;
		border-radius: 11px;
		background: var(--navy);
		box-shadow: inset 0 -3px 0 rgb(200 162 74 / 55%);
		color: var(--white);
		font-family: var(--font-serif);
		font-size: 20px;
		font-weight: 700;
	}

	.brand-name {
		margin: 0;
		color: var(--navy);
		font-size: 15px;
		font-weight: 700;
		letter-spacing: -0.01em;
	}

	.brand-tagline {
		margin: 2px 0 0;
		color: var(--muted-strong);
		font-size: 12px;
	}

	.status-pill {
		display: inline-flex;
		align-items: center;
		gap: 9px;
		margin: 0;
		padding: 7px 12px;
		border: 1px solid rgb(20 33 61 / 10%);
		border-radius: 999px;
		background: rgb(255 255 255 / 68%);
		color: var(--navy);
		font-size: 12px;
		font-weight: 600;
		white-space: nowrap;
	}

	.status-pill::before {
		content: '';
		width: 7px;
		height: 7px;
		border-radius: 50%;
		background: var(--gold);
		box-shadow: 0 0 0 3px rgb(200 162 74 / 22%);
	}

	.hero {
		display: grid;
		flex: 1;
		grid-template-columns: minmax(0, 1.08fr) minmax(0, 0.92fr);
		align-items: center;
		gap: clamp(32px, 5vw, 72px);
		padding: clamp(34px, 5vh, 64px) 0 clamp(40px, 6vh, 72px);
	}

	.intro {
		min-width: 0;
	}

	.eyebrow {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0 0 18px;
		color: var(--gold-ink);
		font-size: 11.5px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}

	.eyebrow::before {
		content: '';
		flex: none;
		width: 28px;
		height: 2px;
		border-radius: 999px;
		background: var(--gold);
	}

	h1 {
		margin: 0;
		color: var(--navy);
		font-family: var(--font-serif);
		font-size: clamp(2.6rem, 4.4vw, 3.6rem);
		font-weight: 700;
		letter-spacing: -0.035em;
		line-height: 1.04;
		text-wrap: balance;
	}

	.lede {
		max-width: 32rem;
		margin: 22px 0 0;
		color: var(--muted-strong);
		font-size: clamp(1rem, 1.3vw, 1.1rem);
		line-height: 1.65;
		text-wrap: pretty;
	}

	.next-card {
		max-width: 32rem;
		margin-top: 32px;
		padding: 20px 22px;
		border: 1px solid rgb(20 33 61 / 8%);
		border-radius: var(--radius-lg);
		background: rgb(255 255 255 / 64%);
		box-shadow: 0 12px 30px rgb(20 33 61 / 5%);
	}

	.next-card h2 {
		margin: 0 0 12px;
		color: var(--muted);
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	.next-card ul {
		display: grid;
		gap: 10px;
		margin: 0;
		padding: 0;
		list-style: none;
	}

	.next-card li {
		display: flex;
		align-items: flex-start;
		gap: 12px;
		color: var(--ink);
		font-size: 14px;
		line-height: 1.45;
	}

	.next-card li::before {
		content: '';
		flex: none;
		width: 7px;
		height: 7px;
		margin-top: 6px;
		border-radius: 50%;
		background: var(--gold);
		box-shadow: 0 0 0 3px var(--gold-soft);
	}

	.preview {
		position: relative;
		isolation: isolate;
		min-width: 0;
		margin: 0;
	}

	.preview::before {
		content: '';
		position: absolute;
		z-index: -1;
		inset: 20px 12px 30px 22px;
		border-radius: 18px;
		background: rgb(255 255 255 / 55%);
		box-shadow: 0 18px 40px rgb(20 33 61 / 8%);
		transform: rotate(2.2deg);
	}

	.sheet {
		padding: clamp(22px, 2.8vw, 34px);
		border-top: 5px solid var(--gold);
		border-radius: var(--radius-lg);
		background: var(--white);
		box-shadow:
			0 28px 60px rgb(20 33 61 / 18%),
			0 2px 0 rgb(20 33 61 / 4%);
	}

	.sheet-head {
		display: flex;
		align-items: flex-start;
		justify-content: space-between;
		gap: 16px;
		padding-bottom: 18px;
		border-bottom: 1px solid var(--line);
	}

	.sheet-kicker,
	.sheet-label,
	.sheet-meta dt {
		margin: 0;
		color: var(--muted);
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	.sheet-issuer {
		margin: 5px 0 0;
		color: var(--navy);
		font-size: 13px;
		font-weight: 700;
	}

	.sheet-doc {
		text-align: right;
	}

	.sheet-number {
		margin: 3px 0 0;
		color: var(--navy);
		font-family: var(--font-serif);
		font-size: 22px;
		font-weight: 700;
		line-height: 1.15;
		white-space: nowrap;
	}

	.sheet-badge {
		display: inline-block;
		margin: 8px 0 0;
		padding: 5px 10px;
		border-radius: 999px;
		background: var(--gold-soft);
		color: var(--gold-ink);
		font-size: 11px;
		font-weight: 700;
	}

	.sheet-meta {
		display: grid;
		grid-template-columns: 1.2fr 1fr auto;
		gap: 14px;
		margin: 18px 0;
	}

	.sheet-meta dd {
		margin: 4px 0 0;
		color: var(--ink);
		font-size: 12.5px;
		line-height: 1.4;
	}

	.sheet-table {
		overflow: hidden;
		border: 1px solid var(--line);
		border-radius: 10px;
	}

	.sheet-row {
		display: grid;
		grid-template-columns: minmax(0, 1fr) auto;
		gap: 12px;
		padding: 12px 14px;
		font-size: 12.5px;
		line-height: 1.45;
	}

	.sheet-row + .sheet-row {
		border-top: 1px solid var(--line);
	}

	.sheet-row-head {
		background: var(--soft);
		color: var(--muted);
		font-size: 10px;
		font-weight: 700;
		letter-spacing: 0.12em;
		text-transform: uppercase;
	}

	.sheet-row-head span:last-child {
		text-align: right;
	}

	.sheet-row strong {
		display: block;
		color: var(--navy);
		font-size: 13px;
	}

	.sheet-row small {
		display: block;
		margin-top: 3px;
		color: var(--muted);
		font-size: 11.5px;
	}

	.sheet-row .num {
		color: var(--ink);
		font-variant-numeric: tabular-nums;
		white-space: nowrap;
	}

	.sheet-total {
		display: flex;
		align-items: baseline;
		justify-content: space-between;
		gap: 16px;
		margin: 0;
		padding-top: 16px;
		font-size: 13px;
	}

	.sheet-total strong {
		color: var(--navy);
		font-family: var(--font-serif);
		font-size: 19px;
		font-variant-numeric: tabular-nums;
	}

	.sheet-foot {
		margin: 16px 0 0;
		padding-top: 12px;
		border-top: 1px solid var(--line);
		color: var(--muted);
		font-size: 10px;
		font-weight: 600;
		letter-spacing: 0.08em;
		text-transform: uppercase;
	}

	.preview figcaption {
		padding: 16px 10px 0;
		color: var(--muted-strong);
		font-size: 12.5px;
		line-height: 1.55;
		text-align: center;
		text-wrap: balance;
	}

	.site-footer {
		display: flex;
		flex-wrap: wrap;
		justify-content: space-between;
		gap: 8px 24px;
		padding: 20px 0 26px;
		border-top: 1px solid rgb(20 33 61 / 10%);
		color: var(--muted-strong);
		font-size: 12px;
	}

	.site-footer p {
		margin: 0;
	}

	@media (max-width: 860px) {
		.hero {
			grid-template-columns: 1fr;
			gap: 40px;
			padding: 28px 0 52px;
		}

		.intro {
			max-width: 38rem;
		}

		.preview {
			width: 100%;
			max-width: 34rem;
			justify-self: center;
		}
	}

	@media (max-width: 540px) {
		.page {
			width: min(100% - 28px, 1120px);
		}

		.site-header {
			padding-top: 18px;
		}

		.sheet-head {
			flex-direction: column;
			gap: 12px;
		}

		.sheet-doc {
			text-align: left;
		}

		.sheet-meta {
			grid-template-columns: 1fr 1fr;
		}

		.sheet-meta > :first-child {
			grid-column: 1 / -1;
		}

		.sheet-row {
			padding: 11px 12px;
		}
	}
</style>
