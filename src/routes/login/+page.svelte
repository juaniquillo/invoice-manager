<script lang="ts">
	import { enhance } from '$app/forms';
	import { resolve } from '$app/paths';
	import ThemeToggle from '#lib/components/ThemeToggle.svelte';
	import type { ActionData } from './$types';

	let { form }: { form: ActionData } = $props();

	let submitting = $state(false);
	let showPassword = $state(false);

	const hasError = $derived(Boolean(form?.error));
</script>

<svelte:head>
	<title>Sign in · Invoice Manager</title>
	<meta name="description" content="Private access to manage clients and invoices." />
</svelte:head>

<main class="login-page">
	<div class="login-shell">
		<aside class="brand-panel">
			<div class="brand-lockup">
				<span class="brand-mark" aria-hidden="true">F</span>
				<div>
					<p class="brand-name">Invoice Manager</p>
					<p class="brand-tagline">Independent invoicing</p>
				</div>
				<div class="brand-theme">
					<ThemeToggle />
				</div>
			</div>

			<div class="brand-copy">
				<p class="brand-eyebrow">Private administration</p>
				<p class="brand-headline">Clear invoices, peace of mind.</p>
				<p class="brand-text">
					Organize clients, prepare drafts, and issue invoices ready to print—all from your own
					machine.
				</p>
			</div>

			<p class="brand-foot">SvelteKit · SQLite · Runs on your machine</p>
		</aside>

		<section class="form-panel" aria-labelledby="login-title">
			<div class="form-wrap">
				<p class="form-kicker">Admin access</p>
				<h1 id="login-title">Sign in</h1>
				<p class="form-intro">Enter your credentials to continue.</p>

				<form
					method="POST"
					aria-labelledby="login-title"
					use:enhance={() => {
						submitting = true;
						return async ({ update }) => {
							await update();
							submitting = false;
						};
					}}
				>
					{#if form?.error}
						<p class="form-error" id="login-error" role="alert">
							<span class="error-icon" aria-hidden="true">!</span>
							<span>{form.error}</span>
						</p>
					{/if}

					<div class="field">
						<label for="email">Email address</label>
						<input
							id="email"
							name="email"
							type="email"
							autocomplete="username"
							inputmode="email"
							spellcheck="false"
							enterkeyhint="next"
							required
							value={form?.email ?? ''}
							aria-invalid={hasError ? 'true' : undefined}
							aria-describedby={hasError ? 'login-error' : undefined}
						/>
					</div>

					<div class="field">
						<div class="label-row">
							<label for="password">Password</label>
							<button
								type="button"
								class="toggle-password"
								aria-controls="password"
								aria-pressed={showPassword}
								onclick={() => (showPassword = !showPassword)}
							>
								{showPassword ? 'Hide' : 'Show'}<span class="visually-hidden"> password</span>
							</button>
						</div>
						<input
							id="password"
							name="password"
							type={showPassword ? 'text' : 'password'}
							autocomplete="current-password"
							enterkeyhint="done"
							required
							aria-invalid={hasError ? 'true' : undefined}
							aria-describedby={hasError ? 'login-error' : undefined}
						/>
					</div>

					<button type="submit" class="submit" disabled={submitting}>
						{submitting ? 'Signing in…' : 'Sign in'}
					</button>
				</form>

				<div class="form-footer">
					<p>Private access. There is only one administrator account.</p>
					<a href={resolve('/')}>Back to home</a>
				</div>
			</div>
		</section>
	</div>
</main>

<style>
	.login-page {
		display: grid;
		place-items: center;
		width: min(100% - 32px, 1080px);
		min-height: 100dvh;
		margin: 0 auto;
		padding: clamp(16px, 4vh, 40px) 0;
	}

	.login-shell {
		display: grid;
		grid-template-columns: minmax(0, 1.02fr) minmax(0, 0.98fr);
		width: 100%;
		overflow: hidden;
		border: 1px solid var(--app-border);
		border-radius: 24px;
		background: var(--app-surface);
		box-shadow: var(--app-shadow-lg);
	}

	.brand-panel {
		position: relative;
		display: flex;
		flex-direction: column;
		justify-content: space-between;
		gap: 48px;
		overflow: hidden;
		padding: clamp(28px, 4vw, 48px);
		color: var(--white);
		background:
			radial-gradient(32rem 24rem at 110% 110%, rgb(200 162 74 / 30%), transparent 60%),
			linear-gradient(145deg, #162547 0%, var(--navy) 55%, #0f1a31 100%);
	}

	.brand-panel::before,
	.brand-panel::after {
		content: '';
		position: absolute;
		border-radius: 50%;
		pointer-events: none;
	}

	.brand-panel::before {
		top: -120px;
		right: -120px;
		width: 300px;
		height: 300px;
		border: 1px solid rgb(255 255 255 / 10%);
	}

	.brand-panel::after {
		top: -40px;
		right: -40px;
		width: 150px;
		height: 150px;
		border: 1px solid rgb(200 162 74 / 28%);
	}

	.brand-lockup,
	.brand-copy,
	.brand-foot {
		position: relative;
		z-index: 1;
	}

	.brand-lockup {
		display: flex;
		align-items: center;
		gap: 12px;
	}

	.brand-theme {
		display: flex;
		margin-inline-start: auto;
	}

	.brand-mark {
		display: grid;
		place-items: center;
		width: 42px;
		height: 42px;
		border: 1px solid rgb(255 255 255 / 16%);
		border-radius: 11px;
		background: rgb(255 255 255 / 8%);
		box-shadow: inset 0 -3px 0 rgb(200 162 74 / 75%);
		color: var(--white);
		font-family: var(--font-serif);
		font-size: 20px;
		font-weight: 700;
	}

	.brand-name {
		margin: 0;
		color: var(--white);
		font-size: 15px;
		font-weight: 700;
		letter-spacing: -0.01em;
	}

	.brand-tagline {
		margin: 2px 0 0;
		color: #d2dbed;
		font-size: 12px;
	}

	.brand-eyebrow {
		display: flex;
		align-items: center;
		gap: 10px;
		margin: 0;
		color: #e5c579;
		font-size: 11px;
		font-weight: 700;
		letter-spacing: 0.15em;
		text-transform: uppercase;
	}

	.brand-eyebrow::before {
		content: '';
		flex: none;
		width: 26px;
		height: 2px;
		border-radius: 999px;
		background: var(--gold);
	}

	.brand-headline {
		margin: 18px 0 0;
		color: var(--white);
		font-family: var(--font-serif);
		font-size: clamp(2.2rem, 3.8vw, 3.4rem);
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.08;
		text-wrap: balance;
	}

	.brand-text {
		max-width: 34ch;
		margin: 20px 0 0;
		color: #d7dfef;
		font-size: 15px;
		line-height: 1.65;
		text-wrap: pretty;
	}

	.brand-foot {
		margin: 0;
		color: #b9c7e0;
		font-size: 11.5px;
		font-weight: 600;
		letter-spacing: 0.05em;
	}

	.form-panel {
		display: flex;
		align-items: center;
		padding: clamp(30px, 4.6vw, 56px);
		background: var(--app-surface);
	}

	.form-wrap {
		width: 100%;
		max-width: 380px;
		margin: 0 auto;
	}

	.form-kicker {
		margin: 0 0 12px;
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
		font-size: clamp(2.1rem, 3vw, 2.55rem);
		font-weight: 700;
		letter-spacing: -0.03em;
		line-height: 1.08;
		text-wrap: balance;
	}

	.form-intro {
		margin: 14px 0 0;
		color: var(--app-muted-strong);
		font-size: 14.5px;
		line-height: 1.6;
	}

	form {
		display: grid;
		gap: 18px;
		margin-top: 28px;
	}

	.field {
		display: grid;
		gap: 7px;
	}

	label {
		color: var(--app-text);
		font-size: 13px;
		font-weight: 600;
	}

	.label-row {
		display: flex;
		align-items: center;
		justify-content: space-between;
		gap: 12px;
	}

	.toggle-password {
		appearance: none;
		min-height: 32px;
		margin: -6px -4px;
		padding: 6px 4px;
		border: 0;
		border-radius: 6px;
		background: none;
		color: var(--app-link);
		font: inherit;
		font-size: 12px;
		font-weight: 600;
		text-decoration: underline;
		text-underline-offset: 2px;
		cursor: pointer;
	}

	.toggle-password:hover {
		color: var(--app-text);
	}

	input {
		width: 100%;
		min-height: 48px;
		padding: 11px 14px;
		border: 1px solid var(--app-border-strong);
		border-radius: 10px;
		background: var(--app-surface);
		color: var(--app-ink);
		font: inherit;
		font-size: 1rem;
		line-height: 1.4;
		transition:
			border-color 0.15s ease,
			box-shadow 0.15s ease;
	}

	input:hover {
		border-color: var(--app-border-hover);
	}

	input:focus {
		border-color: var(--app-primary);
	}

	input[aria-invalid='true'] {
		border-color: var(--app-danger-text);
	}

	.form-error {
		display: flex;
		align-items: flex-start;
		gap: 10px;
		margin: 0;
		padding: 11px 13px;
		border: 1px solid var(--app-danger-border);
		border-radius: 10px;
		background: var(--app-danger-bg);
		color: var(--app-danger-text);
		font-size: 13.5px;
		line-height: 1.5;
	}

	.error-icon {
		display: grid;
		flex: none;
		place-items: center;
		width: 20px;
		height: 20px;
		margin-top: 1px;
		border-radius: 50%;
		background: #b42318;
		color: #ffffff;
		font-size: 12px;
		font-weight: 800;
		line-height: 1;
	}

	.submit {
		display: inline-flex;
		align-items: center;
		justify-content: center;
		width: 100%;
		min-height: 50px;
		margin-top: 2px;
		padding: 12px 18px;
		border: 1px solid var(--app-primary-border);
		border-radius: 10px;
		background: var(--app-primary);
		box-shadow: var(--app-shadow-md);
		color: var(--app-primary-text);
		font: inherit;
		font-size: 15px;
		font-weight: 700;
		cursor: pointer;
		transition:
			background 0.15s ease,
			border-color 0.15s ease,
			transform 0.15s ease;
	}

	.submit:hover:not(:disabled) {
		border-color: var(--app-primary-hover);
		background: var(--app-primary-hover);
	}

	.submit:active:not(:disabled) {
		transform: translateY(1px);
	}

	.submit:disabled {
		opacity: 0.72;
		cursor: progress;
	}

	.form-footer {
		display: grid;
		gap: 8px;
		margin-top: 24px;
		padding-top: 18px;
		border-top: 1px solid var(--app-border);
	}

	.form-footer p {
		margin: 0;
		color: var(--app-muted-strong);
		font-size: 12.5px;
		line-height: 1.55;
	}

	.form-footer a {
		display: inline-flex;
		align-items: center;
		justify-self: start;
		min-height: 36px;
		color: var(--app-link);
		font-size: 12.5px;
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

	@media (max-width: 820px) {
		.login-page {
			width: min(100% - 24px, 560px);
			padding: 12px 0;
		}

		.login-shell {
			grid-template-columns: 1fr;
			border-radius: 20px;
		}

		.brand-panel {
			gap: 18px;
			padding: 22px 24px 24px;
		}

		.brand-panel::before,
		.brand-panel::after,
		.brand-text,
		.brand-foot {
			display: none;
		}

		.brand-eyebrow {
			margin: 0;
		}

		.brand-headline {
			margin: 0;
			font-size: clamp(1.65rem, 7vw, 2.1rem);
			line-height: 1.1;
		}

		.form-panel {
			padding: 26px 24px 28px;
		}

		.form-wrap {
			max-width: none;
		}
	}

	@media (max-width: 420px) {
		.brand-panel {
			padding: 20px;
		}

		.form-panel {
			padding: 24px 20px 26px;
		}

		h1 {
			font-size: 2rem;
		}
	}
</style>
