import { Dialog } from "@/shared/ui-kit/overlays";
import { PdfPreviewContent } from "../PdfPreviewContent";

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
		<Dialog.Root open onOpenChange={onClose} width={1040}>
			<Dialog.Header>
				<Dialog.Title>{file.name}</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body>
				{/* key: смена файла перемонтирует фрейм, иначе встроенный просмотрщик
				    остался бы на странице и масштабе от предыдущего документа. */}
				<PdfPreviewContent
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
