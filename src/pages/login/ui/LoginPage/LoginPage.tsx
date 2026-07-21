import { useState } from "react";
import { useNavigate } from "react-router";
import { loginApi } from "@/core/auth/api/login-api";
import { useSessionStore } from "@/core/auth/store/useSessionStore";
import { actionSetAuth } from "@/core/auth/store/useSessionStore.actions";
import s from "./LoginPage.module.css";

export function LoginPage() {
	const [email, setEmail] = useState("");
	const [password, setPassword] = useState("");
	const [showPass, setShowPass] = useState(false);
	const [loading, setLoading] = useState(false);
	const [error, setError] = useState<string | null>(null);

	const setAuth = useSessionStore(actionSetAuth);
	const navigate = useNavigate();

	const handleSubmit = async (e: { preventDefault(): void }) => {
		e.preventDefault();
		setLoading(true);
		setError(null);
		try {
			const res = await loginApi({ email, password });
			setAuth(res.data.user, res.data.accessToken);
			navigate("/files", { replace: true });
		} catch {
			setError("Неверный email или пароль");
		} finally {
			setLoading(false);
		}
	};

	return (
		<div className={s.root}>
			<div className={s.brand}>
				<div className={s.brandInner}>
					<div className={s.logoWrap}>
						<div className={s.logoMark}>
							<svg viewBox="0 0 16 16" aria-hidden="true">
								<path d="M3 13V6l5-4 5 4v7H3z" />
								<path d="M6 13V9h4v4" />
							</svg>
						</div>
						<span className={s.logoName}>Fileshare</span>
					</div>
					<h1 className={s.brandHeading}>
						Безопасный обмен файлами внутри команды
					</h1>
					<p className={s.brandSub}>
						Загружайте, делитесь и контролируйте доступ к&nbsp;документам в
						&nbsp;одном месте.
					</p>
					<ul className={s.featureList}>
						<li>
							<FeatureIcon />
							Шифрование при передаче и хранении
						</li>
						<li>
							<FeatureIcon />
							Гибкое управление доступом
						</li>
						<li>
							<FeatureIcon />
							История и аудит загрузок
						</li>
					</ul>
				</div>
			</div>

			<div className={s.formSide}>
				<div className={s.card}>
					<div className={s.cardHeader}>
						<div className={s.logoMarkSm}>
							<svg viewBox="0 0 16 16" aria-hidden="true">
								<path d="M3 13V6l5-4 5 4v7H3z" />
								<path d="M6 13V9h4v4" />
							</svg>
						</div>
						<h2 className={s.cardTitle}>Вход в аккаунт</h2>
						<p className={s.cardSub}>Введите данные для доступа к платформе</p>
					</div>

					<form className={s.form} onSubmit={handleSubmit} noValidate>
						<div className={s.field}>
							<label className={s.label} htmlFor="email">
								Электронная почта
							</label>
							<div className={s.inputWrap}>
								<span className={s.inputIcon}>
									<svg viewBox="0 0 16 16" aria-hidden="true">
										<rect x="2" y="4" width="12" height="9" rx="1.5" />
										<path d="M2 5l6 4.5L14 5" />
									</svg>
								</span>
								<input
									id="email"
									className={s.input}
									type="email"
									placeholder="you@company.com"
									autoComplete="email"
									value={email}
									onChange={(e) => setEmail(e.target.value)}
									required
								/>
							</div>
						</div>

						<div className={s.field}>
							<div className={s.labelRow}>
								<label className={s.label} htmlFor="password">
									Пароль
								</label>
								<a className={s.forgot} href="#">
									Забыли пароль?
								</a>
							</div>
							<div className={s.inputWrap}>
								<span className={s.inputIcon}>
									<svg viewBox="0 0 16 16" aria-hidden="true">
										<rect x="3" y="7" width="10" height="7" rx="1.5" />
										<path d="M5 7V5a3 3 0 0 1 6 0v2" />
									</svg>
								</span>
								<input
									id="password"
									className={s.input}
									type={showPass ? "text" : "password"}
									placeholder="••••••••"
									autoComplete="current-password"
									value={password}
									onChange={(e) => setPassword(e.target.value)}
									required
								/>
								<button
									type="button"
									className={s.eyeBtn}
									onClick={() => setShowPass((v) => !v)}
									aria-label={showPass ? "Скрыть пароль" : "Показать пароль"}
								>
									{showPass ? <EyeOffIcon /> : <EyeIcon />}
								</button>
							</div>
						</div>

						{error && <p className={s.errorMsg}>{error}</p>}

						<button
							className={`${s.submitBtn} ${loading ? s.submitBtnLoading : ""}`}
							type="submit"
							disabled={loading}
						>
							{loading ? <Spinner /> : "Войти"}
						</button>
					</form>

					<p className={s.signupHint}>
						Нет аккаунта?{" "}
						<a className={s.signupLink} href="#">
							Запросить доступ
						</a>
					</p>
				</div>
			</div>
		</div>
	);
}

function FeatureIcon() {
	return (
		<span className={s.featureIcon}>
			<svg viewBox="0 0 12 12" aria-hidden="true">
				<path d="M2 6l3 3 5-5" />
			</svg>
		</span>
	);
}

function EyeIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<ellipse cx="8" cy="8" rx="6" ry="4" />
			<circle cx="8" cy="8" r="2" />
		</svg>
	);
}

function EyeOffIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M2 2l12 12M6.5 6.6A2 2 0 0 0 9.4 9.5" />
			<path d="M4.2 4.3C2.9 5.1 2 6.5 2 8c0 0 2 4 6 4a5.7 5.7 0 0 0 2.8-.8M7 4.1A6 6 0 0 1 14 8s-.5 1.2-1.4 2.2" />
		</svg>
	);
}

function Spinner() {
	return (
		<span className={s.spinner} aria-label="Загрузка">
			<svg viewBox="0 0 24 24" aria-hidden="true">
				<circle cx="12" cy="12" r="9" />
			</svg>
		</span>
	);
}
