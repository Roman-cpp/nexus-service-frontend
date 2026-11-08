import { NavLink } from "react-router";
import { NAV_IN_PROGRESS, NAV_READY, type NavItem } from "../model/nav";
import s from "./Sidebar.module.css";

type SidebarContentProps = {
	/** Вызывается после перехода по ссылке — в мобильном drawer'е закрывает панель. */
	onNavigate?: () => void;
	/** Свёрнутая панель: только иконки, подписи — подсказкой при наведении. */
	collapsed?: boolean;
};

export function SidebarContent({ onNavigate, collapsed }: SidebarContentProps) {
	return (
		<>
			<Logo collapsed={collapsed} />
			<NavGroup
				label="Основное"
				items={NAV_READY}
				onNavigate={onNavigate}
				collapsed={collapsed}
			/>
			<NavGroup
				label="В работе"
				hint="Разделы ещё дорабатываются"
				items={NAV_IN_PROGRESS}
				onNavigate={onNavigate}
				collapsed={collapsed}
			/>
		</>
	);
}

/** Кнопка внизу боковой панели: свернуть до иконок и развернуть обратно. */
export function SidebarToggle({
	collapsed,
	onToggle,
}: {
	collapsed: boolean;
	onToggle: () => void;
}) {
	const label = collapsed ? "Развернуть меню" : "Свернуть меню";
	return (
		<button
			type="button"
			className={`${s.navItem} ${s.toggle} ${collapsed ? s.navItemCollapsed : ""}`}
			onClick={onToggle}
			aria-label={label}
			aria-expanded={!collapsed}
			data-label={collapsed ? label : undefined}
		>
			<svg viewBox="0 0 16 16" aria-hidden="true">
				<rect x="2" y="2.5" width="12" height="11" rx="2" />
				<path d="M6 2.5v11" />
				<path
					d={collapsed ? "M9 6.5l1.5 1.5L9 9.5" : "M10.5 6.5L9 8l1.5 1.5"}
				/>
			</svg>
			{!collapsed && <span className={s.navLabel}>Свернуть</span>}
		</button>
	);
}

/** Знак и имя приложения в шапке боковой панели. */
export function Logo({ collapsed }: { collapsed?: boolean }) {
	return (
		<div className={`${s.logo} ${collapsed ? s.logoCollapsed : ""}`}>
			<div className={s.logoMark}>
				<svg viewBox="0 0 16 16" aria-hidden="true">
					<path d="M2.8 13.5V2.5l10.4 11V2.5" />
					<circle cx="2.8" cy="2.5" r="1.9" />
					<circle cx="2.8" cy="13.5" r="1.9" />
					<circle cx="13.2" cy="2.5" r="1.9" />
					<circle cx="13.2" cy="13.5" r="1.9" />
				</svg>
			</div>
			{!collapsed && <span className={s.logoName}>Nexus</span>}
		</div>
	);
}

type NavGroupProps = {
	label: string;
	/** Пояснение под заголовком группы. */
	hint?: string;
	items: NavItem[];
	onNavigate?: () => void;
	/** Только иконки: заголовок группы — чертой, подпись пункта — подсказкой. */
	collapsed?: boolean;
};

export function NavGroup({
	label,
	hint,
	items,
	onNavigate,
	collapsed,
}: NavGroupProps) {
	return (
		<div className={`${s.navGroup} ${collapsed ? s.navGroupCollapsed : ""}`}>
			{collapsed ? (
				<div
					className={s.navGroupDivider}
					title={hint ? `${label}: ${hint}` : label}
				/>
			) : (
				<>
					<div className={s.navGroupLabel}>{label}</div>
					{hint && <div className={s.navGroupHint}>{hint}</div>}
				</>
			)}
			{items.map((item) => (
				<NavLink
					key={item.path}
					to={item.path}
					end={item.end}
					className={({ isActive }) =>
						`${s.navItem} ${isActive ? s.navItemActive : ""} ${collapsed ? s.navItemCollapsed : ""}`
					}
					style={{ textDecoration: "none" }}
					onClick={onNavigate}
					// свёрнутая: имя ссылки — из aria-label, подсказка — из data-label
					aria-label={collapsed ? item.label : undefined}
					data-label={collapsed ? item.label : undefined}
				>
					{item.icon}
					{!collapsed && <span className={s.navLabel}>{item.label}</span>}
				</NavLink>
			))}
		</div>
	);
}
