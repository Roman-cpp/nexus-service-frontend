import { Modal } from "../Modal";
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
		<Modal
			open={open}
			title={title}
			size="sm"
			role="alertdialog"
			closeLabel={cancelLabel}
			onClose={onCancel}
			footer={
				<>
					<button type="button" className={s.cancelBtn} onClick={onCancel}>
						{cancelLabel}
					</button>
					<button type="button" className={s.confirmBtn} onClick={onConfirm}>
						{confirmLabel}
					</button>
				</>
			}
		>
			{description && <p className={s.description}>{description}</p>}
		</Modal>
	);
}
