import { Dialog } from "@roman-cpp/nexus-ui-kit";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import {
	type Catalog,
	catalogKeys,
	listCatalogsApi,
} from "@/entities/fileshares/catalog";
import {
	type FileShareListItem,
	fileshareKeys,
	listFilesharesApi,
} from "@/entities/fileshares/file";
import s from "./DiskFilePicker.module.css";

/** Сколько файлов папки показываем: выбор, а не обзор хранилища. */
const FILES_LIMIT = 200;

interface Props {
	open: boolean;
	/** Уже выбранные файлы: они видны, но отмечены и не выбираются повторно. */
	pickedIds?: ReadonlySet<string>;
	onPick: (file: FileShareListItem) => void;
	onClose: () => void;
}

/**
 * Выбор файла из «Диска»: папки открываются, файл выбирается кликом. Окно
 * монтируется только на время показа — каждый раз начинается с корня.
 */
export function DiskFilePicker({ open, ...rest }: Props) {
	if (!open) return null;
	return <Picker {...rest} />;
}

function Picker({ pickedIds, onPick, onClose }: Omit<Props, "open">) {
	// путь от корня: последняя папка — текущая
	const [path, setPath] = useState<Catalog[]>([]);
	const current = path.at(-1)?.id ?? null;

	const catalogs = useQuery({
		queryKey: catalogKeys.list(current),
		queryFn: async () => (await listCatalogsApi(current)).data,
	});
	const filters = { catalogId: current, limit: FILES_LIMIT };
	const files = useQuery({
		queryKey: fileshareKeys.list(filters),
		queryFn: () => listFilesharesApi(filters),
	});

	const isLoading = catalogs.isPending || files.isPending;
	const isError = catalogs.isError || files.isError;
	const folders = catalogs.data ?? [];
	const items = files.data?.data ?? [];

	return (
		<Dialog.Root open onOpenChange={onClose} width={520}>
			<Dialog.Header>
				<Dialog.Title>Выбрать из Диска</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<nav className={s.crumbs} aria-label="Путь">
					<button
						type="button"
						className={s.crumb}
						onClick={() => setPath([])}
						disabled={path.length === 0}
					>
						Диск
					</button>
					{path.map((c, i) => (
						<span key={c.id} className={s.crumbItem}>
							<span className={s.crumbSep}>/</span>
							<button
								type="button"
								className={s.crumb}
								onClick={() => setPath(path.slice(0, i + 1))}
								disabled={i === path.length - 1}
							>
								{c.name}
							</button>
						</span>
					))}
				</nav>

				<div className={s.list}>
					{isLoading && <p className={s.empty}>Загрузка…</p>}
					{isError && <p className={s.empty}>Не удалось открыть папку</p>}
					{!isLoading && !isError && folders.length + items.length === 0 && (
						<p className={s.empty}>Папка пуста</p>
					)}

					{folders.map((c) => (
						<button
							key={c.id}
							type="button"
							className={s.row}
							onClick={() => setPath([...path, c])}
						>
							<FolderIcon />
							<span className={s.name}>{c.name}</span>
						</button>
					))}

					{items.map((f) => {
						const picked = pickedIds?.has(f.id) ?? false;
						return (
							<button
								key={f.id}
								type="button"
								className={s.row}
								onClick={() => onPick(f)}
								disabled={picked}
							>
								<FileIcon />
								<span className={s.name}>{f.fileName}</span>
								<span className={s.meta}>
									{picked ? "Уже прикреплён" : formatSize(f.size)}
								</span>
							</button>
						);
					})}
				</div>
			</Dialog.Body>

			<Dialog.Footer>
				<Dialog.BtnCancel onClick={onClose}>Закрыть</Dialog.BtnCancel>
			</Dialog.Footer>
		</Dialog.Root>
	);
}

function formatSize(bytes: number): string {
	if (bytes < 1024) return `${bytes} Б`;
	if (bytes < 1024 * 1024) return `${Math.round(bytes / 1024)} КБ`;
	return `${(bytes / (1024 * 1024)).toFixed(1)} МБ`;
}

function FolderIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M2 4.5A1.5 1.5 0 013.5 3h2.586a1 1 0 01.707.293L8.5 5H12.5A1.5 1.5 0 0114 6.5v5A1.5 1.5 0 0112.5 13h-9A1.5 1.5 0 012 11.5v-7z" />
		</svg>
	);
}

function FileIcon() {
	return (
		<svg viewBox="0 0 16 16" aria-hidden="true">
			<path d="M9 1.5H4.5A1.5 1.5 0 003 3v10a1.5 1.5 0 001.5 1.5h7A1.5 1.5 0 0013 13V5.5L9 1.5z" />
			<path d="M9 1.5V5.5H13" />
		</svg>
	);
}
