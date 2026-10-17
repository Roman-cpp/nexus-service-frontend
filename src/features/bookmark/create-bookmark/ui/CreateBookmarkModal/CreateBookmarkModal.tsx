import {
	Dialog,
	SelectField,
	type SelectOption,
	TextAreaField,
	TextField,
} from "@roman-cpp/nexus-ui-kit";
import { useState } from "react";
import type { CreateBookmarkDTO } from "@/entities/bookmark/bookmark";
import type { Group } from "@/entities/bookmark/group";
import s from "./CreateBookmarkModal.module.css";

/** Пустая строка в селекте — «Без каталога»: у `option` не бывает значения null. */
const NO_GROUP = "";

interface Props {
	open: boolean;
	groups: Group[];
	/** Каталог, выбранный на странице: подставляется в форму */
	defaultGroupId?: string | null;
	/** Ссылка и название, с которыми форма открывается, — например, из QR-кода */
	defaultUrl?: string;
	defaultTitle?: string;
	isPending?: boolean;
	onSubmit: (dto: CreateBookmarkDTO) => void;
	onClose: () => void;
}

/**
 * Обёртка монтирует диалог только на время показа: так форма начинается пустой
 * при каждом открытии, без сбрасывающего эффекта.
 */
export function CreateBookmarkModal({ open, ...rest }: Props) {
	if (!open) return null;
	return <CreateBookmarkDialog {...rest} />;
}

function CreateBookmarkDialog({
	groups,
	defaultGroupId,
	defaultUrl = "",
	defaultTitle = "",
	isPending = false,
	onSubmit,
	onClose,
}: Omit<Props, "open">) {
	const [title, setTitle] = useState(defaultTitle);
	const [url, setUrl] = useState(defaultUrl);
	const [description, setDescription] = useState("");
	const [groupId, setGroupId] = useState(defaultGroupId ?? NO_GROUP);

	const trimmedTitle = title.trim();
	const trimmedUrl = url.trim();
	const canSubmit = trimmedTitle !== "" && trimmedUrl !== "" && !isPending;

	const groupOptions: SelectOption<string>[] = [
		{ value: NO_GROUP, label: "Без каталога" },
		...groups.map((group) => ({ value: group.id, label: group.name })),
	];

	function submit() {
		if (!canSubmit) return;
		onSubmit({
			title: trimmedTitle,
			url: trimmedUrl,
			description: description.trim() || undefined,
			groupId: groupId || undefined,
		});
	}

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={440}>
			<Dialog.Header>
				<Dialog.Title>Новая закладка</Dialog.Title>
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
					Добавить
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
