import { lazy, Suspense } from "react";
import { downloadFileshareApi } from "@/entities/fileshares/file";
import { Modal } from "@/shared/ui-kit/overlays";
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
			{/* key на Suspense: смена файла перемонтирует содержимое,
			    что сбрасывает прокрутку к началу без эффекта. */}
			<Suspense
				key={file.token}
				fallback={<div className={s.fallback}>Загрузка…</div>}
			>
				<MarkdownPreviewContent token={file.token} />
			</Suspense>
		</Modal>
	);
}
