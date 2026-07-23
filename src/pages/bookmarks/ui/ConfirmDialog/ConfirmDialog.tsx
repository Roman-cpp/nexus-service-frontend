import { useEffect } from "react";
import s from "./ConfirmDialog.module.css";

interface Props {
	open: boolean;
	title: string;
	description?: string;
	confirmLabel?: string;
	cancelLabel?: string;
	onConfirm: () => void;
	onCancel: () => void;
}

export function ConfirmDialog({
	open,
	title,
	description,
	confirmLabel = "Удалить",
	cancelLabel = "Отмена",
	onConfirm,
	onCancel,
}: Props) {
	useEffect(() => {
		if (!open) return;

		function handleKeyDown(e: KeyboardEvent) {
			if (e.key === "Escape") onCancel();
		}

		window.addEventListener("keydown", handleKeyDown);
		return () => window.removeEventListener("keydown", handleKeyDown);
	}, [open, onCancel]);

	if (!open) return null;

	return (
		<div className={s.overlay}>
			<button
				type="button"
				className={s.backdrop}
				aria-label={cancelLabel}
				onClick={onCancel}
			/>
			<div
				className={s.dialog}
				role="alertdialog"
				aria-modal="true"
				aria-labelledby="confirm-dialog-title"
			>
				<div id="confirm-dialog-title" className={s.title}>
					{title}
				</div>
				{description && <div className={s.description}>{description}</div>}
				<div className={s.actions}>
					<button type="button" className={s.cancelBtn} onClick={onCancel}>
						{cancelLabel}
					</button>
					<button type="button" className={s.confirmBtn} onClick={onConfirm}>
						{confirmLabel}
					</button>
				</div>
			</div>
		</div>
	);
}
