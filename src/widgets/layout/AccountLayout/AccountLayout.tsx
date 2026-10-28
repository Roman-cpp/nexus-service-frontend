import { Link, NavLink, Outlet } from "react-router";
import { selectIsModerator, useSessionStore } from "@/core/auth";
import {
	NAV_ADMIN,
	NAV_PROFILE,
	NAV_SETTINGS,
	type NavItem,
} from "../model/nav";
import { Logo, NavGroup } from "../Sidebar";
import s from "./AccountLayout.module.css";

/*
 * Раскладка профиля и того, что открывается только из него (админка).
 * Разделов приложения здесь нет: вместо них — ссылка обратно и своё меню.
 * На широком экране меню — боковая панель, на узком — вкладки под шапкой.
 * Кроме профиля в меню — настройки каждого раздела отдельной вкладкой.
 */

export function AccountLayout() {
	const isModerator = useSessionStore(selectIsModerator);
	const tabs = [
		NAV_PROFILE,
		...NAV_SETTINGS,
		...(isModerator ? NAV_ADMIN : []),
	];

	return (
		<div className={s.page}>
			<aside className={s.sidebar}>
				<Logo />
				<BackLink className={s.backSide} />
				<div className={s.sideNav}>
					<NavGroup label="Аккаунт" items={[NAV_PROFILE]} />
					<NavGroup label="Настройки разделов" items={NAV_SETTINGS} />
					{isModerator && (
						<NavGroup label="Администрирование" items={NAV_ADMIN} />
					)}
				</div>
			</aside>

			<div className={s.main}>
				<header className={s.topbar}>
					<BackLink className={s.backTop} />
				</header>

				<nav className={s.tabs} aria-label="Разделы профиля">
					{tabs.map((item) => (
						<Tab key={item.path} item={item} />
					))}
				</nav>

				<div className={s.content}>
					<Outlet />
				</div>
			</div>
		</div>
	);
}

function BackLink({ className }: { className: string }) {
	return (
		<Link to="/" className={className}>
			<svg viewBox="0 0 16 16" aria-hidden="true">
				<path d="M10 3.5L5.5 8l4.5 4.5" />
			</svg>
			К разделам
		</Link>
	);
}

function Tab({ item }: { item: NavItem }) {
	return (
		<NavLink
			// активная вкладка — в поле зрения: их полтора десятка в одной строке
			ref={(el) => {
				if (el?.getAttribute("aria-current") === "page") {
					el.scrollIntoView({ block: "nearest", inline: "nearest" });
				}
			}}
			to={item.path}
			end={item.end}
			className={({ isActive }) => `${s.tab} ${isActive ? s.tabActive : ""}`}
		>
			{item.icon}
			{item.label}
		</NavLink>
	);
}
