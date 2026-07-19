import { NavLink } from "react-router";
import s from "./BottomNav.module.css";

interface Props {
	onUpload: () => void;
}

export function BottomNav({ onUpload }: Props) {
	const cls = ({ isActive }: { isActive: boolean }) =>
		`${s.item} ${isActive ? s.itemActive : ""}`;

	return (
		<nav className={s.nav}>
			<NavLink to="/files" className={cls} style={{ textDecoration: "none" }}>
				<svg viewBox="0 0 16 16">
					<rect x="2" y="2" width="5" height="5" rx="1" />
					<rect x="9" y="2" width="5" height="5" rx="1" />
					<rect x="2" y="9" width="5" height="5" rx="1" />
					<rect x="9" y="9" width="5" height="5" rx="1" />
				</svg>
				Файлы
			</NavLink>

			<NavLink to="/recent" className={cls} style={{ textDecoration: "none" }}>
				<svg viewBox="0 0 16 16">
					<circle cx="8" cy="8" r="6" />
					<path d="M8 5v3l2 2" />
				</svg>
				Недавние
			</NavLink>

			<div className={s.uploadItem}>
				<div className={s.fab} onClick={onUpload}>
					<svg viewBox="0 0 16 16">
						<path d="M8 3v10M3 8h10" />
					</svg>
				</div>
				<span className={s.fabLabel}>Загрузить</span>
			</div>

			<NavLink to="/sent" className={cls} style={{ textDecoration: "none" }}>
				<svg viewBox="0 0 16 16">
					<path d="M2 4h12v9a1 1 0 01-1 1H3a1 1 0 01-1-1V4z" />
					<path d="M5 4V3a1 1 0 011-1h4a1 1 0 011 1v1" />
				</svg>
				Отправлено
			</NavLink>

			<NavLink to="/profile" className={cls} style={{ textDecoration: "none" }}>
				<svg viewBox="0 0 16 16">
					<circle cx="8" cy="6" r="3" />
					<path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" />
				</svg>
				Профиль
			</NavLink>
		</nav>
	);
}
