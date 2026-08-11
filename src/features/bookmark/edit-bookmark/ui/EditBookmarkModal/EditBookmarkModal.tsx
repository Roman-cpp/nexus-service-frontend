import { useState } from "react";
import type { Bookmark, UpdateBookmarkDTO } from "@/entities/bookmark/bookmark";
import type { Group } from "@/entities/bookmark/group";
import {
	SelectField,
	type SelectOption,
	TextAreaField,
	TextField,
} from "@/shared/ui-kit/controls";
import { Dialog } from "@/shared/ui-kit/overlays";
import s from "./EditBookmarkModal.module.css";

/** Пустая строка в селекте — «Без каталога»: у `option` не бывает значения null. */
const NO_GROUP = "";

interface Props {
	/** `null` — окно закрыто */
	bookmark: Bookmark | null;
	groups: Group[];
	isPending?: boolean;
	onSubmit: (dto: UpdateBookmarkDTO) => void;
	onClose: () => void;
}

/**
 * Обёртка монтирует диалог только на время показа: так поля заполняются
 * значениями закладки при каждом открытии, без сбрасывающего эффекта.
 */
export function EditBookmarkModal({ bookmark, ...rest }: Props) {
	if (!bookmark) return null;
	// key: смена закладки без закрытия окна перезаполнит поля, а не оставит
	// в них черновик предыдущей
	return <EditBookmarkDialog key={bookmark.id} bookmark={bookmark} {...rest} />;
}

function EditBookmarkDialog({
	bookmark,
	groups,
	isPending = false,
	onSubmit,
	onClose,
}: Omit<Props, "bookmark"> & { bookmark: Bookmark }) {
	const [title, setTitle] = useState(bookmark.title);
	const [url, setUrl] = useState(bookmark.url);
	const [description, setDescription] = useState(bookmark.description);
	const [groupId, setGroupId] = useState(bookmark.groupId ?? NO_GROUP);

	const trimmedTitle = title.trim();
	const trimmedUrl = url.trim();
	const trimmedDescription = description.trim();

	const isDirty =
		trimmedTitle !== bookmark.title ||
		trimmedUrl !== bookmark.url ||
		trimmedDescription !== bookmark.description ||
		groupId !== (bookmark.groupId ?? NO_GROUP);

	const canSubmit =
		trimmedTitle !== "" && trimmedUrl !== "" && isDirty && !isPending;

	const groupOptions: SelectOption<string>[] = [
		{ value: NO_GROUP, label: "Без каталога" },
		...groups.map((group) => ({ value: group.id, label: group.name })),
	];

	function submit() {
		if (!canSubmit) return;
		// описание отправляется всегда: сохранение идёт через PUT, и пропущенное
		// поле сервер вправе считать очищенным
		onSubmit({
			title: trimmedTitle,
			url: trimmedUrl,
			description: trimmedDescription,
			groupId: groupId || undefined,
		});
	}

	return (
		<Dialog.Root
			open
			// во время сохранения окно не закрываем: при ошибке набранный текст
			// было бы уже не вернуть
			onOpenChange={() => !isPending && onClose()}
			width={440}
		>
			<Dialog.Header>
				<Dialog.Title>Редактировать закладку</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<TextField
					label="Название"
					placeholder="Как называется страница"
					value={title}
					onChange={(e) => setTitle(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === "Enter") submit();
					}}
				/>

				<TextField
					label="Ссылка"
					type="url"
					placeholder="https://..."
					value={url}
					onChange={(e) => setUrl(e.target.value)}
					onKeyDown={(e) => {
						if (e.key === "Enter") submit();
					}}
				/>

				<TextAreaField
					label="Описание"
					placeholder="Необязательно"
					rows={2}
					value={description}
					onChange={(e) => setDescription(e.target.value)}
				/>

				<SelectField
					label="Каталог"
					options={groupOptions}
					value={groupId}
					onChange={(e) => setGroupId(e.target.value)}
				/>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={submit} disabled={!canSubmit}>
					Сохранить
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
