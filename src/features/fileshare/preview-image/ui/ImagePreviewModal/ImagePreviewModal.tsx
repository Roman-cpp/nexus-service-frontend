import { downloadFileshareApi } from "@/entities/fileshares/file";
import { Modal } from "@/shared/ui-kit/overlays";
import { ImagePreviewContent } from "../ImagePreviewContent";
import s from "./ImagePreviewModal.module.css";

export interface ImagePreviewTarget {
	token: string;
	name: string;
}

interface Props {
	/** `null` — окно закрыто */
	file: ImagePreviewTarget | null;
	onClose: () => void;
}

export function ImagePreviewModal({ file, onClose }: Props) {
	if (!file) return null;

	return (
		<Modal
			open
			title={file.name}
			size="lg"
			onClose={onClose}
			footer={
				<button
					type="button"
					className={s.downloadBtn}
					onClick={() => downloadFileshareApi(file.token)}
				>
					Скачать
				</button>
			}
		>
			{/* key: смена файла перемонтирует содержимое, что сбрасывает
			    масштаб и прокрутку без отдельного эффекта. */}
			<ImagePreviewContent
				key={file.token}
				token={file.token}
				name={file.name}
			/>
		</Modal>
	);
}
