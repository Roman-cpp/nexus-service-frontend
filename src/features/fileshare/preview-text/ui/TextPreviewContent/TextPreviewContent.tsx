import { useFileshareTextStore } from "@/entities/fileshares/file";
import s from "./TextPreviewContent.module.css";

interface Props {
	token: string;
}

export function TextPreviewContent({ token }: Props) {
	const { text, isTextLoading, isTextError } = useFileshareTextStore({ token });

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
			<pre className={s.text}>{text}</pre>
		</div>
	);
}
