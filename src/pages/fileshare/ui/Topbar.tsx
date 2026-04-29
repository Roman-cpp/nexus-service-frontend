import { NavLink } from "react-router";
import { useSessionStore } from "@/core/auth/store/useSessionStore";
import { selectUser } from "@/core/auth/store/useSessionStore.selectors";
import { toast } from "@/core/toast";
import s from "./Topbar.module.css";

function getInitials(name: string): string {
	return name
		.split(" ")
		.slice(0, 2)
		.map((w) => w[0])
		.join("")
		.toUpperCase();
}

interface Props {
	onMenuClick: () => void;
	onUpload: () => void;
}

const DEMO_NOTIFICATIONS = [
	{
		title: "Файл загружен",
		description: "презентация-финал.pptx успешно загружен",
		variant: "success" as const,
		action: { label: "Открыть", onClick: () => {} },
	},
	{
		title: "Новое уведомление",
		description: "dataset-january-2024.csv готов к скачиванию",
		variant: "info" as const,
		action: { label: "Скачать", onClick: () => {} },
	},
	{
		title: "Ошибка загрузки",
		description: "Не удалось загрузить video-overview-product.mp4",
		variant: "error" as const,
		action: { label: "Повторить", onClick: () => {} },
	},
];

let demoIndex = 0;

function showDemoToast() {
	const item = DEMO_NOTIFICATIONS[demoIndex % DEMO_NOTIFICATIONS.length];
	demoIndex++;
	toast(item);
}

export function Topbar({ onMenuClick, onUpload }: Props) {
	const user = useSessionStore(selectUser);

	return (
		<header className={s.topbar}>
			<button className={s.hamburger} onClick={onMenuClick} aria-label="Меню">
				<svg viewBox="0 0 16 16">
					<path d="M2 4h12M2 8h12M2 12h12" />
				</svg>
			</button>

			<div className={s.searchBar}>
				<svg viewBox="0 0 16 16">
					<circle cx="7" cy="7" r="4" />
					<path d="M11 11l3 3" />
				</svg>
				<input type="text" placeholder="Поиск файлов…" />
			</div>

			<div className={s.topbarRight}>
				<button className={s.btn} onClick={showDemoToast} aria-label="Уведомления">
					<svg viewBox="0 0 16 16">
						<path d="M8 2a4.5 4.5 0 0 1 4.5 4.5c0 2.5.8 3.5 1.5 4H2c.7-.5 1.5-1.5 1.5-4A4.5 4.5 0 0 1 8 2z" />
						<path d="M6.5 13a1.5 1.5 0 0 0 3 0" />
					</svg>
					<span className={s.btnLabel}>Уведомления</span>
				</button>
				<button className={s.btn}>
					<svg viewBox="0 0 16 16">
						<path d="M4 6l4 4 4-4" />
					</svg>
					<span className={s.btnLabel}>Фильтр</span>
				</button>
				<button className={`${s.btn} ${s.btnAccent}`} onClick={onUpload}>
					<svg viewBox="0 0 16 16">
						<path d="M8 11V4M4 7l4 4 4-4M3 13h10" />
					</svg>
					<span className={s.btnLabel}>Загрузить</span>
				</button>
				{user && (
					<NavLink
						to="/profile"
						className={({ isActive }) =>
							`${s.avatarBtn} ${isActive ? s.avatarBtnActive : ""}`
						}
						aria-label="Профиль"
					>
						{getInitials(user.name)}
					</NavLink>
				)}
			</div>
		</header>
	);
}
