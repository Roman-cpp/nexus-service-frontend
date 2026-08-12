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
					<svg viewBox="0 0 16 16">
						<path d="M3 13V6l5-4 5 4v7H3z" />
						<path d="M6 13V9h4v4" />
					</svg>
				</div>
				<span className={s.logoName}>Fileshare</span>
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
