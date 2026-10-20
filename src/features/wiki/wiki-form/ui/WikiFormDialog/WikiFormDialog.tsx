import { Dialog, TextAreaField, TextField } from "@roman-cpp/nexus-ui-kit";
import { useEffect, useRef, useState } from "react";
import {
	MAX_WIKI_DESCRIPTION_LENGTH,
	MAX_WIKI_NAME_LENGTH,
	normalizeTitle,
	titleError,
	type Wiki,
} from "@/entities/wiki";
import s from "./WikiFormDialog.module.css";

export interface WikiFormValues {
	name: string;
	description: string;
}

interface Props {
	open: boolean;
	/** null — новая вики; иначе — правка этой. */
	wiki: Wiki | null;
	isPending?: boolean;
	/** Ошибки полей от сервера: { name: "…" }. */
	serverErrors?: Record<string, string>;
	onSubmit: (values: WikiFormValues) => void;
	onClose: () => void;
}

/** Новая вики или правка названия и описания существующей. */
export function WikiFormDialog({ open, ...rest }: Props) {
	if (!open) return null;
	return <FormDialog {...rest} />;
}

function FormDialog({
	wiki,
	isPending = false,
	serverErrors = {},
	onSubmit,
	onClose,
}: Omit<Props, "open">) {
	const [name, setName] = useState(wiki?.name ?? "");
	const [description, setDescription] = useState(wiki?.description ?? "");
	const [touched, setTouched] = useState(false);
	// серверная ошибка — про то название, что ушло; правка поля её снимает
	const [sentName, setSentName] = useState<string | null>(null);
	const fieldRef = useRef<HTMLDivElement>(null);

	const nameError =
		(touched && titleError(name, MAX_WIKI_NAME_LENGTH)) ||
		(sentName === name ? serverErrors.name : undefined);
	const descriptionError =
		[...description.trim()].length > MAX_WIKI_DESCRIPTION_LENGTH
			? `Не длиннее ${MAX_WIKI_DESCRIPTION_LENGTH} символов`
			: serverErrors.description;

	useEffect(() => {
		// Dialog ставит фокус на крестик; полю названия он нужнее
		const input = fieldRef.current?.querySelector("input");
		input?.focus();
		input?.select();
	}, []);

	function submit() {
		setTouched(true);
		if (
			isPending ||
			titleError(name, MAX_WIKI_NAME_LENGTH) ||
			descriptionError
		) {
			return;
		}
		setSentName(name);
		onSubmit({ name: normalizeTitle(name), description: description.trim() });
	}

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={460}>
			<Dialog.Header>
				<Dialog.Title>{wiki ? "Настройки вики" : "Новая вики"}</Dialog.Title>
				{!wiki && (
					<Dialog.Subtitle>
						Своё дерево страниц и свой архив — отдельное хранилище Obsidian
					</Dialog.Subtitle>
				)}
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<div ref={fieldRef} className={s.field}>
					<TextField
						label="Название"
						value={name}
						placeholder="Например, Работа"
						onChange={(e) => setName(e.target.value)}
						onBlur={() => setTouched(true)}
						onKeyDown={(e) => {
							if (e.key === "Enter") submit();
						}}
						aria-invalid={Boolean(nameError)}
					/>
					{nameError && <p className={s.error}>{nameError}</p>}
				</div>
				<div className={s.field}>
					<TextAreaField
						label="Описание"
						value={description}
						rows={3}
						placeholder="О чём эта вики — необязательно"
						onChange={(e) => setDescription(e.target.value)}
						aria-invalid={Boolean(descriptionError)}
					/>
					{descriptionError && <p className={s.error}>{descriptionError}</p>}
				</div>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={submit} disabled={isPending}>
					{isPending ? "Сохраняем…" : wiki ? "Сохранить" : "Создать"}
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
