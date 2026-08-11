import { Dialog } from "@/shared/ui-kit/overlays";
import { TextPreviewContent } from "../TextPreviewContent";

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
		<Dialog.Root open onOpenChange={onClose} width={1040}>
			<Dialog.Header>
				<Dialog.Title>{file.name}</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body>
				{/* key: смена файла перемонтирует содержимое, что сбрасывает
				    прокрутку к началу без отдельного эффекта. */}
				<TextPreviewContent key={file.token} token={file.token} />
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose}>Закрыть</Dialog.BtnCancel>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
