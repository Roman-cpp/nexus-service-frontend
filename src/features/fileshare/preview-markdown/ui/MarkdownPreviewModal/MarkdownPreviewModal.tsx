import { lazy, Suspense } from "react";
import { Dialog } from "@/shared/ui-kit/overlays";
import s from "./MarkdownPreviewModal.module.css";

/**
 * Содержимое вынесено в ленивый чанк: там react-markdown и Shiki. Пока
 * пользователь не открыл ни одного `.md`, они не загружаются.
 */
const MarkdownPreviewContent = lazy(() =>
	import("../MarkdownPreviewContent").then((module) => ({
		default: module.MarkdownPreviewContent,
	})),
);

export interface MarkdownPreviewTarget {
	token: string;
	name: string;
}

interface Props {
	/** `null` — окно закрыто */
	file: MarkdownPreviewTarget | null;
	onClose: () => void;
}

export function MarkdownPreviewModal({ file, onClose }: Props) {
	if (!file) return null;

	return (
		<Dialog.Root open onOpenChange={onClose} width={1040}>
			<Dialog.Header>
				<Dialog.Title>{file.name}</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body>
				{/* key на Suspense: смена файла перемонтирует содержимое,
				    что сбрасывает прокрутку к началу без эффекта. */}
				<Suspense
					key={file.token}
					fallback={<div className={s.fallback}>Загрузка…</div>}
				>
					<MarkdownPreviewContent token={file.token} />
				</Suspense>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose}>Закрыть</Dialog.BtnCancel>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
