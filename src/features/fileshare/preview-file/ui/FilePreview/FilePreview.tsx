import { useEffect } from "react";
import {
	downloadFileshareApi,
	isBinaryFile,
	isImageFile,
	isJsonFile,
	isMarkdownFile,
	isPdfFile,
} from "@/entities/fileshares/file";
import { ImagePreviewModal } from "../../../preview-image";
import { JsonPreviewModal } from "../../../preview-json";
import { MarkdownPreviewModal } from "../../../preview-markdown";
import { MediaPreviewModal } from "../../../preview-media";
import { PdfPreviewModal } from "../../../preview-pdf";
import { TextPreviewModal } from "../../../preview-text";

export interface PreviewableFile {
	token: string;
	name: string;
	contentType: string;
}

type Kind =
	| "md"
	| "json"
	| "img"
	| "pdf"
	| "video"
	| "audio"
	| "text"
	| "binary";

/**
 * Каким окном открыть файл. Порядок проверок тот же, что у «Диска»: json
 * раньше текста — оба определителя забирают его себе, а у него своё окно.
 */
function kindOf({ name, contentType }: PreviewableFile): Kind {
	if (isMarkdownFile(name, contentType)) return "md";
	if (isJsonFile(name, contentType)) return "json";
	if (isPdfFile(name, contentType)) return "pdf";
	if (isImageFile(name, contentType)) return "img";
	if (contentType.startsWith("video/")) return "video";
	if (contentType.startsWith("audio/")) return "audio";
	if (isBinaryFile(name)) return "binary";
	return "text";
}

interface Props {
	/** null — ничего не открыто */
	file: PreviewableFile | null;
	onClose: () => void;
}

/**
 * Открывает файл «Диска» подходящим просмотрщиком, а то, что показать
 * нельзя (архивы, документы Office), — скачивает. Нужен тем, кто показывает
 * файлы вне «Диска» и не хочет держать у себя шесть окон и правила выбора.
 */
export function FilePreview({ file, onClose }: Props) {
	const kind = file ? kindOf(file) : null;

	// Скачивание — не окно: запускаем и сразу «закрываемся», чтобы повторный
	// клик по тому же файлу снова сработал.
	useEffect(() => {
		if (file && kind === "binary") {
			void downloadFileshareApi(file.token);
			onClose();
		}
	}, [file, kind, onClose]);

	if (!file) return null;
	const target = { token: file.token, name: file.name };

	switch (kind) {
		case "md":
			return <MarkdownPreviewModal file={target} onClose={onClose} />;
		case "json":
			return <JsonPreviewModal file={target} onClose={onClose} />;
		case "img":
			return <ImagePreviewModal file={target} onClose={onClose} />;
		case "pdf":
			return <PdfPreviewModal file={target} onClose={onClose} />;
		case "video":
		case "audio":
			return <MediaPreviewModal file={{ ...target, kind }} onClose={onClose} />;
		case "text":
			return <TextPreviewModal file={target} onClose={onClose} />;
		default:
			return null;
	}
}
