import { Notice } from "@roman-cpp/nexus-ui-kit";
import { Code } from "@roman-cpp/nexus-ui-kit/markdown";
import {
	downloadFileshareApi,
	TEXT_PREVIEW_LIMIT,
	useFileshareTextStore,
} from "@/entities/fileshares/file";
import s from "./TextPreviewContent.module.css";

interface Props {
	token: string;
	/** Нужно для подсветки: язык выбирается по расширению. */
	fileName: string;
}

export function TextPreviewContent({ token, fileName }: Props) {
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

	return (
		<div className={s.content}>
			{isTextTruncated && (
				<Notice>
					Показаны первые {TEXT_PREVIEW_LIMIT / 1024} КБ файла — скачайте его,
					чтобы увидеть целиком.
				</Notice>
			)}
			<Code content={text} fileName={fileName} />
		</div>
	);
}
