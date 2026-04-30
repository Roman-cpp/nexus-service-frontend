import { useState, useEffect } from "react";
import { listFilesharesApi, downloadFileshareApi } from "@/entities/fileshare";
import type { FileShareListItem } from "@/entities/fileshare";
import type { FileItem, FileType } from "../model/types";
import { FileCard } from "./FileCard";
import s from "./FilesharePage.module.css";

function formatBytes(bytes: number): string {
	if (bytes < 1024) return `${bytes} Б`;
	if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} КБ`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function formatDate(iso: string): string {
	const date = new Date(iso);
	const now = new Date();
	const diffDays = Math.floor(
		(now.setHours(0, 0, 0, 0) - date.setHours(0, 0, 0, 0)) / 86400000,
	);
	if (diffDays === 0) return "Сегодня";
	if (diffDays === 1) return "Вчера";
	return `${diffDays} дн. назад`;
}

function contentTypeToFileType(contentType: string): FileType {
	if (contentType === "application/pdf") return "pdf";
	if (contentType.startsWith("image/")) return "img";
	if (contentType.startsWith("video/")) return "vid";
	if (contentType.includes("zip") || contentType.includes("archive"))
		return "zip";
	return "doc";
}

function toFileItem(f: FileShareListItem): FileItem {
	return {
		id: f.id,
		token: f.token,
		name: f.fileName,
		size: formatBytes(f.size),
		date: formatDate(f.createdAt),
		downloads: f.downloads,
		type: contentTypeToFileType(f.contentType),
		access: "public",
	};
}



export function FilesharePage() {
	const [files, setFiles] = useState<FileItem[]>([]);
	const [selectedId, setSelectedId] = useState<string | null>(null);

	useEffect(() => {
		listFilesharesApi().then((res) => {
			const mapped = res.data.map(toFileItem);
			setFiles(mapped);
			if (mapped.length > 0) setSelectedId(mapped[0].id);
		});
	}, []);

	return (
		<>
			<div className={s.sectionLabel}>Недавние файлы</div>
			<div className={s.filesGrid}>
				{files.map((file) => (
					<FileCard
						key={file.id}
						file={file}
						selected={selectedId === file.id}
						onSelect={() => {
							setSelectedId(file.id);
							downloadFileshareApi(file.token);
						}}
					/>
				))}
			</div>
		</>
	);
}
