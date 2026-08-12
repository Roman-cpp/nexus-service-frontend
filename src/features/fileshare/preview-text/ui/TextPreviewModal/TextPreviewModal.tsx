import { lazy, Suspense } from "react";
import { Dialog } from "@/shared/ui-kit/overlays";
import s from "./TextPreviewModal.module.css";

/**
 * Содержимое вынесено в ленивый чанк: там Shiki с грамматиками. Пока
 * пользователь не открыл ни одного текстового файла, он не загружается.
 */
const TextPreviewContent = lazy(() =>
	import("../TextPreviewContent").then((module) => ({
		default: module.TextPreviewContent,
	})),
);

export interface TextPreviewTarget {
	/** Идентификатор записи — нужен для сохранения правок. */
	id: string;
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
				{/* key на Suspense: смена файла перемонтирует содержимое,
				    что сбрасывает прокрутку к началу без эффекта. */}
				<Suspense
					key={file.token}
					fallback={<div className={s.fallback}>Загрузка…</div>}
				>
					<TextPreviewContent
						fileId={file.id}
						token={file.token}
						fileName={file.name}
					/>
				</Suspense>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose}>Закрыть</Dialog.BtnCancel>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
