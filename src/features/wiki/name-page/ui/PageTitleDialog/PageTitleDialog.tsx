import { Dialog, TextField } from "@roman-cpp/nexus-ui-kit";
import { useEffect, useRef, useState } from "react";
import { normalizeTitle, titleError } from "@/entities/wiki";
import s from "./PageTitleDialog.module.css";

interface Props {
	/** false — окно закрыто */
	open: boolean;
	/** Новая страница или переименование существующей. */
	mode: "create" | "rename";
	initialTitle?: string;
	/** Куда ляжет новая страница: «Проекты / Nexus»; пусто — в корень. */
	parentLabel?: string;
	isPending?: boolean;
	/** Ошибка от сервера — обычно «такое название здесь уже есть». */
	serverError?: string;
	onSubmit: (title: string) => void;
	onClose: () => void;
}

/**
 * Название страницы. Обёртка монтирует окно только на время показа: поле
 * заполняется заново при каждом открытии, без сбрасывающего эффекта.
 */
export function PageTitleDialog({ open, ...rest }: Props) {
	if (!open) return null;
	return <TitleDialog {...rest} />;
}

function TitleDialog({
	mode,
	initialTitle = "",
	parentLabel,
	isPending = false,
	serverError,
	onSubmit,
	onClose,
}: Omit<Props, "open">) {
	const [title, setTitle] = useState(initialTitle);
	const [touched, setTouched] = useState(false);
	const fieldRef = useRef<HTMLDivElement>(null);

	const localError = titleError(title);
	const unchanged =
		mode === "rename" && normalizeTitle(title) === normalizeTitle(initialTitle);
	const canSubmit = !isPending && !localError && !unchanged;
	// серверная ошибка — про то название, что ушло; правка поля её снимает
	const [errorFor, setErrorFor] = useState<string | null>(null);
	const shownError =
		(touched && localError) ||
		(serverError && errorFor === title ? serverError : null);

	useEffect(() => {
		// Dialog ставит фокус на крестик; полю он нужнее
		const input = fieldRef.current?.querySelector("input");
		input?.focus();
		input?.select();
	}, []);

	function submit() {
		setTouched(true);
		if (!canSubmit) return;
		setErrorFor(title);
		onSubmit(normalizeTitle(title));
	}

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={440}>
			<Dialog.Header>
				<Dialog.Title>
					{mode === "create" ? "Новая страница" : "Переименовать страницу"}
				</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<div ref={fieldRef} className={s.field}>
					<TextField
						label="Название"
						value={title}
						onChange={(e) => setTitle(e.target.value)}
						onBlur={() => setTouched(true)}
						onKeyDown={(e) => {
							if (e.key === "Enter") submit();
						}}
						aria-invalid={Boolean(shownError)}
					/>
					{shownError && <p className={s.error}>{shownError}</p>}
				</div>
				{mode === "create" && (
					<p className={s.hint}>
						{parentLabel ? `Внутри «${parentLabel}»` : "В корне вики"}
					</p>
				)}
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary onClick={submit} disabled={isPending || unchanged}>
					{isPending
						? "Сохраняем…"
						: mode === "create"
							? "Создать"
							: "Переименовать"}
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
