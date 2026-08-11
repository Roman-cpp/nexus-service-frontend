import { getFilesharePreviewUrl } from "@/entities/fileshares/file";
import s from "./PdfPreviewContent.module.css";

interface Props {
	token: string;
	/** Имя файла — уходит в `title` фрейма */
	name: string;
}

export function PdfPreviewContent({ token, name }: Props) {
	return (
		<div className={s.viewport}>
			{/* Своего рендерера у нас нет — показываем встроенный просмотрщик
			    браузера: он умеет страницы, поиск и печать, и тянет документ
			    постранично по Range вместо того, чтобы держать его в памяти
			    вкладки целиком. Если браузер PDF не отображает (часть
			    мобильных), документ остаётся доступен через «Скачать» в
			    контекстном меню карточки.
			    `#view=FitH` открывает документ по ширине окна. */}
			<iframe
				className={s.frame}
				src={`${getFilesharePreviewUrl(token)}#view=FitH`}
				title={name}
			/>
		</div>
	);
}
