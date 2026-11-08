import { Dialog, TextField } from "@roman-cpp/nexus-ui-kit";
import { type DragEvent, useRef, useState } from "react";
import {
	archiveName,
	MAX_WIKI_IMPORT_SIZE,
	MAX_WIKI_NAME_LENGTH,
	titleError,
	type WikiImportResult,
} from "@/entities/wiki";
import s from "./ImportWikiDialog.module.css";

interface Props {
	open: boolean;
	isPending?: boolean;
	/** Итог загрузки — окно показывает его вместо формы. */
	result: WikiImportResult | null;
	/** Ошибки от сервера: { file: "…", name: "…" }. */
	serverErrors?: Record<string, string>;
	onSubmit: (file: File, name: string) => void;
	onOpenWiki: (wikiId: string) => void;
	onClose: () => void;
}

/**
 * Загрузка ZIP: выгрузки вики (одной или всех) или хранилища Obsidian.
 * Создаёт новые вики — существующие не трогает.
 */
export function ImportWikiDialog({ open, ...rest }: Props) {
	if (!open) return null;
	return <ImportDialog {...rest} />;
}

function formatSize(bytes: number): string {
	if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} КБ`;
	return `${(bytes / 1024 / 1024).toFixed(1)} МБ`;
}

function ImportDialog({
	isPending = false,
	result,
	serverErrors = {},
	onSubmit,
	onOpenWiki,
	onClose,
}: Omit<Props, "open">) {
	const inputRef = useRef<HTMLInputElement>(null);
	const [file, setFile] = useState<File | null>(null);
	const [name, setName] = useState("");
	const [dragOver, setDragOver] = useState(false);
	const [localError, setLocalError] = useState<string | null>(null);
	// серверная ошибка — про тот файл, что ушёл; новый выбор её снимает
	const [sent, setSent] = useState<File | null>(null);

	const pick = (f: File | undefined) => {
		if (!f) return;
		setSent(null);
		if (!/\.zip$/i.test(f.name)) {
			setLocalError("Нужен ZIP-архив");
			return;
		}
		if (f.size > MAX_WIKI_IMPORT_SIZE) {
			setLocalError("Архив больше 64 МБ");
			return;
		}
		setLocalError(null);
		setFile(f);
		setName(archiveName(f.name));
	};

	const onDrop = (e: DragEvent) => {
		e.preventDefault();
		setDragOver(false);
		pick(e.dataTransfer.files[0]);
	};

	const nameError = name.trim() ? titleError(name, MAX_WIKI_NAME_LENGTH) : null;
	const fileError =
		localError ?? (sent && sent === file ? serverErrors.file : undefined);
	const shownNameError =
		nameError ?? (sent && sent === file ? serverErrors.name : undefined);

	function submit() {
		if (!file || isPending || nameError) return;
		setSent(file);
		onSubmit(file, name.trim());
	}

	if (result) {
		return (
			<Dialog.Root open onOpenChange={onClose} width={500}>
				<Dialog.Header>
					<Dialog.Title>Архив загружен</Dialog.Title>
					<Dialog.Close />
				</Dialog.Header>
				<Dialog.Body className={s.body}>
					<ImportSummary result={result} />
				</Dialog.Body>
				<Dialog.Footer>
					{result.wikis.length === 1 ? (
						<>
							<Dialog.BtnCancel onClick={onClose}>Готово</Dialog.BtnCancel>
							<Dialog.BtnPrimary onClick={() => onOpenWiki(result.wikis[0].id)}>
								Открыть вики
							</Dialog.BtnPrimary>
						</>
					) : (
						<Dialog.BtnPrimary onClick={onClose}>Готово</Dialog.BtnPrimary>
					)}
				</Dialog.Footer>
			</Dialog.Root>
		);
	}

	return (
		<Dialog.Root open onOpenChange={() => !isPending && onClose()} width={500}>
			<Dialog.Header>
				<Dialog.Title>Загрузить архив</Dialog.Title>
				<Dialog.Subtitle>
					Выгрузка вики или хранилище Obsidian в ZIP — станет новой вики
				</Dialog.Subtitle>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<button
					type="button"
					className={`${s.drop} ${dragOver ? s.dropActive : ""} ${fileError ? s.dropError : ""}`}
					onClick={() => inputRef.current?.click()}
					onDragOver={(e) => {
						e.preventDefault();
						setDragOver(true);
					}}
					onDragLeave={() => setDragOver(false)}
					onDrop={onDrop}
					disabled={isPending}
				>
					<svg viewBox="0 0 24 24" aria-hidden="true">
						<path d="M12 16V4M7 9l5-5 5 5M4 20h16" />
					</svg>
					{file ? (
						<span className={s.fileName}>
							{file.name}
							<span className={s.fileSize}>{formatSize(file.size)}</span>
						</span>
					) : (
						<span>
							Перетащите ZIP сюда или <u>выберите файл</u>
						</span>
					)}
				</button>
				<input
					ref={inputRef}
					type="file"
					accept=".zip,application/zip"
					hidden
					onChange={(e) => {
						pick(e.target.files?.[0]);
						e.target.value = "";
					}}
				/>
				{fileError && <p className={s.error}>{fileError}</p>}

				{file && (
					<div className={s.field}>
						<TextField
							label="Название вики"
							value={name}
							onChange={(e) => setName(e.target.value)}
							placeholder="Из имени файла"
							aria-invalid={Boolean(shownNameError)}
						/>
						{shownNameError && <p className={s.error}>{shownNameError}</p>}
						<p className={s.hint}>
							Если в архиве несколько вики (папки, в каждой свой .obsidian),
							названия возьмутся из папок. Занятое название получит «(2)».
						</p>
					</div>
				)}

				<ul className={s.rules}>
					<li>Каждый .md — страница, папка — страница с вложенными.</li>
					<li>Порядок страниц — по алфавиту, как в Obsidian.</li>
					<li>
						Картинки (PNG, JPEG, GIF, WebP, BMP, SVG до 10 МБ) становятся
						картинками вики — ссылки ![[…]] на них работают. Другие файлы не
						загружаются.
					</li>
				</ul>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose} disabled={isPending}>
					Отмена
				</Dialog.BtnCancel>
				<Dialog.BtnPrimary
					onClick={submit}
					disabled={!file || isPending || Boolean(nameError)}
				>
					{isPending ? "Загружаем…" : "Загрузить"}
				</Dialog.BtnPrimary>
			</Dialog.Footer>
		</Dialog.Root>
	);
}

function pagesWord(n: number): string {
	const mod10 = n % 10;
	const mod100 = n % 100;
	if (mod10 === 1 && mod100 !== 11) return "страница";
	if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
		return "страницы";
	}
	return "страниц";
}

function ImportSummary({ result }: { result: WikiImportResult }) {
	const more = result.skippedCount - result.skipped.length;
	return (
		<div className={s.summary}>
			<p className={s.summaryLead}>
				{result.pagesCount} {pagesWord(result.pagesCount)} в{" "}
				{result.wikis.length === 1
					? `вики «${result.wikis[0].name}»`
					: `${result.wikis.length} вики: ${result.wikis.map((w) => `«${w.name}»`).join(", ")}`}
				.
			</p>
			{result.attachmentsCount > 0 && (
				<p className={s.note}>Картинок: {result.attachmentsCount}.</p>
			)}
			{result.renamedCount > 0 && (
				<p className={s.note}>
					Названий поправлено под правила вики: {result.renamedCount} — символы
					вроде / # ? заменены дефисом.
				</p>
			)}
			{result.skippedCount > 0 && (
				<details className={s.skipped}>
					<summary>Не загружено файлов: {result.skippedCount}</summary>
					<ul>
						{result.skipped.map((sk) => (
							<li key={sk.path}>
								<span className={s.skippedPath}>{sk.path}</span>
								<span className={s.skippedReason}>{sk.reason}</span>
							</li>
						))}
						{more > 0 && <li className={s.skippedMore}>и ещё {more}</li>}
					</ul>
				</details>
			)}
		</div>
	);
}
