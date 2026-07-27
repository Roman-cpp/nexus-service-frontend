import { downloadFileshareApi } from "@/entities/fileshares/file";
import { Modal } from "@/shared/ui-kit/overlays";
import { PdfPreviewContent } from "../PdfPreviewContent";
import s from "./PdfPreviewModal.module.css";

export interface PdfPreviewTarget {
	token: string;
	name: string;
}

interface Props {
	/** `null` — окно закрыто */
	file: PdfPreviewTarget | null;
	onClose: () => void;
}

export function PdfPreviewModal({ file, onClose }: Props) {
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
			{/* key: смена файла перемонтирует фрейм, иначе встроенный просмотрщик
			    остался бы на странице и масштабе от предыдущего документа. */}
			<PdfPreviewContent key={file.token} token={file.token} name={file.name} />
		</Modal>
	);
}
