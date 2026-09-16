import type { ReactNode } from "react";
import { CheckIcon, LogoMark } from "../auth-icons";
import s from "./AuthShell.module.css";

interface Props {
	title: string;
	subtitle: string;
	children: ReactNode;
	/** Ссылка под карточкой: «нет аккаунта», «вернуться ко входу» и т.п. */
	footer?: ReactNode;
}

const FEATURES = [
	"Шифрование при передаче и хранении",
	"Гибкое управление доступом",
	"История и аудит загрузок",
];

/**
 * Каркас экранов, доступных гостю: брендовая панель слева и карточка формы
 * справа. Общий для входа, регистрации и подтверждения кода — иначе три
 * экрана держали бы три копии одной и той же вёрстки.
 *
 * Токены темы берутся глобальные (src/app/styles/index.css): страница вне
 * Layout, но переменные объявлены в :root и доступны везде.
 */
export function AuthShell({ title, subtitle, children, footer }: Props) {
	return (
		<div className={s.root}>
			<aside className={s.brand}>
				<div className={s.brandInner}>
					<div className={s.logoWrap}>
						<div className={s.logoMark}>
							<LogoMark />
						</div>
						<span className={s.logoName}>Nexus</span>
					</div>

					<h1 className={s.brandHeading}>
						Безопасный обмен файлами внутри команды
					</h1>
					<p className={s.brandSub}>
						Загружайте, делитесь и контролируйте доступ к&nbsp;документам
						в&nbsp;одном месте.
					</p>

					<ul className={s.featureList}>
						{FEATURES.map((feature) => (
							<li key={feature}>
								<span className={s.featureIcon}>
									<CheckIcon />
								</span>
								{feature}
							</li>
						))}
					</ul>
				</div>
			</aside>

			<main className={s.formSide}>
				<div className={s.card}>
					<div className={s.cardHeader}>
						<div className={s.logoMarkSm}>
							<LogoMark />
						</div>
						<h2 className={s.cardTitle}>{title}</h2>
						<p className={s.cardSub}>{subtitle}</p>
					</div>

					{children}

					{footer && <p className={s.footer}>{footer}</p>}
				</div>
			</main>
		</div>
	);
}
