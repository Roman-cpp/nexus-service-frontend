import { useState } from "react";
import { getFilesharePreviewUrl } from "@/entities/fileshares/file";
import s from "./ImagePreviewContent.module.css";

interface Props {
	token: string;
	/** Имя файла — уходит в `alt` */
	name: string;
}

export function ImagePreviewContent({ token, name }: Props) {
	const [isZoomed, setIsZoomed] = useState(false);
	// Своего состояния загрузки нет: картинку тянет сам браузер, и он же
	// кеширует её между открытиями модалки. Отслеживаем только сбой — на
	// битый файл и на 415 для типа без превью (например, SVG).
	const [isFailed, setIsFailed] = useState(false);

	if (isFailed) {
		return <div className={s.state}>Не удалось открыть изображение</div>;
	}

	return (
		<div className={s.viewport}>
			{/* Кнопка, а не голая картинка: клик переключает «вписать в окно» и
			    исходный размер, и так переключение доступно с клавиатуры. */}
			<button
				type="button"
				className={s.zoomBtn}
				aria-pressed={isZoomed}
				title={isZoomed ? "Вписать в окно" : "Исходный размер"}
				onClick={() => setIsZoomed((prev) => !prev)}
			>
				<img
					className={isZoomed ? s.imageFull : s.imageFit}
					src={getFilesharePreviewUrl(token)}
					alt={name}
					decoding="async"
					onError={() => setIsFailed(true)}
				/>
			</button>
		</div>
	);
}
