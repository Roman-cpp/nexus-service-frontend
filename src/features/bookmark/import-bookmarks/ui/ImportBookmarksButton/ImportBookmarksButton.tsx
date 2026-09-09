import { type ChangeEvent, useRef, useState } from "react";
import { toast } from "@/core/toast";
import { ConfirmDialog } from "@/shared/ui-kit/overlays";
import { importBookmarks } from "../../lib/importBookmarks";
import {
	BookmarksImportFileError,
	parseBookmarksImportFile,
} from "../../lib/parseBookmarksImportFile";
import type { BookmarksImportFile } from "../../model/bookmarks-import-file.type";

interface Props {
	className?: string;
}

/**
 * Диалог подтверждения монтируется только на время выбранного файла: так
 * счётчики каталогов в описании не нужно сбрасывать вручную между импортами.
 */
export function ImportBookmarksButton({ className }: Props) {
	const inputRef = useRef<HTMLInputElement>(null);
	const [pendingFile, setPendingFile] = useState<BookmarksImportFile | null>(
		null,
	);
	const [isImporting, setIsImporting] = useState(false);

	const handleFileSelected = async (e: ChangeEvent<HTMLInputElement>) => {
		const file = e.target.files?.[0];
		e.target.value = "";
		if (!file) return;

		try {
			const text = await file.text();
			setPendingFile(parseBookmarksImportFile(text));
		} catch (err) {
			const message =
				err instanceof BookmarksImportFileError
					? err.message
					: "Не удалось прочитать файл";
			toast({ title: message, variant: "error" });
		}
	};

	const handleConfirmImport = async () => {
		if (!pendingFile) return;

		setIsImporting(true);
		try {
			const result = await importBookmarks(pendingFile);
			toast({
				title: "Импорт завершён",
				description:
					`Добавлено закладок: ${result.createdBookmarks}, каталогов: ${result.createdGroups}` +
					(result.failedBookmarks
						? `, не удалось: ${result.failedBookmarks}`
						: ""),
				variant: result.failedBookmarks ? "info" : "success",
			});
		} catch {
			toast({ title: "Не удалось импортировать закладки", variant: "error" });
		} finally {
			setIsImporting(false);
			setPendingFile(null);
		}
	};

	const groupNamesInFile = pendingFile
		? new Set([
				...pendingFile.groups.map((g) => g.name),
				...pendingFile.bookmarks
					.map((b) => b.group)
					.filter((name): name is string => name !== null),
			])
		: null;

	return (
		<>
			<button
				type="button"
				className={className}
				onClick={() => inputRef.current?.click()}
			>
				Импортировать
			</button>

			<input
				ref={inputRef}
				type="file"
				accept="application/json,.json"
				hidden
				onChange={handleFileSelected}
			/>

			<ConfirmDialog
				open={pendingFile !== null}
				title="Импортировать закладки?"
				description={
					pendingFile
						? `Будет добавлено закладок: ${pendingFile.bookmarks.length}. Каталогов в файле: ${groupNamesInFile?.size ?? 0} — совпадающие по имени переиспользуются, остальные будут созданы.`
						: undefined
				}
				confirmLabel={isImporting ? "Импорт…" : "Импортировать"}
				onConfirm={handleConfirmImport}
				onCancel={() => !isImporting && setPendingFile(null)}
			/>
		</>
	);
}
