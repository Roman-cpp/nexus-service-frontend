import { NavLink } from "react-router";
import { selectIsModerator, useSessionStore } from "@/core/auth";
import { NAV_ADMIN, NAV_MAIN, type NavItem } from "../model/nav";
import s from "./Sidebar.module.css";

type SidebarContentProps = {
	/** Вызывается после перехода по ссылке — в мобильном drawer'е закрывает панель. */
	onNavigate?: () => void;
};

export function SidebarContent({ onNavigate }: SidebarContentProps) {
	const isModerator = useSessionStore(selectIsModerator);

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

			<NavGroup label="Основное" items={NAV_MAIN} onNavigate={onNavigate} />
			{isModerator && (
				<NavGroup
					label="Администрирование"
					items={NAV_ADMIN}
					onNavigate={onNavigate}
				/>
			)}
		</>
	);
}

type NavGroupProps = {
	label: string;
	items: NavItem[];
	onNavigate?: () => void;
};

function NavGroup({ label, items, onNavigate }: NavGroupProps) {
	return (
		<div className={s.navGroup}>
			<div className={s.navGroupLabel}>{label}</div>
			{items.map((item) => (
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
	);
}
