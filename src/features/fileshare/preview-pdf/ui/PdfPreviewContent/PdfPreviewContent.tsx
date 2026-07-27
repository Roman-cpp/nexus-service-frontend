import { useFilesharePdfStore } from "@/entities/fileshares/file";
import s from "./PdfPreviewContent.module.css";

interface Props {
	token: string;
	/** Имя файла — уходит в `title` фрейма */
	name: string;
}

export function PdfPreviewContent({ token, name }: Props) {
	const { pdfUrl, isPdfLoading, isPdfError } = useFilesharePdfStore({ token });

	if (isPdfLoading) {
		return <div className={s.state}>Загрузка…</div>;
	}

	if (isPdfError || pdfUrl === null) {
		return <div className={s.state}>Не удалось открыть документ</div>;
	}

	return (
		<div className={s.viewport}>
			{/* Своего рендерера у нас нет — показываем встроенный просмотрщик
			    браузера: он умеет страницы, поиск и печать. Если браузер PDF не
			    отображает (часть мобильных), остаётся кнопка «Скачать» в футере.
			    `#view=FitH` открывает документ по ширине окна. */}
			<iframe className={s.frame} src={`${pdfUrl}#view=FitH`} title={name} />
		</div>
	);
}
