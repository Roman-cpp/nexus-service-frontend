import { Markdown } from "@roman-cpp/nexus-ui-kit/markdown";
import s from "./NotePreview.module.css";

interface Props {
	content: string;
}

/**
 * Отрисованный markdown заметки. Вынесено в отдельный модуль, чтобы страница
 * подгружала react-markdown и Shiki ленивым чанком — только при переключении
 * на вкладку «Просмотр».
 */
export function NotePreview({ content }: Props) {
	return (
		<div className={s.preview}>
			<Markdown content={content} />
		</div>
	);
}
