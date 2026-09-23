import { Notice } from "@roman-cpp/nexus-ui-kit";
import { Markdown } from "@roman-cpp/nexus-ui-kit/markdown";
import {
	TEXT_PREVIEW_LIMIT,
	useFileshareTextStore,
} from "@/entities/fileshares/file";
import s from "./MarkdownPreviewContent.module.css";

interface Props {
	token: string;
}

export function MarkdownPreviewContent({ token }: Props) {
	const { text, isTextTruncated, isTextLoading, isTextError } =
		useFileshareTextStore({ token });

	if (isTextLoading) {
		return <div className={s.state}>Загрузка…</div>;
	}

	if (isTextError || text === null) {
		return <div className={s.state}>Не удалось прочитать файл</div>;
	}

	return (
		<div className={s.content}>
			{isTextTruncated && (
				<Notice>
					Показаны первые {TEXT_PREVIEW_LIMIT / 1024} КБ файла — скачайте его,
					чтобы увидеть целиком. Разметка в конце может отрисоваться
					неполностью.
				</Notice>
			)}
			<Markdown content={text} />
		</div>
	);
}
