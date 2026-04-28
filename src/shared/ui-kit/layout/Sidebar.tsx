import { NavLink } from "react-router";
import s from "./Sidebar.module.css";

const NAV_MAIN = [
	{
		path: "/files",
		label: "Файлы",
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
		label: "Буфер обмена",
		icon: (
			<svg viewBox="0 0 16 16">
				<circle cx="8" cy="8" r="6" />
				<path d="M8 5v3l2 2" />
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
						className={({ isActive }) =>
							`${s.navItem} ${isActive ? s.navItemActive : ""}`
						}
						style={{ textDecoration: "none" }}
					>
						{item.icon}
						{item.label}
					</NavLink>
				))}
			</div>

			{/* <div className={s.navGroup}>
				<div className={s.navGroupLabel}>Доступ</div>
				{NAV_ACCESS.map((item) => (
					<NavLink
						key={item.path}
						to={item.path}
						className={({ isActive }) =>
							`${s.navItem} ${isActive ? s.navItemActive : ""}`
						}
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
						className={({ isActive }) =>
							`${s.navItem} ${isActive ? s.navItemActive : ""}`
						}
						style={{ textDecoration: "none" }}
					>
						{item.icon}
						{item.label}
					</NavLink>
				))}
			</div> */}

			{/* <div className={s.footer}>
				<div className={s.storageLabel}>Хранилище</div>
				<div className={s.storageBar}>
					<div className={s.storageFill} />
				</div>
				<div className={s.storageInfo}>4.2 ГБ / 10 ГБ</div>
			</div> */}
		</>
	);
}
