import { useState } from "react";
import { useCatalogStore } from "@/entities/fileshares/catalog";
import { Dialog } from "@/shared/ui-kit/overlays";
import s from "./MoveEntryModal.module.css";

/** Переносятся и файлы, и каталоги — окно одно, мутации разные. */
export interface MoveEntryTarget {
	kind: "file" | "folder";
	id: string;
	name: string;
	/** Каталог, в котором запись лежит сейчас: в него же переносить нечего. */
	catalogId: string | null;
}

interface Props {
	/** `null` — окно закрыто */
	entry: MoveEntryTarget | null;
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
export function MoveEntryModal({ entry, isPending, onSubmit, onClose }: Props) {
	if (!entry) return null;

	return (
		<MoveEntryDialog
			entry={entry}
			isPending={isPending}
			onSubmit={onSubmit}
			onClose={onClose}
		/>
	);
}

function MoveEntryDialog({
	entry,
	isPending = false,
	onSubmit,
	onClose,
}: Props & { entry: MoveEntryTarget }) {
	const [path, setPath] = useState<PathEntry[]>([ROOT]);
	const current = path[path.length - 1];

	// каталоги грузятся по одному уровню — тем же запросом, что и страница,
	// поэтому уже просмотренные уровни берутся из кеша
	const { catalogs, isCatalogsLoading } = useCatalogStore({
		parentId: current.id,
	});

	// каталог не может переехать внутрь себя, и, раз в пикере спускаются
	// только сверху вниз, достаточно убрать из списка его самого: вместе
	// с ним становится недостижимо и всё его поддерево
	const options = catalogs.filter(
		(folder) => !(entry.kind === "folder" && folder.id === entry.id),
	);
	const isSelfHidden = options.length < catalogs.length;

	const isCurrentFolder = current.id === entry.catalogId;
	const noun = entry.kind === "folder" ? "Каталог" : "Файл";

	return (
		<Dialog.Root open onOpenChange={onClose} width={360}>
			<Dialog.Header>
				<Dialog.Title>{`Переместить «${entry.name}»`}</Dialog.Title>
				<Dialog.Close />
			</Dialog.Header>

			<Dialog.Body className={s.body}>
				<nav className={s.breadcrumb} aria-label="Путь до каталога">
					{path.map((crumb, i) => (
						<span key={crumb.id ?? "root"} className={s.crumbEntry}>
							{i > 0 && <span className={s.sep}>/</span>}
							<button
								type="button"
								className={`${s.crumbBtn} ${i === path.length - 1 ? s.crumbActive : ""}`}
								onClick={() => setPath((prev) => prev.slice(0, i + 1))}
								disabled={i === path.length - 1}
							>
								{crumb.name}
							</button>
						</span>
					))}
				</nav>

				<div className={s.list}>
					{isCatalogsLoading && <div className={s.empty}>Загрузка…</div>}

					{!isCatalogsLoading && options.length === 0 && (
						<div className={s.empty}>
							{isSelfHidden
								? "Внутри только сам каталог"
								: "Вложенных каталогов нет"}
						</div>
					)}

					{options.map((folder) => (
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
						? `${noun} уже здесь — выберите другой каталог.`
						: `${noun} переедет в «${current.name}».`}
				</p>
			</Dialog.Body>

			<Dialog.Footer>
				<button type="button" className={s.cancelBtn} onClick={onClose}>
					Отмена
				</button>
				<button
					type="button"
					className={s.submitBtn}
					onClick={() => onSubmit(current.id)}
					disabled={isCurrentFolder || isPending}
					title={
						isCurrentFolder ? `${noun} уже лежит в этом каталоге` : undefined
					}
				>
					Переместить сюда
				</button>
			</Dialog.Footer>
		</Dialog.Root>
	);
}
