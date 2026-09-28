import { Link, NavLink, Outlet } from "react-router";
import { selectIsModerator, useSessionStore } from "@/core/auth";
import { NAV_ADMIN, NAV_PROFILE, type NavItem } from "../model/nav";
import { Logo, NavGroup } from "../Sidebar";
import s from "./AccountLayout.module.css";

/*
 * Раскладка профиля и того, что открывается только из него (админка).
 * Разделов приложения здесь нет: вместо них — ссылка обратно и своё меню.
 * На широком экране меню — боковая панель, на узком — вкладки под шапкой;
 * вкладки прячутся, когда пункт всего один (у обычного пользователя).
 */

export function AccountLayout() {
	const isModerator = useSessionStore(selectIsModerator);
	const tabs = isModerator ? [NAV_PROFILE, ...NAV_ADMIN] : [NAV_PROFILE];

	return (
		<div className={s.page}>
			<aside className={s.sidebar}>
				<Logo />
				<BackLink className={s.backSide} />
				<NavGroup label="Аккаунт" items={[NAV_PROFILE]} />
				{isModerator && (
					<NavGroup label="Администрирование" items={NAV_ADMIN} />
				)}
			</aside>

			<div className={s.main}>
				<header className={s.topbar}>
					<BackLink className={s.backTop} />
				</header>

				{tabs.length > 1 && (
					<nav className={s.tabs} aria-label="Разделы профиля">
						{tabs.map((item) => (
							<Tab key={item.path} item={item} />
						))}
					</nav>
				)}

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
			to={item.path}
			end={item.end}
			className={({ isActive }) => `${s.tab} ${isActive ? s.tabActive : ""}`}
		>
			{item.icon}
			{item.label}
		</NavLink>
	);
}
