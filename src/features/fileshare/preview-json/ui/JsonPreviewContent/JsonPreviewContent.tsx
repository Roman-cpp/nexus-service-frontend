import { Notice } from "@roman-cpp/nexus-ui-kit";
import { Code } from "@roman-cpp/nexus-ui-kit/markdown";
import {
	downloadFileshareApi,
	TEXT_PREVIEW_LIMIT,
	useFileshareTextStore,
} from "@/entities/fileshares/file";
import { formatJson } from "../../lib/formatJson";
import s from "./JsonPreviewContent.module.css";

interface Props {
	token: string;
	/** Нужно для подсветки: грамматика выбирается по расширению. */
	fileName: string;
}

export function JsonPreviewContent({ token, fileName }: Props) {
	const {
		text,
		isTextTruncated,
		isTextLoading,
		isTextError,
		isTextUnsupported,
	} = useFileshareTextStore({ token });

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

	if (text === "") {
		return <div className={s.state}>Файл пуст</div>;
	}

	const json = formatJson(text);

	return (
		<div className={s.content}>
			{/* Обрезанный по лимиту JSON не разбирается почти никогда — про это
			    честнее сказать сразу, чем оставить необъяснённое отсутствие
			    отступов. Отдельным сообщением об ошибке разбора это не считаем:
			    виноват предпросмотр, а не файл. */}
			{isTextTruncated && (
				<Notice>
					Показаны первые {TEXT_PREVIEW_LIMIT / 1024} КБ файла — скачайте его,
					чтобы увидеть целиком.
					{!json.isValid &&
						" Такой кусок как JSON не разбирается, поэтому он показан без форматирования."}
				</Notice>
			)}

			{!isTextTruncated && !json.isValid && (
				<Notice>
					Содержимое не разобралось как JSON — показано без форматирования.
				</Notice>
			)}

			<Code content={json.text} fileName={fileName} />
		</div>
	);
}
