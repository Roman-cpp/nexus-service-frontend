import { useNavigate } from "react-router";
import s from "./NotFoundPage.module.css";

export function NotFoundPage() {
	const navigate = useNavigate();

	return (
		<div className={s.root}>
			<div className={s.card}>
				<div className={s.logoWrap}>
					<div className={s.logoMark}>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path d="M3 13V6l5-4 5 4v7H3z" />
							<path d="M6 13V9h4v4" />
						</svg>
					</div>
					<span className={s.logoName}>Fileshare</span>
				</div>

				<div className={s.code}>404</div>

				<h1 className={s.title}>Страница не найдена</h1>
				<p className={s.sub}>
					Запрошенная страница не существует или была перемещена.
				</p>

				<button
					className={s.btn}
					onClick={() => navigate("/", { replace: true })}
				>
					<svg viewBox="0 0 16 16" aria-hidden="true">
						<path d="M10 12L6 8l4-4" />
					</svg>
					На главную
				</button>
			</div>
		</div>
	);
}
