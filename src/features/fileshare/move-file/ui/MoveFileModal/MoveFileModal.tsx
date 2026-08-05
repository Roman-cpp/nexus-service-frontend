import { useState } from "react";
import { useCatalogStore } from "@/entities/fileshares/catalog";
import { Modal } from "@/shared/ui-kit/overlays";
import s from "./MoveFileModal.module.css";

export interface MoveFileTarget {
	id: string;
	name: string;
	/** Каталог, в котором файл лежит сейчас: в него же переносить нечего. */
	catalogId: string | null;
}

interface Props {
	/** `null` — окно закрыто */
	file: MoveFileTarget | null;
	isPending?: boolean;
	onSubmit: (catalogId: string | null) => void;
	onClose: () => void;
}

interface PathEntry {
	id: string | null;
	name: string;
}

const ROOT: PathEntry = { id: null, name: "Главная" };

const FOLDER_ICON = (
	<svg viewBox="0 0 16 16" aria-hidden="true">
		<path d="M2 4.5A1.5 1.5 0 013.5 3h2.586a1 1 0 01.707.293L8.5 5H12.5A1.5 1.5 0 0114 6.5v5A1.5 1.5 0 0112.5 13h-9A1.5 1.5 0 012 11.5v-7z" />
	</svg>
);

/**
 * Обёртка монтирует диалог только на время показа: так путь навигации
 * начинается с корня при каждом открытии, без сбрасывающего эффекта.
 */
export function MoveFileModal({ file, isPending, onSubmit, onClose }: Props) {
	if (!file) return null;

	return (
		<MoveFileDialog
			file={file}
			isPending={isPending}
			onSubmit={onSubmit}
			onClose={onClose}
		/>
	);
}

function MoveFileDialog({
	file,
	isPending = false,
	onSubmit,
	onClose,
}: Props & { file: MoveFileTarget }) {
	const [path, setPath] = useState<PathEntry[]>([ROOT]);
	const current = path[path.length - 1];

	// каталоги грузятся по одному уровню — тем же запросом, что и страница,
	// поэтому уже просмотренные уровни берутся из кеша
	const { catalogs, isCatalogsLoading } = useCatalogStore({
		parentId: current.id,
	});

	const isCurrentFolder = current.id === file.catalogId;

	return (
		<Modal
			open
			title={`Переместить «${file.name}»`}
			size="sm"
			onClose={onClose}
			footer={
				<>
					<button type="button" className={s.cancelBtn} onClick={onClose}>
						Отмена
					</button>
					<button
						type="button"
						className={s.submitBtn}
						onClick={() => onSubmit(current.id)}
						disabled={isCurrentFolder || isPending}
						title={
							isCurrentFolder ? "Файл уже лежит в этом каталоге" : undefined
						}
					>
						Переместить сюда
					</button>
				</>
			}
		>
			<div className={s.body}>
				<nav className={s.breadcrumb} aria-label="Путь до каталога">
					{path.map((entry, i) => (
						<span key={entry.id ?? "root"} className={s.crumbEntry}>
							{i > 0 && <span className={s.sep}>/</span>}
							<button
								type="button"
								className={`${s.crumbBtn} ${i === path.length - 1 ? s.crumbActive : ""}`}
								onClick={() => setPath((prev) => prev.slice(0, i + 1))}
								disabled={i === path.length - 1}
							>
								{entry.name}
							</button>
						</span>
					))}
				</nav>

				<div className={s.list}>
					{isCatalogsLoading && <div className={s.empty}>Загрузка…</div>}

					{!isCatalogsLoading && catalogs.length === 0 && (
						<div className={s.empty}>Вложенных каталогов нет</div>
					)}

					{catalogs.map((folder) => (
						<button
							key={folder.id}
							type="button"
							className={s.folderRow}
							onClick={() =>
								setPath((prev) => [
									...prev,
									{ id: folder.id, name: folder.name },
								])
							}
						>
							<span className={s.folderIcon}>{FOLDER_ICON}</span>
							<span className={s.folderName}>{folder.name}</span>
							<span className={s.chevron} aria-hidden="true">
								›
							</span>
						</button>
					))}
				</div>

				<p className={s.hint}>
					{isCurrentFolder
						? "Файл уже здесь — выберите другой каталог."
						: `Файл переедет в «${current.name}».`}
				</p>
			</div>
		</Modal>
	);
}
