import { Dialog } from "@/shared/ui-kit/overlays";
import type { MediaKind } from "../MediaPreviewContent";
import { MediaPreviewContent } from "../MediaPreviewContent";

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
		<Dialog.Root open onOpenChange={onClose} width={1040}>
			<Dialog.Header>
				<Dialog.Title>{file.name}</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body>
				{/* key: смена файла перемонтирует плеер, иначе он остался бы на
				    позиции воспроизведения от предыдущей записи. */}
				<MediaPreviewContent
					key={file.token}
					token={file.token}
					kind={file.kind}
				/>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose}>Закрыть</Dialog.BtnCancel>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
