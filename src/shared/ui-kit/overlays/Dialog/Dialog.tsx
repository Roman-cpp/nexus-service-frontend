import {
	type CSSProperties,
	createContext,
	type ReactNode,
	useCallback,
	useContext,
	useEffect,
	useId,
	useMemo,
	useRef,
	useState,
} from "react";
import { createPortal } from "react-dom";
import s from "./Dialog.module.css";

/*
 * Составной компонент в стиле Radix-примитивов.
 *
 * Реализовано: portal, закрытие по Escape и клику по подложке, focus trap
 * с возвратом фокуса на прежний элемент, блокировка скролла body,
 * role/aria-modal/aria-labelledby.
 *
 * НЕ реализовано осознанно: анимация выхода (закрытое окно размонтируется)
 * и `inert` на фоне — фон остаётся в дереве доступности, Tab за пределы окна
 * не уходит, но курсор скринридера туда добраться может.
 */

/* ------------------------------------------------------------------ */
/* Context                                                             */
/* ------------------------------------------------------------------ */

interface DialogContextValue {
	close: () => void;
	/** id заголовка: Title вешает его на себя, Root — в `aria-labelledby` */
	titleId: string;
	/** Title сообщает о себе, чтобы Root не ссылался на несуществующий id */
	setHasTitle: (present: boolean) => void;
}

const DialogContext = createContext<DialogContextValue | null>(null);

function useDialogCtx(part: string): DialogContextValue {
	const ctx = useContext(DialogContext);
	if (!ctx) {
		throw new Error(
			`<Dialog.${part}> должен использоваться внутри <Dialog.Root>`,
		);
	}
	return ctx;
}

const cx = (...parts: (string | undefined | false)[]) =>
	parts.filter(Boolean).join(" ");

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/* ------------------------------------------------------------------ */
/* Части                                                               */
/* ------------------------------------------------------------------ */

interface RootProps {
	open: boolean;
	onOpenChange: (open: boolean) => void;
	/** Максимальная ширина окна в px, по умолчанию 560 */
	width?: number;
	/** `alertdialog` — для окон, требующих решения; по умолчанию `dialog` */
	role?: "dialog" | "alertdialog";
	/** Подпись подложки для скринридера, по умолчанию «Закрыть» */
	closeLabel?: string;
	children: ReactNode;
	className?: string;
}

function Root({
	open,
	onOpenChange,
	width,
	role = "dialog",
	closeLabel = "Закрыть",
	children,
	className,
}: RootProps) {
	const titleId = useId();
	const boxRef = useRef<HTMLDivElement>(null);
	const [hasTitle, setHasTitle] = useState(false);

	/*
	 * onOpenChange держим в ref, чтобы эффект зависел только от `open`. Иначе
	 * инлайновый колбэк вида `onOpenChange={() => setPending(null)}` пересоздавался
	 * бы на каждом рендере родителя, а вместе с ним заново отрабатывал бы эффект —
	 * то есть фокус каждый раз перескакивал бы на первый элемент окна.
	 */
	const onOpenChangeRef = useRef(onOpenChange);

	useEffect(() => {
		onOpenChangeRef.current = onOpenChange;
	});

	const close = useCallback(() => onOpenChangeRef.current(false), []);

	const ctx = useMemo<DialogContextValue>(
		() => ({ close, titleId, setHasTitle }),
		[close, titleId],
	);

	useEffect(() => {
		if (!open) return;

		const restoreFocusTo = document.activeElement as HTMLElement | null;
		const restoreOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";

		function focusables(): HTMLElement[] {
			if (!boxRef.current) return [];
			return Array.from(
				boxRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
			).filter((element) => element.offsetParent !== null);
		}

		const initial = focusables()[0];
		if (initial) initial.focus();
		else boxRef.current?.focus();

		function handleKeyDown(e: KeyboardEvent) {
			if (e.key === "Escape") {
				close();
				return;
			}
			if (e.key !== "Tab") return;

			const items = focusables();
			if (items.length === 0) {
				e.preventDefault();
				return;
			}

			const first = items[0];
			const last = items[items.length - 1];
			const active = document.activeElement;
			const inside = boxRef.current?.contains(active) ?? false;

			if (e.shiftKey && (active === first || !inside)) {
				e.preventDefault();
				last.focus();
			} else if (!e.shiftKey && (active === last || !inside)) {
				e.preventDefault();
				first.focus();
			}
		}

		window.addEventListener("keydown", handleKeyDown);
		return () => {
			window.removeEventListener("keydown", handleKeyDown);
			document.body.style.overflow = restoreOverflow;
			restoreFocusTo?.focus();
		};
	}, [open, close]);

	if (!open) return null;

	const boxStyle = width
		? ({ "--dialog-width": `${width}px` } as CSSProperties)
		: undefined;

	return createPortal(
		<DialogContext.Provider value={ctx}>
			<div className={s.overlay}>
				<button
					type="button"
					className={s.backdrop}
					aria-label={closeLabel}
					onClick={close}
				/>
				{/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: role приходит
				    пропом, поэтому правило не видит, что это dialog/alertdialog —
				    а для них aria-modal валиден по ARIA 1.2. */}
				<div
					ref={boxRef}
					className={cx(s.box, className)}
					style={boxStyle}
					role={role}
					aria-modal="true"
					aria-labelledby={hasTitle ? titleId : undefined}
					tabIndex={-1}
				>
					{children}
				</div>
			</div>
		</DialogContext.Provider>,
		document.body,
	);
}

interface PartProps {
	children?: ReactNode;
	className?: string;
}

/** Шапка — grid `1fr auto`: слева Title/Subtitle, справа Close */
function Header({ children, className }: PartProps) {
	useDialogCtx("Header");
	return <div className={cx(s.header, className)}>{children}</div>;
}

/** Заголовок — левая колонка, первая строка; даёт окну доступное имя */
function Title({ children, className }: PartProps) {
	const { titleId, setHasTitle } = useDialogCtx("Title");

	useEffect(() => {
		setHasTitle(true);
		return () => setHasTitle(false);
	}, [setHasTitle]);

	return (
		<h2 id={titleId} className={cx(s.title, className)}>
			{children}
		</h2>
	);
}

/** Подзаголовок — левая колонка, вторая строка */
function Subtitle({ children, className }: PartProps) {
	useDialogCtx("Subtitle");
	return <p className={cx(s.subtitle, className)}>{children}</p>;
}

interface CloseProps {
	/** Подпись для скринридера, по умолчанию «Закрыть» */
	label?: string;
	className?: string;
}

/** Кнопка закрытия — правая колонка, закрывает окно через контекст */
function Close({ label = "Закрыть", className }: CloseProps) {
	const { close } = useDialogCtx("Close");
	return (
		<button
			type="button"
			className={cx(s.closeBtn, className)}
			aria-label={label}
			onClick={close}
		>
			<CloseIcon />
		</button>
	);
}

/** Тело — прокручиваемая область; внутренние отступы задаёт содержимое */
function Body({ children, className }: PartProps) {
	useDialogCtx("Body");
	return <div className={cx(s.body, className)}>{children}</div>;
}

/** Футер — полоса действий с разделителем сверху */
function Footer({ children, className }: PartProps) {
	useDialogCtx("Footer");
	return <div className={cx(s.footer, className)}>{children}</div>;
}

/* ------------------------------------------------------------------ */
/* Слоты действий                                                      */
/* ------------------------------------------------------------------ */

/*
 * Кнопки футера — части неймспейса, а не внешний Button: футер модалки должен
 * выглядеть одинаково во всех окнах, а не наследовать вариант, выбранный на
 * месте вызова. Каждая разливает `...rest`, поэтому disabled, autoFocus,
 * form и aria-* работают без объявления.
 */
type BtnProps = React.ButtonHTMLAttributes<HTMLButtonElement>;

/** Главное действие футера — залитая акцентом кнопка */
function BtnPrimary({ className, ...rest }: BtnProps) {
	return (
		<button
			type="button"
			className={cx(s.btnBase, s.btnPrimary, className)}
			{...rest}
		/>
	);
}

/** Отказ от действия — кнопка с рамкой без заливки */
function BtnCancel({ className, ...rest }: BtnProps) {
	return (
		<button
			type="button"
			className={cx(s.btnBase, s.btnCancel, className)}
			{...rest}
		/>
	);
}

/** Разрушающее действие — залитая красным кнопка */
function BtnDanger({ className, ...rest }: BtnProps) {
	return (
		<button
			type="button"
			className={cx(s.btnBase, s.btnDanger, className)}
			{...rest}
		/>
	);
}

/* ------------------------------------------------------------------ */
/* Icons                                                               */
/* ------------------------------------------------------------------ */

function CloseIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M4 4l8 8M12 4l-8 8" />
		</svg>
	);
}

/* ------------------------------------------------------------------ */
/* Публичный API                                                       */
/* ------------------------------------------------------------------ */

export const Dialog = {
	Root,
	Header,
	Title,
	Subtitle,
	Close,
	Body,
	Footer,
	BtnCancel,
	BtnPrimary,
	BtnDanger,
};
