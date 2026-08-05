import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import s from "./ContextMenu.module.css";

export interface ContextMenuItem {
	label: string;
	onSelect: () => void;
	icon?: React.ReactNode;
	danger?: boolean;
}

/** Точка вызова меню — координаты курсора или касания. */
export interface ContextMenuAnchor {
	x: number;
	y: number;
}

interface Props {
	open: boolean;
	anchor: ContextMenuAnchor | null;
	items: ContextMenuItem[];
	/** Читается скринридером как имя меню: обычно имя файла или каталога. */
	label?: string;
	onClose: () => void;
}

/** Отступ от края окна, чтобы меню не прилипало к границе. */
const VIEWPORT_GAP = 8;

/** Меню по правому клику или касанию — от точки указателя. */
export function anchorFromPointer(e: {
	clientX: number;
	clientY: number;
}): ContextMenuAnchor {
	return { x: e.clientX, y: e.clientY };
}

/** Меню по кнопке — выпадает под ней. */
export function anchorFromElement(element: HTMLElement): ContextMenuAnchor {
	const rect = element.getBoundingClientRect();
	return { x: rect.left, y: rect.bottom + 4 };
}

export function ContextMenu({ open, anchor, items, label, onClose }: Props) {
	const menuRef = useRef<HTMLDivElement>(null);
	const [position, setPosition] = useState<ContextMenuAnchor | null>(anchor);

	const onCloseRef = useRef(onClose);
	useEffect(() => {
		onCloseRef.current = onClose;
	});

	/*
	 * Позиция считается после отрисовки: до неё неизвестны размеры меню, а
	 * без них его нельзя отразить у правого/нижнего края окна. useLayoutEffect,
	 * а не useEffect — иначе кадр с меню за границей экрана успел бы мигнуть.
	 */
	useLayoutEffect(() => {
		if (!open || !anchor) return;

		const menu = menuRef.current;
		if (!menu) return;

		const { width, height } = menu.getBoundingClientRect();
		const maxX = window.innerWidth - width - VIEWPORT_GAP;
		const maxY = window.innerHeight - height - VIEWPORT_GAP;

		setPosition({
			x: Math.max(VIEWPORT_GAP, Math.min(anchor.x, maxX)),
			y: Math.max(VIEWPORT_GAP, Math.min(anchor.y, maxY)),
		});
	}, [open, anchor]);

	useEffect(() => {
		if (!open) return;

		menuRef.current?.querySelector("button")?.focus();

		function handleKeyDown(e: KeyboardEvent) {
			if (e.key === "Escape") {
				onCloseRef.current();
				return;
			}
			if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return;

			const buttons = Array.from(
				menuRef.current?.querySelectorAll("button") ?? [],
			);
			if (buttons.length === 0) return;

			e.preventDefault();
			const current = buttons.indexOf(
				document.activeElement as HTMLButtonElement,
			);
			const shift = e.key === "ArrowDown" ? 1 : -1;
			const next = (current + shift + buttons.length) % buttons.length;
			buttons[next].focus();
		}

		function handlePointerDown(e: PointerEvent) {
			if (menuRef.current?.contains(e.target as Node)) return;
			onCloseRef.current();
		}

		// прокрутка и смена размеров окна увели бы меню от своей карточки,
		// поэтому проще закрыть, чем пересчитывать позицию
		function handleViewportChange() {
			onCloseRef.current();
		}

		window.addEventListener("keydown", handleKeyDown);
		window.addEventListener("pointerdown", handlePointerDown, true);
		window.addEventListener("scroll", handleViewportChange, true);
		window.addEventListener("resize", handleViewportChange);

		return () => {
			window.removeEventListener("keydown", handleKeyDown);
			window.removeEventListener("pointerdown", handlePointerDown, true);
			window.removeEventListener("scroll", handleViewportChange, true);
			window.removeEventListener("resize", handleViewportChange);
		};
	}, [open]);

	if (!open || !anchor) return null;

	// до замера меню рисуется в точке вызова: с ней же оно и останется,
	// если у края окна места хватает
	const point = position ?? anchor;

	return createPortal(
		<div
			ref={menuRef}
			className={s.menu}
			style={{ left: point.x, top: point.y }}
			role="menu"
			aria-label={label}
		>
			{items.map((item) => (
				<button
					key={item.label}
					type="button"
					role="menuitem"
					className={`${s.item} ${item.danger ? s.itemDanger : ""}`}
					onClick={() => {
						onClose();
						item.onSelect();
					}}
				>
					{item.icon && <span className={s.icon}>{item.icon}</span>}
					{item.label}
				</button>
			))}
		</div>,
		document.body,
	);
}
