import { Dialog } from "@/shared/ui-kit/overlays";
import { ImagePreviewContent } from "../ImagePreviewContent";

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
		<Dialog.Root open onOpenChange={onClose} width={1040}>
			<Dialog.Header>
				<Dialog.Title>{file.name}</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body>
				{/* key: смена файла перемонтирует содержимое, что сбрасывает
				    масштаб и прокрутку без отдельного эффекта. */}
				<ImagePreviewContent
					key={file.token}
					token={file.token}
					name={file.name}
				/>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose}>Закрыть</Dialog.BtnCancel>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
