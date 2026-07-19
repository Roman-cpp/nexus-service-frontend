import s from "./UploadZone.module.css";

interface Props {
	dragOver: boolean;
	onClick: () => void;
	onDragOver: () => void;
	onDragLeave: () => void;
	onDrop: () => void;
}

export function UploadZone({
	dragOver,
	// onClick,
	onDragOver,
	// onDragLeave,
	// onDrop,
}: Props) {
	return (
		<div
			className={`${s.zone} ${dragOver ? s.zoneDragOver : ""}`}
			// onClick={onClick}
			onDragOver={(e) => {
				e.preventDefault();
				onDragOver();
			}}
			// onDragLeave={onDragLeave}
			// onDrop={(e) => {
			// 	e.preventDefault();
			// 	onDrop();
			// }}
		>
			<div className={s.iconWrap}>
				<svg viewBox="0 0 16 16">
					<path d="M8 11V4M5 7l3-3 3 3" />
					<path d="M3 13h10" />
				</svg>
			</div>
			<div className={s.title}>Перетащите файлы сюда</div>
			<div className={s.sub}>или нажмите для выбора · до 2 ГБ на файл</div>
		</div>
	);
}
