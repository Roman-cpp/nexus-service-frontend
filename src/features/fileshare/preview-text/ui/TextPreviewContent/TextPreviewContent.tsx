import { useState } from "react";
import {
	downloadFileshareApi,
	TEXT_PREVIEW_LIMIT,
	useFileshareContentStore,
	useFileshareTextStore,
} from "@/entities/fileshares/file";
import { ContentEditor } from "@/shared/ui-kit/controls";
import { Code, Notice } from "@/shared/ui-kit/data-display";
import s from "./TextPreviewContent.module.css";

interface Props {
	/** Идентификатор записи — по нему сохраняется содержимое. */
	fileId: string;
	token: string;
	/** Нужно для подсветки: язык выбирается по расширению. */
	fileName: string;
}

export function TextPreviewContent({ fileId, token, fileName }: Props) {
	const {
		text,
		isTextTruncated,
		isTextLoading,
		isTextError,
		isTextUnsupported,
	} = useFileshareTextStore({ token });
	const { saveContent, isSavingContent } = useFileshareContentStore();
	const [isEditing, setEditing] = useState(false);

	if (isTextLoading) {
		return <div className={s.state}>Загрузка…</div>;
	}

	// Двоичный файл — это не сбой, а нормальный исход: показывать его как
	// текст нечем, но скачать по-прежнему можно, и предложить это здесь
	// уместнее, чем отправлять пользователя обратно в меню карточки.
	if (isTextUnsupported) {
		return (
			<div className={s.state}>
				<p className={s.stateText}>
					Этот файл нельзя показать текстом — его содержимое двоичное.
				</p>
				<button
					type="button"
					className={s.downloadBtn}
					onClick={() => downloadFileshareApi(token)}
				>
					Скачать файл
				</button>
			</div>
		);
	}

	if (isTextError || text === null) {
		return <div className={s.state}>Не удалось прочитать файл</div>;
	}

	if (isEditing) {
		return (
			<ContentEditor
				initialText={text}
				isSaving={isSavingContent}
				onCancel={() => setEditing(false)}
				onSave={(next) =>
					saveContent(
						{ id: fileId, fileName, token, text: next },
						{ onSuccess: () => setEditing(false) },
					)
				}
			/>
		);
	}

	return (
		<div className={s.content}>
			{isTextTruncated && (
				<Notice>
					Показаны первые {TEXT_PREVIEW_LIMIT / 1024} КБ файла — скачайте его,
					чтобы увидеть целиком. Правка недоступна: сохранение записало бы в
					файл только показанную часть и уничтожило остальное.
				</Notice>
			)}

			<div className={s.toolbar}>
				<button
					type="button"
					className={s.editBtn}
					// Единственный запрет на правку — усечение. Сохранить можно и
					// пустой файл: нулевой размер разрешён и на бэкенде.
					disabled={isTextTruncated}
					onClick={() => setEditing(true)}
				>
					Редактировать
				</button>
			</div>

			{text === "" ? (
				<div className={s.state}>Файл пуст</div>
			) : (
				<Code content={text} fileName={fileName} />
			)}
		</div>
	);
}
