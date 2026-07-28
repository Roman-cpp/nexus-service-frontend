import { downloadFileshareApi } from "@/entities/fileshares/file";
import { Modal } from "@/shared/ui-kit/overlays";
import type { MediaKind } from "../MediaPreviewContent";
import { MediaPreviewContent } from "../MediaPreviewContent";
import s from "./MediaPreviewModal.module.css";

export interface MediaPreviewTarget {
	token: string;
	name: string;
	kind: MediaKind;
}

interface Props {
	/** `null` — окно закрыто */
	file: MediaPreviewTarget | null;
	onClose: () => void;
}

export function MediaPreviewModal({ file, onClose }: Props) {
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
			{/* key: смена файла перемонтирует плеер, иначе он остался бы на
			    позиции воспроизведения от предыдущей записи. */}
			<MediaPreviewContent
				key={file.token}
				token={file.token}
				kind={file.kind}
			/>
		</Modal>
	);
}
