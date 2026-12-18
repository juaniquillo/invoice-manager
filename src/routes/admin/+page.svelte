<script lang="ts">
	import type { PageData } from './$types';

	let { data }: { data: PageData } = $props();
</script>

<svelte:head>
	<title>Administración · Gestor de facturas</title>
	<meta name="robots" content="noindex" />
</svelte:head>

<div class="admin-page">
	<header class="topbar">
		<div class="brand">
			<span class="brand-mark" aria-hidden="true">F</span>
			<div>
				<p class="brand-name">Gestor de facturas</p>
				<p class="brand-tagline">Área de administración</p>
			</div>
		</div>

		<form method="POST" action="?/logout">
			<button type="submit" class="logout">Cerrar sesión</button>
		</form>
	</header>

	<main class="content">
		<section class="welcome" aria-labelledby="admin-title">
			<p class="kicker">Acceso verificado</p>
			<h1 id="admin-title">Sesión iniciada</h1>
			<p class="lede">
				Entraste como <strong>{data.adminEmail}</strong>. La autenticación ya está protegiendo esta
				área.
			</p>

			<div class="next-card">
				<p class="next-label">Siguiente paso</p>
				<p>
					Convertiremos este lugar en el panel de administración, con la configuración de tu negocio
					y la gestión de clientes.
				</p>
			</div>
		</section>
	</main>

	<footer class="foot">
		<p>Gestor de facturas · Área privada</p>
	</footer>
</div>

<style>
	.admin-page {
		display: flex;
		flex-direction: column;
		width: min(100% - 40px, 1040px);
		min-height: 100vh;
		margin: 0 auto;
	}

	.topbar {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		justify-content: space-between;
		gap: 14px 24px;
		padding: 26px 0 22px;
		border-bottom: 1px solid rgb(20 33 61 / 10%);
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

	.topbar form {
		margin: 0;
	}

	.logout {
		min-height: 42px;
		padding: 9px 16px;
		border: 1px solid #8591a5;
		border-radius: 10px;
		background: rgb(255 255 255 / 72%);
		color: var(--navy);
		font: inherit;
		font-size: 13px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background 0.15s ease,
			border-color 0.15s ease;
	}

	.logout:hover {
		border-color: var(--navy);
		background: var(--white);
	}

	.content {
		display: grid;
		flex: 1;
		place-items: center;
		padding: clamp(36px, 7vh, 76px) 0;
	}

	.welcome {
		width: min(100%, 620px);
		padding: clamp(28px, 5vw, 48px);
		border: 1px solid rgb(20 33 61 / 8%);
		border-radius: 20px;
		background: var(--white);
		box-shadow: 0 24px 60px rgb(20 33 61 / 12%);
	}

	.kicker {
		margin: 0 0 12px;
		color: var(--gold-ink);
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}

	h1 {
		margin: 0;
		color: var(--navy);
		font-family: var(--font-serif);
		font-size: clamp(2.2rem, 4.5vw, 3rem);
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.08;
	}

	.lede {
		margin: 18px 0 0;
		color: var(--muted-strong);
		font-size: 15px;
		line-height: 1.65;
		text-wrap: pretty;
	}

	.lede strong {
		color: var(--navy);
		font-weight: 700;
		overflow-wrap: anywhere;
	}

	.next-card {
		margin-top: 28px;
		padding: 18px 20px;
		border: 1px solid var(--line);
		border-radius: 12px;
		background: var(--soft);
	}

	.next-card p {
		margin: 0;
		font-size: 14px;
		line-height: 1.6;
	}

	.next-label {
		margin-bottom: 6px !important;
		color: var(--muted);
		font-size: 10.5px !important;
		font-weight: 700;
		letter-spacing: 0.14em;
		text-transform: uppercase;
	}

	.foot {
		padding: 20px 0 26px;
		border-top: 1px solid rgb(20 33 61 / 10%);
		color: var(--muted-strong);
		font-size: 12px;
	}

	.foot p {
		margin: 0;
	}

	@media (max-width: 540px) {
		.admin-page {
			width: min(100% - 28px, 1040px);
		}

		.topbar {
			padding-top: 18px;
		}

		.welcome {
			padding: 26px 22px;
		}
	}
</style>
