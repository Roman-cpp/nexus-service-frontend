import { NavLink } from "react-router";
import { NAV_MAIN } from "../model/nav";
import s from "./Sidebar.module.css";

type SidebarContentProps = {
	/** Вызывается после перехода по ссылке — в мобильном drawer'е закрывает панель. */
	onNavigate?: () => void;
};

export function SidebarContent({ onNavigate }: SidebarContentProps) {
	return (
		<>
			<div className={s.logo}>
				<div className={s.logoMark}>
					<svg viewBox="0 0 16 16" aria-hidden="true">
						<path d="M2.8 13.5V2.5l10.4 11V2.5" />
						<circle cx="2.8" cy="2.5" r="1.9" />
						<circle cx="2.8" cy="13.5" r="1.9" />
						<circle cx="13.2" cy="2.5" r="1.9" />
						<circle cx="13.2" cy="13.5" r="1.9" />
					</svg>
				</div>
				<span className={s.logoName}>Nexus</span>
			</div>

			<div className={s.navGroup}>
				<div className={s.navGroupLabel}>Основное</div>
				{NAV_MAIN.map((item) => (
					<NavLink
						key={item.path}
						to={item.path}
						className={({ isActive }) =>
							`${s.navItem} ${isActive ? s.navItemActive : ""}`
						}
						style={{ textDecoration: "none" }}
						onClick={onNavigate}
					>
						{item.icon}
						{item.label}
					</NavLink>
				))}
			</div>
		</>
	);
}
