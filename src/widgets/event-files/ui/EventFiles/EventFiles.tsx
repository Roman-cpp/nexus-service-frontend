import { useQueryClient } from "@tanstack/react-query";
import { type DragEvent, useRef, useState } from "react";
import { toast } from "@/core/toast";
import {
	type EventDetails,
	type EventFile,
	useEventMutations,
} from "@/entities/event";
import { catalogKeys } from "@/entities/fileshares/catalog";
import {
	describeUploadError,
	fileshareKeys,
	validateUploadFile,
} from "@/entities/fileshares/file";
import {
	DiskFilePicker,
	FilePreview,
	type PreviewableFile,
} from "@/features/fileshare";
import s from "./EventFiles.module.css";

interface Props {
	event: EventDetails;
}

/**
 * Файлы мероприятия: загрузка (в папку мероприятия в «Диске»), выбор уже
 * лежащих в «Диске», просмотр и открепление. Сам файл при откреплении
 * остаётся в «Диске».
 */
export function EventFiles({ event }: Props) {
	const queryClient = useQueryClient();
	const { uploadFile, attachFile, detachFile } = useEventMutations();
	const inputRef = useRef<HTMLInputElement>(null);

	const [pickerOpen, setPickerOpen] = useState(false);
	const [preview, setPreview] = useState<PreviewableFile | null>(null);
	const [progress, setProgress] = useState<{
		done: number;
		total: number;
	} | null>(null);
	const [dragOver, setDragOver] = useState(false);

	const pickedIds = new Set(event.files.map((f) => f.id));

	/** Файлы появились в «Диске», а при первой загрузке — и папка. */
	const refreshDisk = () => {
		queryClient.invalidateQueries({ queryKey: fileshareKeys.all });
		queryClient.invalidateQueries({ queryKey: catalogKeys.all });
	};

	// По одному, а не разом: на мобильной сети параллельные загрузки делят
	// канал и все вместе упираются в таймауты, а так видно, сколько осталось.
	async function upload(files: File[]) {
		const valid: File[] = [];
		for (const file of files) {
			const problem = validateUploadFile(file);
			if (problem)
				toast({ title: file.name, description: problem, variant: "error" });
			else valid.push(file);
		}
		if (valid.length === 0) return;

		setProgress({ done: 0, total: valid.length });
		for (const [i, file] of valid.entries()) {
			try {
				await uploadFile.mutateAsync({ id: event.id, file });
			} catch (err) {
				toast({
					title: `Не удалось загрузить «${file.name}»`,
					description: describeUploadError(err),
					variant: "error",
				});
			}
			setProgress({ done: i + 1, total: valid.length });
		}
		setProgress(null);
		refreshDisk();
	}

	function handleDrop(e: DragEvent) {
		e.preventDefault();
		setDragOver(false);
		if (progress) return;
		void upload(Array.from(e.dataTransfer.files));
	}

	return (
		<section
			className={`${s.card} ${dragOver ? s.cardDragOver : ""}`}
			onDragOver={(e) => {
				if (!e.dataTransfer.types.includes("Files")) return;
				e.preventDefault();
				setDragOver(true);
			}}
			onDragLeave={(e) => {
				// уход на дочерний элемент — не уход с карточки
				if (!e.currentTarget.contains(e.relatedTarget as Node))
					setDragOver(false);
			}}
			onDrop={handleDrop}
			aria-label="Файлы мероприятия"
		>
			<div className={s.header}>
				<span className={s.title}>
					Файлы{event.files.length > 0 && ` · ${event.files.length}`}
				</span>
				<div className={s.actions}>
					<button
						type="button"
						className={s.btn}
						onClick={() => setPickerOpen(true)}
						disabled={progress !== null}
					>
						Из Диска
					</button>
					<button
						type="button"
						className={`${s.btn} ${s.btnAccent}`}
						onClick={() => inputRef.current?.click()}
						disabled={progress !== null}
					>
						{progress
							? `Загрузка ${progress.done + 1} из ${progress.total}…`
							: "Загрузить"}
					</button>
					<input
						ref={inputRef}
						type="file"
						multiple
						hidden
						onChange={(e) => {
							const files = Array.from(e.target.files ?? []);
							// сброс: иначе повторный выбор того же файла не даст change
							e.target.value = "";
							void upload(files);
						}}
					/>
				</div>
			</div>

			{event.files.length === 0 ? (
				<p className={s.empty}>
					Билеты, программа, документы — загрузите или перетащите сюда.
				</p>
			) : (
				<ul className={s.list}>
					{event.files.map((file) => (
						<FileRow
							key={file.id}
							file={file}
							onOpen={() =>
								setPreview({
									token: file.token,
									name: file.fileName,
									contentType: file.contentType,
								})
							}
							onDetach={() =>
								detachFile.mutate({ id: event.id, fileId: file.id })
							}
						/>
					))}
				</ul>
			)}

			<DiskFilePicker
				open={pickerOpen}
				pickedIds={pickedIds}
				onPick={(file) => {
					setPickerOpen(false);
					attachFile.mutate({ id: event.id, fileId: file.id });
				}}
				onClose={() => setPickerOpen(false)}
			/>

			<FilePreview file={preview} onClose={() => setPreview(null)} />
		</section>
	);
}

function FileRow({
	file,
	onOpen,
	onDetach,
}: {
	file: EventFile;
	onOpen: () => void;
	onDetach: () => void;
}) {
	return (
		<li className={s.row}>
			<button type="button" className={s.open} onClick={onOpen}>
				<svg viewBox="0 0 16 16" aria-hidden="true">
					<path d="M9 1.5H4.5A1.5 1.5 0 003 3v10a1.5 1.5 0 001.5 1.5h7A1.5 1.5 0 0013 13V5.5L9 1.5z" />
					<path d="M9 1.5V5.5H13" />
				</svg>
				<span className={s.name}>{file.fileName}</span>
				<span className={s.size}>{formatSize(file.size)}</span>
			</button>
			<button
				type="button"
				className={s.detach}
				onClick={onDetach}
				aria-label={`Открепить ${file.fileName}`}
				title="Открепить (файл останется в Диске)"
			>
				<svg viewBox="0 0 16 16" aria-hidden="true">
					<path d="M4 4l8 8M12 4l-8 8" />
				</svg>
			</button>
		</li>
	);
}

function formatSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} Б`;
	if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}
