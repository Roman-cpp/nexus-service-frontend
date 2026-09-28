import { NavLink } from "react-router";
import { NAV_IN_PROGRESS, NAV_READY, type NavItem } from "../model/nav";
import s from "./Sidebar.module.css";

type SidebarContentProps = {
	/** Вызывается после перехода по ссылке — в мобильном drawer'е закрывает панель. */
	onNavigate?: () => void;
};

export function SidebarContent({ onNavigate }: SidebarContentProps) {
	return (
		<>
			<Logo />
			<NavGroup label="Основное" items={NAV_READY} onNavigate={onNavigate} />
			<NavGroup
				label="В работе"
				hint="Разделы ещё дорабатываются"
				items={NAV_IN_PROGRESS}
				onNavigate={onNavigate}
			/>
		</>
	);
}

/** Знак и имя приложения в шапке боковой панели. */
export function Logo() {
	return (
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
	);
}

type NavGroupProps = {
	label: string;
	/** Пояснение под заголовком группы. */
	hint?: string;
	items: NavItem[];
	onNavigate?: () => void;
};

export function NavGroup({ label, hint, items, onNavigate }: NavGroupProps) {
	return (
		<div className={s.navGroup}>
			<div className={s.navGroupLabel}>{label}</div>
			{hint && <div className={s.navGroupHint}>{hint}</div>}
			{items.map((item) => (
				<NavLink
					key={item.path}
					to={item.path}
					end={item.end}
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
	);
}
