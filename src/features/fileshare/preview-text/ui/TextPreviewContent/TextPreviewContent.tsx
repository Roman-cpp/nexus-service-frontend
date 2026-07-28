import {
	TEXT_PREVIEW_LIMIT,
	useFileshareTextStore,
} from "@/entities/fileshares/file";
import { Notice } from "@/shared/ui-kit/data-display";
import s from "./TextPreviewContent.module.css";

interface Props {
	token: string;
}

export function TextPreviewContent({ token }: Props) {
	const { text, isTextTruncated, isTextLoading, isTextError } =
		useFileshareTextStore({ token });

	if (isTextLoading) {
		return <div className={s.state}>Загрузка…</div>;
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
			<pre className={s.text}>{text}</pre>
		</div>
	);
}
