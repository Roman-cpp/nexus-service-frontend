import { useState } from "react";
import s from "./ContentEditor.module.css";

interface Props {
	/** Текст, прочитанный из файла, — начальное значение поля. */
	initialText: string;
	isSaving?: boolean;
	onSave: (text: string) => void;
	onCancel: () => void;
}

/**
 * Правка многострочного текста с кнопками сохранения и отмены.
 *
 * Намеренно обычная textarea, без подсветки: подсветка при вводе — это
 * полноценный редактор (CodeMirror и подобные), а Shiki в проекте умеет
 * только рендерить готовый текст. Показ файла подсвечивается как и раньше,
 * подсветки нет только в режиме правки.
 *
 * Компонент ничего не знает о файлах: сохранение и его статус приходят
 * сверху, поэтому он живёт в ui-kit, а не в слое фич.
 */
export function ContentEditor({
	initialText,
	isSaving = false,
	onSave,
	onCancel,
}: Props) {
	const [text, setText] = useState(initialText);

	const isDirty = text !== initialText;

	return (
		<div className={s.editor}>
			<textarea
				className={s.input}
				value={text}
				spellCheck={false}
				disabled={isSaving}
				onChange={(e) => setText(e.target.value)}
				// biome-ignore lint/a11y/noAutofocus: правка открывается по явному
				// нажатию «Редактировать» — курсор сразу в поле здесь ожидаем
				autoFocus
			/>
			<div className={s.actions}>
				<button
					type="button"
					className={s.cancel}
					onClick={onCancel}
					disabled={isSaving}
				>
					Отменить
				</button>
				<button
					type="button"
					className={s.save}
					onClick={() => onSave(text)}
					disabled={isSaving || !isDirty}
				>
					{isSaving ? "Сохранение…" : "Сохранить"}
				</button>
			</div>
		</div>
	);
}
