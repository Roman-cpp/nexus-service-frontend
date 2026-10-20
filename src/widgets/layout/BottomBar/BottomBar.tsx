import { useEffect, useState } from "react";
import { NavLink, useLocation } from "react-router";
import {
	NAV_BOTTOM_BAR,
	NAV_MORE,
	NAV_MORE_IN_PROGRESS,
	NAV_MORE_READY,
	NAV_PROFILE,
	type NavItem,
} from "../model/nav";
import s from "./BottomBar.module.css";

/*
 * Нижняя панель телефона: пять слотов, слева направо — три раздела, «Ещё»
 * и профиль. Видима только на узком экране (см. медиазапрос в CSS), на
 * планшете и десктопе навигация остаётся в боковой панели и drawer'е.
 *
 * Разделы, не поместившиеся в панель, живут за кнопкой «Ещё»: она открывает
 * шторку со всем остальным из NAV_MORE — теми же группами, что в боковой
 * панели: сначала готовые разделы, ниже «В работе».
 */

export function BottomBar() {
	const [moreOpen, setMoreOpen] = useState(false);
	const { pathname } = useLocation();

	// Кнопка «Ещё» подсвечивается, когда открыт раздел из-под неё: иначе на
	// закладках или задачах панель выглядит так, будто активного раздела нет.
	// Пути кодируются, а не pathname декодируется: в «/сlipboard» кириллическая
	// буква, и браузер отдаёт этот путь процентно-закодированным.
	// Вложенные страницы (/events/:id) тоже считаются: это всё ещё раздел.
	const moreActive = NAV_MORE.some((item) => {
		const path = encodeURI(item.path);
		return pathname === path || pathname.startsWith(`${path}/`);
	});

	const linkClass = ({ isActive }: { isActive: boolean }) =>
		`${s.item} ${isActive ? s.itemActive : ""}`;

	return (
		<>
			<nav className={s.bar} aria-label="Основная навигация">
				{NAV_BOTTOM_BAR.map((item) => (
					<NavLink key={item.path} to={item.path} className={linkClass}>
						{item.icon}
						<span className={s.label}>{item.label}</span>
					</NavLink>
				))}

				<button
					type="button"
					className={`${s.item} ${moreActive ? s.itemActive : ""}`}
					aria-haspopup="dialog"
					aria-expanded={moreOpen}
					onClick={() => setMoreOpen(true)}
				>
					<svg viewBox="0 0 16 16" className={s.dots} aria-hidden="true">
						<circle cx="3.2" cy="8" r="1.3" />
						<circle cx="8" cy="8" r="1.3" />
						<circle cx="12.8" cy="8" r="1.3" />
					</svg>
					<span className={s.label}>Ещё</span>
				</button>

				<NavLink to={NAV_PROFILE.path} className={linkClass}>
					{NAV_PROFILE.icon}
					<span className={s.label}>{NAV_PROFILE.label}</span>
				</NavLink>
			</nav>

			<MoreSheet open={moreOpen} onClose={() => setMoreOpen(false)} />
		</>
	);
}

interface MoreSheetProps {
	open: boolean;
	onClose: () => void;
}

/** Шторка со всеми разделами, не влезшими в панель. */
function MoreSheet({ open, onClose }: MoreSheetProps) {
	useEffect(() => {
		if (!open) return;

		function handleKeyDown(e: KeyboardEvent) {
			if (e.key === "Escape") onClose();
		}

		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [open, onClose]);

	if (!open) return null;

	return (
		<div className={s.sheetOverlay}>
			<button
				type="button"
				className={s.sheetBackdrop}
				aria-label="Закрыть"
				onClick={onClose}
			/>
			<div className={s.sheet} role="dialog" aria-modal="true" aria-label="Ещё">
				<div className={s.grabber} />
				{NAV_MORE_READY.map((item) => (
					<SheetItem key={item.path} item={item} onClose={onClose} />
				))}

				{NAV_MORE_IN_PROGRESS.length > 0 && (
					<>
						<div className={s.sheetGroupLabel}>В работе</div>
						<div className={s.sheetGroupHint}>Разделы ещё дорабатываются</div>
						{NAV_MORE_IN_PROGRESS.map((item) => (
							<SheetItem key={item.path} item={item} onClose={onClose} />
						))}
					</>
				)}
			</div>
		</div>
	);
}

function SheetItem({ item, onClose }: { item: NavItem; onClose: () => void }) {
	return (
		<NavLink
			to={item.path}
			className={({ isActive }) =>
				`${s.sheetItem} ${isActive ? s.sheetItemActive : ""}`
			}
			onClick={onClose}
		>
			{item.icon}
			{item.label}
		</NavLink>
	);
}
