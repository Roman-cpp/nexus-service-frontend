import { NavLink } from "react-router";
import s from "./Sidebar.module.css";

const NAV_MAIN = [
	{
		path: "/files",
		label: "Все файлы",
		icon: (
			<svg viewBox="0 0 16 16">
				<rect x="2" y="2" width="5" height="5" rx="1" />
				<rect x="9" y="2" width="5" height="5" rx="1" />
				<rect x="2" y="9" width="5" height="5" rx="1" />
				<rect x="9" y="9" width="5" height="5" rx="1" />
			</svg>
		),
	},
	{
		path: "/recent",
		label: "Недавние",
		icon: (
			<svg viewBox="0 0 16 16">
				<circle cx="8" cy="8" r="6" />
				<path d="M8 5v3l2 2" />
			</svg>
		),
	},
	{
		path: "/starred",
		label: "Избранное",
		icon: (
			<svg viewBox="0 0 16 16">
				<path d="M8 2l1.5 3.5L13 6.5l-2.5 2.5.5 3.5L8 11l-3 1.5.5-3.5L3 6.5l3.5-1z" />
			</svg>
		),
	},
];

const NAV_ACCESS = [
	{
		path: "/sent",
		label: "Отправленные",
		icon: (
			<svg viewBox="0 0 16 16">
				<path d="M2 4h12v9a1 1 0 01-1 1H3a1 1 0 01-1-1V4z" />
				<path d="M5 4V3a1 1 0 011-1h4a1 1 0 011 1v1" />
			</svg>
		),
	},
	{
		path: "/received",
		label: "Полученные",
		icon: (
			<svg viewBox="0 0 16 16">
				<path d="M2 8l4 4 8-8" />
			</svg>
		),
	},
	{
		path: "/shared",
		label: "Общий доступ",
		icon: (
			<svg viewBox="0 0 16 16">
				<circle cx="8" cy="6" r="3" />
				<path d="M2 14c0-3.3 2.7-6 6-6s6 2.7 6 6" />
			</svg>
		),
	},
];

const NAV_EXTRA = [
	{
		path: "/messages",
		label: "Сообщения",
		icon: (
			<svg viewBox="0 0 16 16">
				<path d="M2 3h12a1 1 0 011 1v7a1 1 0 01-1 1H5l-3 2V4a1 1 0 011-1z" />
			</svg>
		),
	},
];

export function SidebarContent() {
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
						className={({ isActive }) => `${s.navItem} ${isActive ? s.navItemActive : ""}`}
						style={{ textDecoration: "none" }}
					>
						{item.icon}
						{item.label}
					</NavLink>
				))}
			</div>

			<div className={s.navGroup}>
				<div className={s.navGroupLabel}>Доступ</div>
				{NAV_ACCESS.map((item) => (
					<NavLink
						key={item.path}
						to={item.path}
						className={({ isActive }) => `${s.navItem} ${isActive ? s.navItemActive : ""}`}
						style={{ textDecoration: "none" }}
					>
						{item.icon}
						{item.label}
					</NavLink>
				))}
			</div>

			<div className={s.navGroup}>
				<div className={s.navGroupLabel}>Прочее</div>
				{NAV_EXTRA.map((item) => (
					<NavLink
						key={item.path}
						to={item.path}
						className={({ isActive }) => `${s.navItem} ${isActive ? s.navItemActive : ""}`}
						style={{ textDecoration: "none" }}
					>
						{item.icon}
						{item.label}
					</NavLink>
				))}
			</div>

			<div className={s.footer}>
				<div className={s.storageLabel}>Хранилище</div>
				<div className={s.storageBar}>
					<div className={s.storageFill} />
				</div>
				<div className={s.storageInfo}>4.2 ГБ / 10 ГБ</div>
			</div>
		</>
	);
}
