import { useState } from "react";
import { useFileshareImageStore } from "@/entities/fileshares/file";
import s from "./ImagePreviewContent.module.css";

interface Props {
	token: string;
	/** Имя файла — уходит в `alt` */
	name: string;
}

export function ImagePreviewContent({ token, name }: Props) {
	const { imageUrl, isImageLoading, isImageError } = useFileshareImageStore({
		token,
	});
	const [isZoomed, setIsZoomed] = useState(false);

	if (isImageLoading) {
		return <div className={s.state}>Загрузка…</div>;
	}

	if (isImageError || imageUrl === null) {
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
					src={imageUrl}
					alt={name}
				/>
			</button>
		</div>
	);
}
