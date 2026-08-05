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
		path: "/сlipboard",
		label: "Буфер обмена",
		icon: (
			<svg viewBox="0 0 16 16">
				<circle cx="8" cy="8" r="6" />
				<path d="M8 5v3l2 2" />
			</svg>
		),
	},
	{
		path: "/bookmarks",
		label: "Закладки",
		icon: (
			<svg viewBox="0 0 16 16">
				<path d="M4 2h8v12l-4-3-4 3V2z" />
			</svg>
		),
	},
	{
		path: "/calendar",
		label: "Календарь",
		icon: (
			<svg viewBox="0 0 16 16">
				<rect x="2" y="3" width="12" height="11" rx="1" />
				<path d="M2 6.5h12M5.5 2v2.5M10.5 2v2.5" />
			</svg>
		),
	},
	// {
	// 	path: "/notes",
	// 	label: "Заметки",
	// 	icon: (
	// 		<svg viewBox="0 0 16 16">
	// 			<path d="M3.5 2.5h6L12.5 5.5v8h-9z" />
	// 			<path d="M9.5 2.5v3h3" />
	// 			<path d="M5.5 8.5h5M5.5 11h3" />
	// 		</svg>
	// 	),
	// },
	// {
	// 	path: "/tasks",
	// 	label: "Задачи",
	// 	icon: (
	// 		<svg viewBox="0 0 16 16">
	// 			<rect x="2.5" y="2.5" width="11" height="11" rx="1.5" />
	// 			<path d="M5.5 8l1.8 1.8L11 6" />
	// 		</svg>
	// 	),
	// },
	// {
	// 	path: "/chat",
	// 	label: "Чаты",
	// 	icon: (
	// 		<svg viewBox="0 0 16 16">
	// 			<path d="M2.5 3.5h11a1 1 0 011 1v6a1 1 0 01-1 1H6l-3.5 2.5v-2.5h-.5a1 1 0 01-1-1v-6a1 1 0 011-1z" />
	// 		</svg>
	// 	),
	// },
];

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
		</>
	);
}
