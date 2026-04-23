import { useState, useRef, useCallback } from "react";
import type { FileItem, Transfer } from "../model/types";
import { UploadZone } from "./UploadZone";
import { FileCard } from "./FileCard";
import { TransferItem } from "./TransferItem";
import { BottomNav } from "./BottomNav";
import { MessagesPage } from "./MessagesPage";
import s from "./FilesharePage.module.css";
import { Layout } from "./Layout";

const FILES: FileItem[] = [
	{
		id: "1",
		name: "Отчёт Q2.pdf",
		size: "2.3 МБ",
		date: "Сегодня",
		downloads: 12,
		type: "pdf",
		access: "public",
	},
	{
		id: "2",
		name: "banner-new.png",
		size: "840 КБ",
		date: "Вчера",
		downloads: 3,
		type: "img",
		access: "private",
	},
	{
		id: "3",
		name: "договор.docx",
		size: "128 КБ",
		date: "2 дня назад",
		downloads: 7,
		type: "doc",
		access: "public",
	},
	{
		id: "4",
		name: "archive.zip",
		size: "15.7 МБ",
		date: "Вчера",
		downloads: 1,
		type: "zip",
		access: "private",
	},
	{
		id: "5",
		name: "demo-video.mp4",
		size: "78 МБ",
		date: "Сегодня",
		downloads: 5,
		type: "vid",
		access: "public",
	},
	{
		id: "6",
		name: "data-2024.csv",
		size: "1.2 МБ",
		date: "3 дня назад",
		downloads: 9,
		type: "doc",
		access: "public",
	},
];

const TRANSFERS: Transfer[] = [
	{
		id: "1",
		name: "презентация-финал.pptx",
		size: "4.1 МБ",
		time: "только что",
		status: "green",
	},
	{
		id: "2",
		name: "dataset-january-2024.csv",
		size: "890 КБ",
		time: "3 мин назад",
		status: "blue",
	},
	{
		id: "3",
		name: "video-overview-product.mp4",
		size: "78 МБ",
		time: "12 мин назад",
		status: "amber",
	},
];

export function FilesharePage() {
	const [drawerOpen, setDrawerOpen] = useState(false);
	const [activeNav, setActiveNav] = useState("all-files");
	const [selectedFile, setSelectedFile] = useState<FileItem>(FILES[0]);
	const [toast, setToast] = useState("");
	const [toastVisible, setToastVisible] = useState(false);
	const [dragOver, setDragOver] = useState(false);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const toastTimerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

	const showToast = useCallback((msg: string) => {
		setToast(msg);
		setToastVisible(true);
		clearTimeout(toastTimerRef.current);
		toastTimerRef.current = setTimeout(() => setToastVisible(false), 2200);
	}, []);

	const triggerUpload = () => fileInputRef.current?.click();

	return (
		<Layout activeNav={activeNav} onNavChange={setActiveNav}>
			<>
				{activeNav === "messages" ? (
					<MessagesPage onCopy={showToast} />
				) : (
					<>
						<UploadZone
							dragOver={dragOver}
							onDragOver={() => setDragOver(true)}
							onDragLeave={() => setDragOver(false)}
							onDrop={() => {
								setDragOver(false);
								showToast("Файлы добавлены");
							}}
							onClick={triggerUpload}
						/>
						<input
							ref={fileInputRef}
							type="file"
							multiple
							style={{ display: "none" }}
							onChange={() => showToast("Файлы добавлены")}
						/>

						<div className={s.sectionLabel}>Недавние файлы</div>
						<div className={s.filesGrid}>
							{FILES.map((file) => (
								<FileCard
									key={file.id}
									file={file}
									selected={selectedFile.id === file.id}
									onSelect={() => setSelectedFile(file)}
								/>
							))}
						</div>

						<div className={s.divider} />
						<div className={s.sectionLabel}>Активные передачи</div>
						<div className={s.transferList}>
							{TRANSFERS.map((transfer) => (
								<TransferItem
									key={transfer.id}
									transfer={transfer}
									onCopyLink={() => showToast("Ссылка скопирована")}
								/>
							))}
						</div>
					</>
				)}

				<BottomNav
					activeNav={activeNav}
					onNavChange={setActiveNav}
					onUpload={triggerUpload}
				/>
			</>
		</Layout>
	);
}
