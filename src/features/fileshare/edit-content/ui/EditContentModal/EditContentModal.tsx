import { useState } from "react";
import {
	TEXT_PREVIEW_LIMIT,
	useFileshareContentStore,
	useFileshareTextStore,
} from "@/entities/fileshares/file";
import { Dialog } from "@/shared/ui-kit/overlays";
import s from "./EditContentModal.module.css";

export interface EditContentTarget {
	id: string;
	token: string;
	name: string;
}

interface Props {
	/** `null` — окно закрыто */
	target: EditContentTarget | null;
	onClose: () => void;
}

export function EditContentModal({ target, onClose }: Props) {
	if (!target) return null;
	return <EditContentDialog target={target} onClose={onClose} />;
}

function EditContentDialog({
	target,
	onClose,
}: Props & { target: EditContentTarget }) {
	const {
		text,
		isTextTruncated,
		isTextLoading,
		isTextError,
		isTextUnsupported,
	} = useFileshareTextStore({ token: target.token });

	return (
		<Dialog.Root open onOpenChange={onClose} width={900}>
			<Dialog.Header>
				<Dialog.Title>{target.name}</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			{renderBody()}
		</Dialog.Root>
	);

	function renderBody() {
		if (isTextLoading) {
			return <Closable onClose={onClose}>Загрузка…</Closable>;
		}

		if (isTextUnsupported) {
			return (
				<Closable onClose={onClose}>
					Файл двоичный — править его как текст нельзя.
				</Closable>
			);
		}

		if (isTextError || text === null) {
			return <Closable onClose={onClose}>Не удалось прочитать файл</Closable>;
		}

		// Единственный настоящий запрет на правку. Читается только начало файла
		// (TEXT_PREVIEW_LIMIT), причём с обрезкой хвоста по последнему переводу
		// строки, — сохранение записало бы в файл эту часть, а всё остальное
		// уничтожило. Пока чтение файла целиком не поддержано, править такие
		// файлы нельзя.
		if (isTextTruncated) {
			return (
				<Closable onClose={onClose}>
					Файл больше {TEXT_PREVIEW_LIMIT / 1024} КБ — правка недоступна:
					сохранение записало бы только прочитанное начало и уничтожило
					остальное. Скачайте файл, измените и загрузите заново.
				</Closable>
			);
		}

		// Форма монтируется только когда текст уже прочитан, поэтому её
		// начальное состояние задаётся прямо в useState — синхронизирующий
		// эффект не нужен.
		return (
			<EditContentForm target={target} initialText={text} onClose={onClose} />
		);
	}
}

/** Состояние, из которого можно только выйти: текст и одна кнопка. */
function Closable({
	children,
	onClose,
}: {
	children: React.ReactNode;
	onClose: () => void;
}) {
	return (
		<>
			<Dialog.Body className={s.state}>{children}</Dialog.Body>
			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose}>Закрыть</Dialog.BtnCancel>
			</Dialog.Footer>
		</>
	);
}

function EditContentForm({
	target,
	initialText,
	onClose,
}: {
	target: EditContentTarget;
	initialText: string;
	onClose: () => void;
}) {
	const { saveContent, isSavingContent } = useFileshareContentStore();
	const [value, setValue] = useState(initialText);

	const isDirty = value !== initialText;

	function save() {
		if (!isDirty || isSavingContent) return;
		saveContent(
			{
				id: target.id,
				fileName: target.name,
				token: target.token,
				text: value,
			},
			{ onSuccess: onClose },
		);
	}

	return (
		<>
			<Dialog.Body className={s.body}>
				<textarea
					className={s.input}
					value={value}
					spellCheck={false}
					disabled={isSavingContent}
					onChange={(e) => setValue(e.target.value)}
					// biome-ignore lint/a11y/noAutofocus: окно открыто явным
					// «Редактировать», курсор сразу в поле здесь ожидаем
					autoFocus
				/>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isSavingContent}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary
					onClick={save}
					disabled={!isDirty || isSavingContent}
				>
					{isSavingContent ? "Сохранение…" : "Сохранить"}
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</>
	);
}
