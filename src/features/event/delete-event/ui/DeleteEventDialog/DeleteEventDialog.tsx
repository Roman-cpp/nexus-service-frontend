import { CheckboxField, Dialog } from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import type { EventItem } from "@/entities/event";
import s from "./DeleteEventDialog.module.css";

interface Props {
	/** null — окно закрыто */
	event: EventItem | null;
	isPending?: boolean;
	onConfirm: (deleteFiles: boolean) => void;
	onClose: () => void;
}

/**
 * Подтверждение удаления. Если у мероприятия есть папка в «Диске», можно
 * удалить и её — по умолчанию нет: файлы (билеты, документы) часто нужны
 * и после мероприятия.
 */
export function DeleteEventDialog({ event, ...rest }: Props) {
	if (!event) return null;
	// key: новое мероприятие — галочка снова снята
	return <Confirm key={event.id} event={event} {...rest} />;
}

function Confirm({
	event,
	isPending = false,
	onConfirm,
	onClose,
}: Omit<Props, "event"> & { event: EventItem }) {
	const [deleteFiles, setDeleteFiles] = useState(false);

	return (
		<Dialog.Root
			open
			role="alertdialog"
			onOpenChange={() => !isPending && onClose()}
			width={440}
		>
			<Dialog.Header>
				<Dialog.Title>Удалить мероприятие?</Dialog.Title>
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<p className={s.text}>
					«{event.title}» будет удалено вместе с заметкой. Отменить это нельзя.
				</p>
				{event.catalogId && (
					<CheckboxField
						label="Удалить и папку мероприятия в Диске со всеми файлами"
						checked={deleteFiles}
						onChange={(e) => setDeleteFiles(e.target.checked)}
					/>
				)}
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnDanger
					onClick={() => onConfirm(deleteFiles)}
					disabled={isPending}
				>
					Удалить
				</Dialog.BtnDanger>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
