import s from "./Topbar.module.css";

interface Props {
	onMenuClick: () => void;
	onUpload: () => void;
}

export function Topbar({ onMenuClick, onUpload }: Props) {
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
			</div>
		</header>
	);
}
