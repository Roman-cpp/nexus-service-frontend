import {
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useLayoutEffect,
	useMemo,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import s from "./ContextMenu.module.css";
import type { ContextMenuAnchor } from "./lib/anchor";

/*
 * Составной компонент в стиле Radix-примитивов.
 *
 * Реализовано: portal, позиционирование от точки вызова с отражением у краёв
 * окна, закрытие по Escape, клику мимо, прокрутке и ресайзу, стрелки вверх/вниз
 * по пунктам, role="menu"/"menuitem".
 *
 * НЕ реализовано осознанно: подменю, типизация вводом первых букв,
 * анимация выхода (закрытое меню размонтируется), возврат фокуса на элемент,
 * который меню открыл.
 */

/* ------------------------------------------------------------------ */
/* Context                                                             */
/* ------------------------------------------------------------------ */

interface ContextMenuContextValue {
	close: () => void;
}

const ContextMenuContext = createContext<ContextMenuContextValue | null>(null);

function useContextMenuCtx(part: string): ContextMenuContextValue {
	const ctx = useContext(ContextMenuContext);
	if (!ctx) {
		throw new Error(
			`<ContextMenu.${part}> должен использоваться внутри <ContextMenu.Root>`,
		);
	}
	return ctx;
}

const cx = (...parts: (string | undefined | false)[]) =>
	parts.filter(Boolean).join(" ");

/** Отступ от края окна, чтобы меню не прилипало к границе. */
const VIEWPORT_GAP = 8;

/* ------------------------------------------------------------------ */
/* Части                                                               */
/* ------------------------------------------------------------------ */

interface RootProps {
	open: boolean;
	/** Точка вызова: курсор или кнопка. `null` — показывать неоткуда */
	anchor: ContextMenuAnchor | null;
	onOpenChange: (open: boolean) => void;
	/** Читается скринридером как имя меню: обычно имя файла или каталога */
	label?: string;
	children: ReactNode;
	className?: string;
}

function Root({
	open,
	anchor,
	onOpenChange,
	label,
	children,
	className,
}: RootProps) {
	const menuRef = useRef<HTMLDivElement>(null);
	const [position, setPosition] = useState<ContextMenuAnchor | null>(anchor);

	/*
	 * onOpenChange держим в ref, чтобы эффект зависел только от `open`: иначе
	 * инлайновый колбэк пересоздавался бы на каждом рендере родителя и вместе
	 * с ним переподписывались бы слушатели окна.
	 */
	const onOpenChangeRef = useRef(onOpenChange);

	useEffect(() => {
		onOpenChangeRef.current = onOpenChange;
	});

	const close = useCallback(() => onOpenChangeRef.current(false), []);

	const ctx = useMemo<ContextMenuContextValue>(() => ({ close }), [close]);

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
				close();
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
			close();
		}

		// прокрутка и смена размеров окна увели бы меню от своей карточки,
		// поэтому проще закрыть, чем пересчитывать позицию
		function handleViewportChange() {
			close();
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
	}, [open, close]);

	if (!open || !anchor) return null;

	// до замера меню рисуется в точке вызова: с ней же оно и останется,
	// если у края окна места хватает
	const point = position ?? anchor;

	return createPortal(
		<ContextMenuContext.Provider value={ctx}>
			<div
				ref={menuRef}
				className={cx(s.menu, className)}
				style={{ left: point.x, top: point.y }}
				role="menu"
				aria-label={label}
			>
				{children}
			</div>
		</ContextMenuContext.Provider>,
		document.body,
	);
}

interface ItemProps
	extends Omit<React.ButtonHTMLAttributes<HTMLButtonElement>, "onClick"> {
	/** Иконка слева от подписи */
	icon?: ReactNode;
	/** Разрушающее действие — подпись и иконка красным */
	danger?: boolean;
	/** Выбор пункта. Меню закрывается до вызова — окно, открытое отсюда,
	 *  не должно делить экран с уже ненужным меню. */
	onSelect: () => void;
}

/** Пункт меню — строка `иконка + подпись`, растянутая на ширину меню */
function Item({
	icon,
	danger,
	onSelect,
	className,
	children,
	...rest
}: ItemProps) {
	const { close } = useContextMenuCtx("Item");

	return (
		<button
			type="button"
			role="menuitem"
			className={cx(s.item, danger && s.itemDanger, className)}
			{...rest}
			onClick={() => {
				close();
				onSelect();
			}}
		>
			{icon && <span className={s.icon}>{icon}</span>}
			{children}
		</button>
	);
}

/* ------------------------------------------------------------------ */
/* Публичный API                                                       */
/* ------------------------------------------------------------------ */

export const ContextMenu = {
	Root,
	Item,
};
