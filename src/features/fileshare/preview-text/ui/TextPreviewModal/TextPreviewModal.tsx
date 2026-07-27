import { downloadFileshareApi } from "@/entities/fileshares/file";
import { Modal } from "@/shared/ui-kit/overlays";
import { TextPreviewContent } from "../TextPreviewContent";
import s from "./TextPreviewModal.module.css";

export interface TextPreviewTarget {
	token: string;
	name: string;
}

interface Props {
	/** `null` — окно закрыто */
	file: TextPreviewTarget | null;
	onClose: () => void;
}

export function TextPreviewModal({ file, onClose }: Props) {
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
			    прокрутку к началу без отдельного эффекта. */}
			<TextPreviewContent key={file.token} token={file.token} />
		</Modal>
	);
}
