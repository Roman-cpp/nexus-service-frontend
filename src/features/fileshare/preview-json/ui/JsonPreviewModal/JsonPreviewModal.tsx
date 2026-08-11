import { lazy, Suspense } from "react";
import { Dialog } from "@/shared/ui-kit/overlays";
import s from "./JsonPreviewModal.module.css";

/**
 * Содержимое вынесено в ленивый чанк: там Shiki с грамматикой JSON. Пока
 * пользователь не открыл ни одного json, он не загружается.
 */
const JsonPreviewContent = lazy(() =>
	import("../JsonPreviewContent").then((module) => ({
		default: module.JsonPreviewContent,
	})),
);

export interface JsonPreviewTarget {
	token: string;
	name: string;
}

interface Props {
	/** `null` — окно закрыто */
	file: JsonPreviewTarget | null;
	onClose: () => void;
}

export function JsonPreviewModal({ file, onClose }: Props) {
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
					<JsonPreviewContent token={file.token} fileName={file.name} />
				</Suspense>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose}>Закрыть</Dialog.BtnCancel>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
