import { useEffect, useId, useRef } from "react";
import { createPortal } from "react-dom";
import s from "./Modal.module.css";

const FOCUSABLE =
	'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

type ModalSize = "sm" | "md" | "lg";

const SIZE_CLASS: Record<ModalSize, string> = {
	sm: s.sizeSm,
	md: s.sizeMd,
	lg: s.sizeLg,
};

interface Props {
	open: boolean;
	title: string;
	size?: ModalSize;
	closeLabel?: string;
	role?: "dialog" | "alertdialog";
	children: React.ReactNode;
	footer?: React.ReactNode;
	onClose: () => void;
}

export function Modal({
	open,
	title,
	size = "md",
	closeLabel = "Закрыть",
	role = "dialog",
	children,
	footer,
	onClose,
}: Props) {
	const titleId = useId();
	const dialogRef = useRef<HTMLDivElement>(null);

	/*
	 * onClose держим в ref, чтобы эффект зависел только от `open`. Иначе
	 * инлайновый колбэк вида `onClose={() => setPending(null)}` пересоздавался бы
	 * на каждом рендере родителя, а вместе с ним заново отрабатывал бы эффект —
	 * то есть фокус каждый раз перескакивал бы на первый элемент окна.
	 */
	const onCloseRef = useRef(onClose);

	useEffect(() => {
		onCloseRef.current = onClose;
	});

	useEffect(() => {
		if (!open) return;

		const restoreFocusTo = document.activeElement as HTMLElement | null;
		const restoreOverflow = document.body.style.overflow;
		document.body.style.overflow = "hidden";

		function focusables(): HTMLElement[] {
			if (!dialogRef.current) return [];
			return Array.from(
				dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE),
			).filter((element) => element.offsetParent !== null);
		}

		const initial = focusables()[0];
		if (initial) initial.focus();
		else dialogRef.current?.focus();

		function handleKeyDown(e: KeyboardEvent) {
			if (e.key === "Escape") {
				onCloseRef.current();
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
			const inside = dialogRef.current?.contains(active) ?? false;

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
	}, [open]);

	if (!open) return null;

	return createPortal(
		<div className={s.overlay}>
			<button
				type="button"
				className={s.backdrop}
				aria-label={closeLabel}
				onClick={onClose}
			/>
			{/* biome-ignore lint/a11y/useAriaPropsSupportedByRole: role приходит
			    пропом, поэтому правило не видит, что это dialog/alertdialog —
			    а для них aria-modal валиден по ARIA 1.2. */}
			<div
				ref={dialogRef}
				className={`${s.dialog} ${SIZE_CLASS[size]}`}
				role={role}
				aria-modal="true"
				aria-labelledby={titleId}
				tabIndex={-1}
			>
				<div className={s.header}>
					<h2 id={titleId} className={s.title}>
						{title}
					</h2>
					<button
						type="button"
						className={s.closeBtn}
						aria-label={closeLabel}
						onClick={onClose}
					>
						<svg viewBox="0 0 16 16" aria-hidden="true">
							<path d="M4 4l8 8M12 4l-8 8" />
						</svg>
					</button>
				</div>
				<div className={s.body}>{children}</div>
				{footer && <div className={s.footer}>{footer}</div>}
			</div>
		</div>,
		document.body,
	);
}
