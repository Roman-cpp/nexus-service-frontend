import s from "./BottomNav.module.css";

interface Props {
	activeNav: string;
	onNavChange: (id: string) => void;
	onUpload: () => void;
}

export function BottomNav({ activeNav, onNavChange, onUpload }: Props) {
	return (
		<nav className={s.nav}>
			<div
				className={`${s.item} ${activeNav === "all-files" ? s.itemActive : ""}`}
				onClick={() => onNavChange("all-files")}
			>
				<svg viewBox="0 0 16 16">
					<rect x="2" y="2" width="5" height="5" rx="1" />
					<rect x="9" y="2" width="5" height="5" rx="1" />
					<rect x="2" y="9" width="5" height="5" rx="1" />
					<rect x="9" y="9" width="5" height="5" rx="1" />
				</svg>
				Файлы
			</div>

			<div
				className={`${s.item} ${activeNav === "recent" ? s.itemActive : ""}`}
				onClick={() => onNavChange("recent")}
			>
				<svg viewBox="0 0 16 16">
					<circle cx="8" cy="8" r="6" />
					<path d="M8 5v3l2 2" />
				</svg>
				Недавние
			</div>

			<div className={s.uploadItem}>
				<div className={s.fab} onClick={onUpload}>
					<svg viewBox="0 0 16 16">
						<path d="M8 3v10M3 8h10" />
					</svg>
				</div>
				<span className={s.fabLabel}>Загрузить</span>
			</div>

			<div
				className={`${s.item} ${activeNav === "sent" ? s.itemActive : ""}`}
				onClick={() => onNavChange("sent")}
			>
				<svg viewBox="0 0 16 16">
					<path d="M2 4h12v9a1 1 0 01-1 1H3a1 1 0 01-1-1V4z" />
					<path d="M5 4V3a1 1 0 011-1h4a1 1 0 011 1v1" />
				</svg>
				Отправлено
			</div>

			<div
				className={`${s.item} ${activeNav === "profile" ? s.itemActive : ""}`}
				onClick={() => onNavChange("profile")}
			>
				<svg viewBox="0 0 16 16">
					<circle cx="8" cy="6" r="3" />
					<path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" />
				</svg>
				Профиль
			</div>
		</nav>
	);
}
