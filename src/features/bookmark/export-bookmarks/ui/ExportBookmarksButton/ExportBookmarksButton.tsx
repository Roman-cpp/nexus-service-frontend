import { useState } from "react";
import { toast } from "@/core/toast";
import {
	buildBookmarksExportFile,
	downloadBookmarksExportFile,
} from "../../lib/exportBookmarksToFile";

interface Props {
	className?: string;
}

export function ExportBookmarksButton({ className }: Props) {
	const [isExporting, setIsExporting] = useState(false);

	const handleExport = async () => {
		setIsExporting(true);
		try {
			const file = await buildBookmarksExportFile();
			downloadBookmarksExportFile(file);
			toast({
				title: "Закладки экспортированы",
				description: `Закладок: ${file.bookmarks.length}, каталогов: ${file.groups.length}`,
				variant: "success",
			});
		} catch {
			toast({ title: "Не удалось экспортировать закладки", variant: "error" });
		} finally {
			setIsExporting(false);
		}
	};

	return (
		<button
			type="button"
			className={className}
			onClick={handleExport}
			disabled={isExporting}
		>
			{isExporting ? "Экспорт…" : "Экспортировать"}
		</button>
	);
}
