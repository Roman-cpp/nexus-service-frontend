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

/*
 * Что показывает панель — сам проект, как он описан в резюме автора: страницу
 * входа видят в первую очередь те, кто пришёл по ссылке из резюме.
 */
const FEATURES = [
	"Наружу открыт только nginx-gateway, сервисы — во внутренней сети",
	"Вход через auth-service: JWT и второй фактор по коду из письма",
	"Метрики и логи: Prometheus, Grafana, Loki",
];

const STACK = ["Go", "PostgreSQL", "nginx", "Docker Compose", "MinIO"];

const AUTHOR_LINKS = [
	{ href: "https://github.com/Roman-cpp", label: "GitHub" },
	{ href: "https://t.me/RomanArlamov", label: "Telegram" },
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
						Мастерская утилит на Go-микросервисах
					</h1>
					<p className={s.brandSub}>
						Файлы, заметки, закладки и голосовые комнаты. Четыре независимых
						сервиса за&nbsp;единым шлюзом на&nbsp;своём сервере.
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

					<ul className={s.stack} aria-label="Стек">
						{STACK.map((tech) => (
							<li key={tech}>{tech}</li>
						))}
					</ul>

					<Author className={s.author} />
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

					{/* Брендовая панель на узком экране скрыта — автор переезжает
					    под форму, чтобы с телефона было видно, чей это проект. */}
					<Author className={s.authorSm} />
				</div>
			</main>
		</div>
	);
}

function Author({ className }: { className: string }) {
	return (
		<p className={className}>
			Pet-проект Романа Арламова
			{AUTHOR_LINKS.map((link) => (
				<span key={link.href}>
					{" · "}
					<a href={link.href} target="_blank" rel="noreferrer">
						{link.label}
					</a>
				</span>
			))}
		</p>
	);
}
