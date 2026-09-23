import { useCallback, useEffect, useRef, useState } from "react";
import { useFileshareStore } from "@/entities/fileshares/file";
import { extractDroppedFiles } from "../../lib/extractDroppedFiles";
import { readDroppedEntries } from "../../lib/readDroppedEntries";
import { useFileDrop } from "../../lib/useFileDrop";
import { useFolderUpload } from "../../lib/useFolderUpload";
import s from "./FileDropZone.module.css";

interface Props {
	/** Каталог, в который попадут перетащенные файлы. */
	catalogId?: string | null;
	className?: string;
	children: React.ReactNode;
}

interface OverlayRect {
	top: number;
	left: number;
	width: number;
	height: number;
}

/**
 * Зона может быть выше экрана, поэтому подсветку рисуем только по её видимой
 * части — иначе подсказка окажется за пределами вьюпорта.
 */
function measureVisibleRect(el: HTMLElement): OverlayRect {
	const rect = el.getBoundingClientRect();
	const top = Math.max(rect.top, 0);
	const left = Math.max(rect.left, 0);

	return {
		top,
		left,
		width: Math.max(0, Math.min(rect.right, window.innerWidth) - left),
		height: Math.max(0, Math.min(rect.bottom, window.innerHeight) - top),
	};
}

export function FileDropZone({ catalogId = null, className, children }: Props) {
	const { uploadFileshare } = useFileshareStore();
	const { uploadFolder } = useFolderUpload();
	const zoneRef = useRef<HTMLDivElement>(null);
	const [overlay, setOverlay] = useState<OverlayRect | null>(null);
	const [uploadingCount, setUploadingCount] = useState(0);

	const handleDrop = useCallback(
		(dataTransfer: DataTransfer) => {
			const { files, directories } = extractDroppedFiles(dataTransfer);
			if (files.length === 0 && directories.length === 0) return;

			// Есть хотя бы одна папка — грузим весь drop (папки и одиночные файлы
			// верхнего уровня вместе) одной операцией через дерево каталогов,
			// не мешая её с обычной поштучной загрузкой файлов ниже.
			if (directories.length > 0) {
				setUploadingCount((count) => count + 1);
				readDroppedEntries(directories)
					.then((folderEntries) => {
						const rootFiles = files.map((file) => ({
							file,
							relativePath: file.name,
						}));
						uploadFolder(
							{ entries: [...rootFiles, ...folderEntries], catalogId },
							{ onSettled: () => setUploadingCount((count) => count - 1) },
						);
					})
					.catch(() => setUploadingCount((count) => count - 1));
				return;
			}

			setUploadingCount((count) => count + files.length);
			for (const file of files) {
				uploadFileshare(
					{ file, catalogId },
					{ onSettled: () => setUploadingCount((count) => count - 1) },
				);
			}
		},
		[uploadFileshare, uploadFolder, catalogId],
	);

	const { isDragging, dropHandlers } = useFileDrop({ onDrop: handleDrop });

	useEffect(() => {
		if (!isDragging || !zoneRef.current) {
			setOverlay(null);
			return;
		}
		setOverlay(measureVisibleRect(zoneRef.current));
	}, [isDragging]);

	return (
		<div
			ref={zoneRef}
			className={className ? `${s.zone} ${className}` : s.zone}
			{...dropHandlers}
		>
			{children}

			{overlay && (
				<div className={s.overlay} style={overlay}>
					<div className={s.card}>
						<div className={s.iconWrap}>
							<svg
								viewBox="0 0 16 16"
								aria-hidden="true"
								fill="none"
								stroke="currentColor"
								strokeWidth="1.6"
								strokeLinecap="round"
								strokeLinejoin="round"
							>
								<path d="M8 11V3M5 6l3-3 3 3" />
								<path d="M3 13h10" />
							</svg>
						</div>
						<div className={s.title}>
							Отпустите файлы или папки для загрузки
						</div>
						<div className={s.sub}>Попадут в текущий каталог</div>
					</div>
				</div>
			)}

			{uploadingCount > 0 && (
				<div className={s.progress}>
					<span className={s.spinner} />
					Загрузка файлов · {uploadingCount}
				</div>
			)}
		</div>
	);
}
