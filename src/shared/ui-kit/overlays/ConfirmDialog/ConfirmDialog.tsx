import { Dialog } from "../Dialog";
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
	return (
		<Dialog.Root
			open={open}
			onOpenChange={onCancel}
			width={360}
			role="alertdialog"
			closeLabel={cancelLabel}
		>
			<Dialog.Header>
				<Dialog.Title>{title}</Dialog.Title>
				<Dialog.Close label={cancelLabel} />
			</Dialog.Header>

			<Dialog.Body>
				{description && <p className={s.description}>{description}</p>}
			</Dialog.Body>

			<Dialog.Footer>
				<button type="button" className={s.cancelBtn} onClick={onCancel}>
					{cancelLabel}
				</button>
				<button type="button" className={s.confirmBtn} onClick={onConfirm}>
					{confirmLabel}
				</button>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
