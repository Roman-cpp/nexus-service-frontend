import { useFileshareTextStore } from "@/entities/fileshares/file";
import { Markdown } from "@/shared/ui-kit/data-display";
import s from "./MarkdownPreviewContent.module.css";

interface Props {
	token: string;
}

export function MarkdownPreviewContent({ token }: Props) {
	const { text, isTextLoading, isTextError } = useFileshareTextStore({ token });

	if (isTextLoading) {
		return <div className={s.state}>Загрузка…</div>;
	}

	if (isTextError || text === null) {
		return <div className={s.state}>Не удалось прочитать файл</div>;
	}

	return (
		<div className={s.content}>
			<Markdown content={text} />
		</div>
	);
}
